import express from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50).default('Home'),
  full_name: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().min(8, 'Valid phone number is required').max(30),
  line1: z.string().trim().min(3, 'Address line 1 is required').max(255),
  line2: z.string().trim().max(255).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  pincode: z.string().trim().min(4, 'Pincode is required').max(20),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  is_default: z.boolean().optional().default(false),
});

router.get('/addresses', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, id DESC',
      [req.user.id]
    );
    return res.json({ addresses: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/addresses', async (req, res, next) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    if (d.is_default) {
      await query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [req.user.id]);
    }
    const { rows } = await query(
      `INSERT INTO addresses (
        user_id, label, full_name, phone, line1, line2, city, state, pincode, latitude, longitude, is_default
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        req.user.id,
        d.label,
        d.full_name,
        d.phone,
        d.line1,
        d.line2 || null,
        d.city,
        d.state,
        d.pincode,
        d.latitude ?? null,
        d.longitude ?? null,
        d.is_default,
      ]
    );
    return res.status(201).json({ address: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put('/addresses/:id', async (req, res, next) => {
  try {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const d = parsed.data;
    if (d.is_default) {
      await query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [req.user.id]);
    }
    const { rows } = await query(
      `UPDATE addresses
       SET label = $1, full_name = $2, phone = $3, line1 = $4, line2 = $5,
           city = $6, state = $7, pincode = $8, latitude = $9, longitude = $10, is_default = $11
       WHERE id = $12 AND user_id = $13
       RETURNING *`,
      [
        d.label,
        d.full_name,
        d.phone,
        d.line1,
        d.line2 || null,
        d.city,
        d.state,
        d.pincode,
        d.latitude ?? null,
        d.longitude ?? null,
        d.is_default,
        Number(req.params.id),
        req.user.id,
      ]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Address not found' });
    return res.json({ address: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.patch('/addresses/:id/default', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [req.user.id]);
    const { rows } = await query(
      'UPDATE addresses SET is_default = TRUE WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Address not found' });
    return res.json({ address: rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/addresses/:id', async (req, res, next) => {
  try {
    const { rowCount } = await query(
      'DELETE FROM addresses WHERE id = $1 AND user_id = $2',
      [Number(req.params.id), req.user.id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Address not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/wishlist', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM wishlist w
       JOIN products p ON p.id = w.product_id
       JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = $1
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );
    return res.json({ items: rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/wishlist/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    await query(
      `INSERT INTO wishlist (user_id, product_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [req.user.id, productId]
    );
    return res.status(201).json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/wishlist/:productId', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    await query('DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2', [
      req.user.id,
      productId,
    ]);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const { rows: orders } = await query(
      `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    );
    for (const order of orders) {
      const { rows: items } = await query(
        'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
        [order.id]
      );
      order.items = items;
    }
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

router.get('/orders/:orderNumber', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT * FROM orders WHERE order_number = $1 AND user_id = $2`,
      [req.params.orderNumber, req.user.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const { rows: items } = await query(
      'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
      [rows[0].id]
    );
    return res.json({ order: { ...rows[0], items } });
  } catch (err) {
    return next(err);
  }
});

export default router;
