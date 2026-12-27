import express from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const syncSchema = z.object({
  items: z.array(
    z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(50),
    })
  ),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT ci.product_id, ci.quantity, p.name, p.slug, p.price, p.stock, p.images, p.age_group
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1
       ORDER BY ci.id ASC`,
      [req.user.id]
    );
    return res.json({ items: rows });
  } catch (err) {
    return next(err);
  }
});

router.put('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = syncSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    await query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);

    for (const item of parsed.data.items) {
      await query(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, product_id)
         DO UPDATE SET quantity = EXCLUDED.quantity`,
        [req.user.id, item.productId, item.quantity]
      );
    }

    const { rows } = await query(
      `SELECT ci.product_id, ci.quantity, p.name, p.slug, p.price, p.stock, p.images, p.age_group
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = $1`,
      [req.user.id]
    );
    return res.json({ items: rows });
  } catch (err) {
    return next(err);
  }
});

export default router;
