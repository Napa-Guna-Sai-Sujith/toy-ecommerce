import crypto from 'crypto';
import express from 'express';
import Razorpay from 'razorpay';
import { z } from 'zod';
import { query, withTransaction } from '../db.js';
import { authenticateOptional } from '../middleware/auth.js';

const router = express.Router();

const GIFT_WRAP_FEE = 49;
const SHIPPING_FEE = 79;
const FREE_SHIPPING_THRESHOLD = 999;

const checkoutItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(50),
});

const shippingAddressSchema = z.object({
  full_name: z.string().trim().min(2, 'Recipient name is required').max(120),
  phone: z.string().trim().min(8, 'Valid phone number is required').max(30),
  line1: z.string().trim().min(3, 'Address line 1 is required').max(255),
  line2: z.string().trim().max(255).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  pincode: z.string().trim().min(4, 'Pincode is required').max(20),
});

const checkoutPayloadSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, 'Cart cannot be empty'),
  giftWrap: z.boolean().optional().default(false),
  giftMessage: z.string().trim().max(300).optional().or(z.literal('')),
  customerEmail: z.string().trim().email('Valid email is required'),
  shippingAddress: shippingAddressSchema,
});

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    const err = new Error('Razorpay credentials are not configured on the server');
    err.statusCode = 401;
    throw err;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `WT-${datePart}-${randPart}`;
}

async function computeServerOrderSummary(dbClient, items, giftWrap) {
  const merged = new Map();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) || 0) + item.quantity);
  }

  const productIds = Array.from(merged.keys());
  const { rows: products } = await dbClient.query(
    `SELECT id, name, price, stock, images FROM products WHERE id = ANY($1::int[]) FOR UPDATE`,
    [productIds]
  );

  const productMap = new Map(products.map((p) => [p.id, p]));
  const lineItems = [];
  let subtotal = 0;

  for (const [productId, quantity] of merged.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      const err = new Error(`Product #${productId} no longer exists`);
      err.statusCode = 400;
      throw err;
    }
    if (product.stock < quantity) {
      const err = new Error(
        product.stock === 0
          ? `"${product.name}" is out of stock`
          : `Only ${product.stock} left for "${product.name}"`
      );
      err.statusCode = 400;
      throw err;
    }
    const unitPrice = Number(product.price);
    const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
    subtotal += lineTotal;

    const images = Array.isArray(product.images) ? product.images : [];
    lineItems.push({
      productId: product.id,
      name: product.name,
      image: images[0] || null,
      unitPrice,
      quantity,
      lineTotal,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const giftWrapFee = giftWrap ? GIFT_WRAP_FEE : 0;
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const totalAmount = Math.round((subtotal + giftWrapFee + shippingFee) * 100) / 100;

  return {
    lineItems,
    subtotal,
    giftWrapFee,
    shippingFee,
    totalAmount,
  };
}

// Server-side price preview for checkout page
router.post('/orders/quote', async (req, res, next) => {
  try {
    const parsed = z
      .object({
        items: z.array(checkoutItemSchema).min(1),
        giftWrap: z.boolean().optional().default(false),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }

    const summary = await withTransaction((tx) =>
      computeServerOrderSummary(tx, parsed.data.items, parsed.data.giftWrap)
    );
    return res.json(summary);
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
});

// Cash on Delivery Checkout
router.post('/orders/cod', authenticateOptional, async (req, res, next) => {
  try {
    const parsed = checkoutPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { items, giftWrap, giftMessage, customerEmail, shippingAddress } = parsed.data;

    const createdOrder = await withTransaction(async (tx) => {
      const summary = await computeServerOrderSummary(tx, items, giftWrap);

      for (const li of summary.lineItems) {
        const updated = await tx.query(
          `UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING id`,
          [li.quantity, li.productId]
        );
        if (updated.rowCount === 0) {
          const err = new Error(`Insufficient stock for "${li.name}"`);
          err.statusCode = 400;
          throw err;
        }
      }

      const orderNumber = generateOrderNumber();
      const { rows: orderRows } = await tx.query(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address, subtotal, gift_wrap, gift_wrap_fee, gift_message,
          shipping_fee, total_amount, payment_method, payment_status, status
        ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, 'cod', 'pending', 'Placed')
        RETURNING *`,
        [
          orderNumber,
          req.user ? req.user.id : null,
          shippingAddress.full_name,
          customerEmail,
          shippingAddress.phone,
          JSON.stringify(shippingAddress),
          summary.subtotal,
          giftWrap,
          summary.giftWrapFee,
          giftMessage || null,
          summary.shippingFee,
          summary.totalAmount,
        ]
      );

      const order = orderRows[0];
      for (const li of summary.lineItems) {
        await tx.query(
          `INSERT INTO order_items (
            order_id, product_id, product_name, product_image, unit_price, quantity, line_total
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [order.id, li.productId, li.name, li.image, li.unitPrice, li.quantity, li.lineTotal]
        );
      }

      if (req.user) {
        await tx.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
      }

      return { ...order, items: summary.lineItems };
    });

    return res.status(201).json({ order: createdOrder });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
});

// Razorpay STEP 1: POST /api/create-order
router.post('/create-order', authenticateOptional, async (req, res, next) => {
  try {
    let amountPaise;
    let summary = null;
    let parsedCheckout = null;

    if (req.body && Array.isArray(req.body.items)) {
      const parsed = checkoutPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }
      parsedCheckout = parsed.data;
      summary = await withTransaction((tx) =>
        computeServerOrderSummary(tx, parsedCheckout.items, parsedCheckout.giftWrap)
      );
      amountPaise = Math.round(summary.totalAmount * 100);
    } else {
      amountPaise = Number(req.body?.amount);
    }

    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return res.status(400).json({ error: 'Minimum order amount is 100 paise (₹1.00)' });
    }

    const razorpay = getRazorpayClient();
    const receipt = `rcpt_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;

    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(amountPaise),
      currency: 'INR',
      receipt,
    });

    // If full checkout payload was supplied, create a pending order record bound to razorpay_order_id
    if (parsedCheckout && summary) {
      const orderNumber = generateOrderNumber();
      const { rows: orderRows } = await query(
        `INSERT INTO orders (
          order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address, subtotal, gift_wrap, gift_wrap_fee, gift_message,
          shipping_fee, total_amount, payment_method, payment_status, razorpay_order_id, status
        ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, 'razorpay', 'pending', $13, 'Placed')
        RETURNING id, order_number`,
        [
          orderNumber,
          req.user ? req.user.id : null,
          parsedCheckout.shippingAddress.full_name,
          parsedCheckout.customerEmail,
          parsedCheckout.shippingAddress.phone,
          JSON.stringify(parsedCheckout.shippingAddress),
          summary.subtotal,
          parsedCheckout.giftWrap,
          summary.giftWrapFee,
          parsedCheckout.giftMessage || null,
          summary.shippingFee,
          summary.totalAmount,
          rzpOrder.id,
        ]
      );

      const orderId = orderRows[0].id;
      for (const li of summary.lineItems) {
        await query(
          `INSERT INTO order_items (
            order_id, product_id, product_name, product_image, unit_price, quantity, line_total
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [orderId, li.productId, li.name, li.image, li.unitPrice, li.quantity, li.lineTotal]
        );
      }
    }

    return res.json({
      key_id: process.env.RAZORPAY_KEY_ID?.trim(),
      order_id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      receipt: rzpOrder.receipt,
      summary,
    });
  } catch (err) {
    if (err.statusCode === 401 || err?.statusCode === 401) {
      return res.status(401).json({ error: 'Razorpay authentication failed' });
    }
    if (err.statusCode === 400) {
      return res.status(400).json({ error: err.message });
    }
    console.error('Razorpay create-order error:', err);
    return res.status(500).json({ error: 'Failed to create Razorpay order' });
  }
});

