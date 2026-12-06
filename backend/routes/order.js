
const express = require('express');
const router = express.Router();

const db = require('../config/db');
const { verifyToken, adminOnly } = require('../middleware/authMiddleware');

const query = (sql, values = []) =>
  new Promise((resolve, reject) => {
    db.query(sql, values, (err, results) => {
      if (err) reject(err);
      else resolve(results);
    });
  });

const begin = () => new Promise((resolve, reject) =>
  db.beginTransaction(err => err ? reject(err) : resolve())
);

const commit = () => new Promise((resolve, reject) =>
  db.commit(err => err ? reject(err) : resolve())
);

const rollback = () => new Promise(resolve =>
  db.rollback(() => resolve())
);

// PLACE ORDER FROM CUSTOMER CART
router.post('/', verifyToken, async (req, res) => {
  try {
    await begin();

    const cart = await query(
      `SELECT cart.product_id, cart.quantity,
              products.name, products.price, products.stock
       FROM cart
       JOIN products ON products.id = cart.product_id
       WHERE cart.user_id = ?
       FOR UPDATE`,
      [req.user.id]
    );

    if (cart.length === 0) {
      throw new Error('Your cart is empty.');
    }

    let total = 0;

    for (const item of cart) {
      if (Number(item.stock) < Number(item.quantity)) {
        throw new Error(`Insufficient stock for ${item.name}.`);
      }

      total += Number(item.price) * Number(item.quantity);
    }

    const orderResult = await query(
      'INSERT INTO orders (user_id, total_amount, status) VALUES (?, ?, ?)',
      [req.user.id, total.toFixed(2), 'Pending']
    );

    const orderId = orderResult.insertId;

    for (const item of cart) {
      await query(
        `INSERT INTO order_items
         (order_id, product_id, quantity, price)
         VALUES (?, ?, ?, ?)`,
        [orderId, item.product_id, item.quantity, item.price]
      );

      const update = await query(
        `UPDATE products
         SET stock = stock - ?
         WHERE id = ? AND stock >= ?`,
        [item.quantity, item.product_id, item.quantity]
      );

      if (update.affectedRows === 0) {
        throw new Error(`Stock changed for ${item.name}. Please try again.`);
      }
    }

    await query('DELETE FROM cart WHERE user_id = ?', [req.user.id]);

    await commit();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully! Payment method: Cash on Delivery.',
      order_id: orderId,
      total_amount: Number(total.toFixed(2)),
      payment_method: 'Cash on Delivery'
    });
  } catch (error) {
    await rollback();

    res.status(400).json({
      success: false,
      message: error.message || 'Unable to place order.'
    });
  }
});

// GET ORDERS: ADMIN ALL, CUSTOMER OWN
router.get('/', verifyToken, async (req, res) => {
  try {
    let sql = `
      SELECT orders.*, users.name AS customer_name, users.email
      FROM orders
      JOIN users ON users.id = orders.user_id
    `;
    let values = [];

    if (req.user.role !== 'admin') {
      sql += ' WHERE orders.user_id = ?';
      values.push(req.user.id);
    }

    sql += ' ORDER BY orders.id DESC';

    const orders = await query(sql, values);

    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// GET ORDER DETAILS
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID.'
      });
    }

    let sql = 'SELECT * FROM orders WHERE id = ?';
    let values = [orderId];

    if (req.user.role !== 'admin') {
      sql += ' AND user_id = ?';
      values.push(req.user.id);
    }

    const orders = await query(sql, values);

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.'
      });
    }

    const items = await query(
      `SELECT order_items.*, products.name AS product_name
       FROM order_items
       JOIN products ON products.id = order_items.product_id
       WHERE order_items.order_id = ?`,
      [orderId]
    );

    res.json({
      success: true,
      order: orders[0],
      items
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// UPDATE ORDER STATUS - ADMIN ONLY
router.put('/:id/status', verifyToken, adminOnly, async (req, res) => {
  const { status } = req.body;
  const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  if (!allowed.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid order status.'
    });
  }

  try {
    await begin();

    const orders = await query(
      'SELECT * FROM orders WHERE id = ? FOR UPDATE',
      [req.params.id]
    );

    if (!orders.length) {
      throw new Error('Order not found.');
    }

    const oldStatus = orders[0].status;

    if (oldStatus === 'Cancelled' && status !== 'Cancelled') {
      throw new Error('A cancelled order cannot be reopened.');
    }

    if (status === 'Cancelled' && oldStatus !== 'Cancelled') {
      const items = await query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [req.params.id]
      );

      for (const item of items) {
        await query(
          'UPDATE products SET stock = stock + ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }
    }

    await query(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    await commit();

    res.json({
      success: true,
      message: 'Order status updated successfully.'
    });
  } catch (error) {
    await rollback();

    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
