import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { query, withTransaction } from '../db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { uploadImageFile } from '../utils/storage.js';

const router = express.Router();

// Check admin role in every admin API
router.use(requireAuth, requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  image_url: z.string().trim().optional().or(z.literal('')),
  badge_color: z.string().trim().max(30).optional().default('#FF6B35'),
});

const productSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(5),
  price: z.coerce.number().min(1),
  compare_at_price: z.coerce.number().min(0).nullable().optional(),
  age_group: z.string().trim().min(2).max(30),
  safety_note: z.string().trim().min(3),
  stock: z.coerce.number().int().min(0),
  images: z.array(z.string().trim().min(1)).min(1, 'At least one image URL is required'),
  is_featured: z.boolean().optional().default(false),
  is_new_arrival: z.boolean().optional().default(false),
});

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

router.get('/dashboard', async (_req, res, next) => {
  try {
    const { rows: orderStats } = await query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN total_amount ELSE 0 END), 0)::numeric(10,2) AS total_revenue
      FROM orders
    `);
    const { rows: productStats } = await query(`
      SELECT COUNT(*)::int AS total_products FROM products
    `);
    const { rows: lowStock } = await query(`
      SELECT p.id, p.name, p.stock, p.price, c.name AS category_name
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE p.stock <= 5
      ORDER BY p.stock ASC, p.id ASC
    `);
    const { rows: recentOrders } = await query(`
      SELECT id, order_number, customer_name, total_amount, payment_method, payment_status, status, created_at
      FROM orders
      ORDER BY created_at DESC
      LIMIT 8
    `);

    return res.json({
      totalOrders: orderStats[0].total_orders,
      totalRevenue: Number(orderStats[0].total_revenue),
      totalProducts: productStats[0].total_products,
      lowStockItems: lowStock,
      recentOrders,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/upload', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    const url = await uploadImageFile(req.file);
    return res.status(201).json({ url });
  } catch (err) {
    return next(err);
  }
});

// Categories CRUD
router.get('/categories', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.*, COUNT(p.id)::int AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    );
    return res.json({ categories: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const slug = d.slug ? slugify(d.slug) : slugify(d.name);

    const { rows } = await query(
      `INSERT INTO categories (name, slug, description, image_url, badge_color)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [d.name, slug, d.description || null, d.image_url || null, d.badge_color]
    );
    return res.status(201).json({ category: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Category slug already exists' });
    }
    return next(err);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const slug = d.slug ? slugify(d.slug) : slugify(d.name);
    const { rows } = await query(
      `UPDATE categories
       SET name = $1, slug = $2, description = $3, image_url = $4, badge_color = $5
       WHERE id = $6
       RETURNING *`,
      [d.name, slug, d.description || null, d.image_url || null, d.badge_color, Number(req.params.id)]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Category not found' });
    return res.json({ category: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [
      Number(req.params.id),
    ]);
    if (rowCount === 0) return res.status(404).json({ error: 'Category not found' });
    return res.json({ ok: true });
  } catch (err) {
    if (err.code === '23503') {
      return res
        .status(400)
        .json({ error: 'Cannot delete category that still has toys assigned to it' });
    }
    return next(err);
  }
});

// Products CRUD
router.get('/products', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, c.name AS category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.id DESC`
    );
    return res.json({ products: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const slug = d.slug ? slugify(d.slug) : `${slugify(d.name)}-${Date.now().toString().slice(-4)}`;

    const { rows } = await query(
      `INSERT INTO products (
        category_id, name, slug, description, price, compare_at_price,
        age_group, safety_note, stock, images, is_featured, is_new_arrival
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12)
      RETURNING *`,
      [
        d.category_id,
        d.name,
        slug,
        d.description,
        d.price,
        d.compare_at_price || null,
        d.age_group,
        d.safety_note,
        d.stock,
        JSON.stringify(d.images),
        d.is_featured,
        d.is_new_arrival,
      ]
    );
    return res.status(201).json({ product: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    const { rows } = await query(
      `UPDATE products
       SET category_id = $1, name = $2, description = $3, price = $4,
           compare_at_price = $5, age_group = $6, safety_note = $7, stock = $8,
           images = $9::jsonb, is_featured = $10, is_new_arrival = $11
       WHERE id = $12
       RETURNING *`,
      [
        d.category_id,
        d.name,
        d.description,
        d.price,
        d.compare_at_price || null,
        d.age_group,
        d.safety_note,
        d.stock,
        JSON.stringify(d.images),
        d.is_featured,
        d.is_new_arrival,
        Number(req.params.id),
      ]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Product not found' });
    return res.json({ product: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query('DELETE FROM products WHERE id = $1', [
      Number(req.params.id),
    ]);
    if (rowCount === 0) return res.status(404).json({ error: 'Product not found' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// Orders management
router.get('/orders', async (_req, res, next) => {
  try {
    const { rows: orders } = await query('SELECT * FROM orders ORDER BY created_at DESC');
    for (const o of orders) {
      const { rows: items } = await query(
        'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
        [o.id]
      );
      o.items = items;
    }
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

const statusSchema = z.object({
  status: z.enum(['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled']),
});

router.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid order status' });
    }
    const newStatus = parsed.data.status;
    const orderId = Number(req.params.id);

    const updatedOrder = await withTransaction(async (tx) => {
      const { rows } = await tx.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
      if (!rows[0]) {
        const err = new Error('Order not found');
        err.statusCode = 404;
        throw err;
      }
      const prevStatus = rows[0].status;

      // Restore stock if cancelling a non-cancelled order
      if (newStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
        const { rows: items } = await tx.query(
          'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
          [orderId]
        );
        for (const item of items) {
          if (item.product_id) {
            await tx.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [
              item.quantity,
              item.product_id,
            ]);
          }
        }
      }

      const { rows: updated } = await tx.query(
        `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
        [newStatus, orderId]
      );
      return updated[0];
    });

    return res.json({ order: updatedOrder });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
});

export default router;