// Razorpay STEP 3: POST /api/verify-payment
router.post('/verify-payment', authenticateOptional, async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing Razorpay payment verification fields' });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret) {
      return res.status(401).json({ error: 'Razorpay secret key is not configured' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuffer = Buffer.from(String(razorpay_signature), 'utf8');
    const expBuffer = Buffer.from(expectedSignature, 'utf8');
    const isValid =
      sigBuffer.length === expBuffer.length && crypto.timingSafeEqual(sigBuffer, expBuffer);

    if (!isValid) {
      return res.status(400).json({ error: 'Payment signature verification failed' });
    }

    // Signature is valid — atomically decrement stock and mark order as paid
    const verifiedOrder = await withTransaction(async (tx) => {
      const { rows: orderRows } = await tx.query(
        `SELECT * FROM orders WHERE razorpay_order_id = $1 FOR UPDATE`,
        [razorpay_order_id]
      );

      if (!orderRows[0]) {
        return null;
      }

      const order = orderRows[0];
      if (order.payment_status === 'paid') {
        const { rows: existingItems } = await tx.query(
          'SELECT * FROM order_items WHERE order_id = $1',
          [order.id]
        );
        return { ...order, items: existingItems };
      }

      const { rows: orderItems } = await tx.query(
        'SELECT * FROM order_items WHERE order_id = $1',
        [order.id]
      );

      for (const item of orderItems) {
        if (item.product_id) {
          const updated = await tx.query(
            `UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING id`,
            [item.quantity, item.product_id]
          );
          if (updated.rowCount === 0) {
            const err = new Error(`Insufficient stock for "${item.product_name}"`);
            err.statusCode = 400;
            throw err;
          }
        }
      }

      const { rows: updatedOrders } = await tx.query(
        `UPDATE orders
         SET payment_status = 'paid',
             razorpay_payment_id = $1,
             razorpay_signature = $2,
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [razorpay_payment_id, razorpay_signature, order.id]
      );

      if (order.user_id) {
        await tx.query('DELETE FROM cart_items WHERE user_id = $1', [order.user_id]);
      }

      return { ...updatedOrders[0], items: orderItems };
    });

    return res.json({
      success: true,
      message: 'Payment verified successfully',
      order: verifiedOrder,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    return next(err);
  }
});

// Public order lookup by order_number (for order confirmation page)
router.get('/orders/:orderNumber', authenticateOptional, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, order_number, customer_name, customer_email, shipping_address,
              subtotal, gift_wrap, gift_wrap_fee, gift_message, shipping_fee,
              total_amount, payment_method, payment_status, status, created_at
       FROM orders
       WHERE order_number = $1`,
      [req.params.orderNumber]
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
