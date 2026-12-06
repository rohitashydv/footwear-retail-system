
const express = require('express');
const router = express.Router();

const db = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

// ADD TO CART
router.post('/add', verifyToken, (req, res) => {
    const productId = Number(req.body.product_id);
    const quantity = Number(req.body.quantity || 1);
    const variantId = req.body.variant_id
        ? Number(req.body.variant_id)
        : 0;

    const userId = req.user.id;

    if (
        !Number.isInteger(productId) || productId <= 0 ||
        !Number.isInteger(quantity) || quantity <= 0 ||
        !Number.isInteger(variantId) || variantId < 0
    ) {
        return res.status(400).json({
            success: false,
            message: 'Invalid product, variant or quantity'
        });
    }

    db.query(
        'SELECT id, stock FROM products WHERE id = ?',
        [productId],
        (err, products) => {
            if (err) return res.status(500).json({ success: false, message: err.message });

            if (!products.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Product not found'
                });
            }

            const addItem = (stock) => {
                if (quantity > Number(stock)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Insufficient stock'
                    });
                }

                db.query(
                    `SELECT id, quantity FROM cart
                     WHERE user_id = ? AND product_id = ? AND variant_id = ?`,
                    [userId, productId, variantId],
                    (err, rows) => {
                        if (err) return res.status(500).json({ success: false, message: err.message });

                        if (rows.length) {
                            const newQuantity = Number(rows[0].quantity) + quantity;

                            if (newQuantity > Number(stock)) {
                                return res.status(400).json({
                                    success: false,
                                    message: 'Not enough stock for requested quantity'
                                });
                            }

                            db.query(
                                'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
                                [newQuantity, rows[0].id, userId],
                                (err) => {
                                    if (err) return res.status(500).json({ success: false, message: err.message });

                                    res.json({
                                        success: true,
                                        message: 'Cart quantity updated'
                                    });
                                }
                            );
                        } else {
                            db.query(
                                `INSERT INTO cart
                                 (user_id, product_id, variant_id, quantity)
                                 VALUES (?, ?, ?, ?)`,
                                [userId, productId, variantId, quantity],
                                (err) => {
                                    if (err) return res.status(500).json({ success: false, message: err.message });

                                    res.json({
                                        success: true,
                                        message: 'Product added to cart'
                                    });
                                }
                            );
                        }
                    }
                );
            };

            if (variantId > 0) {
                db.query(
                    `SELECT stock FROM product_variants
                     WHERE id = ? AND product_id = ?`,
                    [variantId, productId],
                    (err, variants) => {
                        if (err) return res.status(500).json({ success: false, message: err.message });

                        if (!variants.length) {
                            return res.status(400).json({
                                success: false,
                                message: 'Selected variant not found'
                            });
                        }

                        addItem(variants[0].stock);
                    }
                );
            } else {
                addItem(products[0].stock);
            }
        }
    );
});


// GET CART
router.get('/', verifyToken, (req, res) => {
    const sql = `
        SELECT
            cart.id AS cart_id,
            products.id AS product_id,
            products.name,
            products.price,
            products.image,
            cart.quantity,
            cart.variant_id,
            CASE
                WHEN cart.variant_id > 0 THEN product_variants.size
                ELSE NULL
            END AS size,
            CASE
                WHEN cart.variant_id > 0 THEN product_variants.color
                ELSE NULL
            END AS color,
            CASE
                WHEN cart.variant_id > 0 THEN product_variants.stock
                ELSE products.stock
            END AS available_stock,
            (products.price * cart.quantity) AS subtotal
        FROM cart
        JOIN products ON products.id = cart.product_id
        LEFT JOIN product_variants
            ON product_variants.id = cart.variant_id
        WHERE cart.user_id = ?
        ORDER BY cart.id DESC
    `;

    db.query(sql, [req.user.id], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: err.message });

        const total = results.reduce(
            (sum, item) => sum + Number(item.subtotal),
            0
        );

        res.json({
            success: true,
            items: results,
            total: Number(total.toFixed(2))
        });
    });
});


// UPDATE QUANTITY
router.put('/:id', verifyToken, (req, res) => {
    const cartId = Number(req.params.id);
    const quantity = Number(req.body.quantity);

    if (
        !Number.isInteger(cartId) || cartId <= 0 ||
        !Number.isInteger(quantity) || quantity <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: 'Invalid cart ID or quantity'
        });
    }

    db.query(
        `SELECT cart.product_id, cart.variant_id, products.stock
         FROM cart
         JOIN products ON products.id = cart.product_id
         WHERE cart.id = ? AND cart.user_id = ?`,
        [cartId, req.user.id],
        (err, rows) => {
            if (err) return res.status(500).json({ success: false, message: err.message });

            if (!rows.length) {
                return res.status(404).json({
                    success: false,
                    message: 'Cart item not found'
                });
            }

            const item = rows[0];

            const saveQuantity = (stock) => {
                if (quantity > Number(stock)) {
                    return res.status(400).json({
                        success: false,
                        message: 'Requested quantity exceeds available stock'
                    });
                }

                db.query(
                    'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
                    [quantity, cartId, req.user.id],
                    (err) => {
                        if (err) return res.status(500).json({ success: false, message: err.message });

                        res.json({
                            success: true,
                            message: 'Cart quantity updated'
                        });
                    }
                );
            };

            if (Number(item.variant_id) > 0) {
                db.query(
                    'SELECT stock FROM product_variants WHERE id = ? AND product_id = ?',
                    [item.variant_id, item.product_id],
                    (err, variants) => {
                        if (err) return res.status(500).json({ success: false, message: err.message });

                        if (!variants.length) {
                            return res.status(400).json({
                                success: false,
                                message: 'Selected variant is unavailable'
                            });
                        }

                        saveQuantity(variants[0].stock);
                    }
                );
            } else {
                saveQuantity(item.stock);
            }
        }
    );
});


// REMOVE ITEM
router.delete('/:id', verifyToken, (req, res) => {
    db.query(
        'DELETE FROM cart WHERE id = ? AND user_id = ?',
        [req.params.id, req.user.id],
        (err, result) => {
            if (err) return res.status(500).json({ success: false, message: err.message });

            if (!result.affectedRows) {
                return res.status(404).json({
                    success: false,
                    message: 'Cart item not found'
                });
            }

            res.json({
                success: true,
                message: 'Product removed from cart'
            });
        }
    );
});


// CLEAR CART
router.delete('/', verifyToken, (req, res) => {
    db.query(
        'DELETE FROM cart WHERE user_id = ?',
        [req.user.id],
        (err) => {
            if (err) return res.status(500).json({ success: false, message: err.message });

            res.json({
                success: true,
                message: 'Cart cleared successfully'
            });
        }
    );
});

module.exports = router;
