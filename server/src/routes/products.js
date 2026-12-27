import express from 'express';
import { query } from '../db.js';

const router = express.Router();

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

router.get('/products', async (req, res, next) => {
  try {
    const {
      search,
      category,
      ageGroup,
      minPrice,
      maxPrice,
      featured,
      newArrival,
      sort = 'newest',
    } = req.query;

    const conditions = [];
    const params = [];

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      conditions.push(`(p.name ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
    }

    if (category && category !== 'all') {
      if (/^\d+$/.test(String(category))) {
        params.push(Number(category));
        conditions.push(`p.category_id = $${params.length}`);
      } else {
        params.push(String(category));
        conditions.push(`c.slug = $${params.length}`);
      }
    }

    if (ageGroup && ageGroup !== 'all') {
      params.push(String(ageGroup));
      conditions.push(`p.age_group = $${params.length}`);
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (!Number.isNaN(min)) {
        params.push(min);
        conditions.push(`p.price >= $${params.length}`);
      }
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (!Number.isNaN(max)) {
        params.push(max);
        conditions.push(`p.price <= $${params.length}`);
      }
    }

    if (featured === 'true') {
      conditions.push('p.is_featured = TRUE');
    }

    if (newArrival === 'true') {
      conditions.push('p.is_new_arrival = TRUE');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.created_at DESC, p.id DESC';
    if (sort === 'price_asc') orderBy = 'p.price ASC, p.id ASC';
    else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id DESC';
    else if (sort === 'featured') orderBy = 'p.is_featured DESC, p.id ASC';

    const { rows } = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.badge_color AS category_color
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY ${orderBy}`,
      params
    );

    return res.json({ products: rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/products/:slugOrId', async (req, res, next) => {
  try {
    const { slugOrId } = req.params;
    const isId = /^\d+$/.test(slugOrId);

    const { rows } = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug, c.badge_color AS category_color
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${isId ? 'p.id = $1' : 'p.slug = $1'}`,
      [isId ? Number(slugOrId) : slugOrId]
    );

    const product = rows[0];
    if (!product) {
      return res.status(404).json({ error: 'Toy not found' });
    }

    const { rows: related } = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.category_id = $1 AND p.id <> $2
       ORDER BY p.is_featured DESC, p.id ASC
       LIMIT 4`,
      [product.category_id, product.id]
    );

    return res.json({ product, related });
  } catch (err) {
    return next(err);
  }
});

export default router;
