
const express = require('express');
const router = express.Router();
const db = require('../config/db');

const {
    verifyToken,
    adminOnly
} = require('../middleware/authMiddleware');

// GET ALL CATEGORIES
router.get('/', (req, res) => {
    const sql = 'SELECT * FROM categories ORDER BY id DESC';

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        res.json({
            success: true,
            categories: results
        });
    });
});

// GET SINGLE CATEGORY
router.get('/:id', (req, res) => {
    const sql = 'SELECT * FROM categories WHERE id = ?';

    db.query(sql, [req.params.id], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            category: results[0]
        });
    });
});

// ADD CATEGORY (ADMIN ONLY)
router.post('/', verifyToken, adminOnly, (req, res) => {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Category name is required'
        });
    }

    const sql = `
        INSERT INTO categories (name, description)
        VALUES (?, ?)
    `;

    db.query(sql, [name.trim(), description || null], (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        res.status(201).json({
            success: true,
            message: 'Category added successfully',
            categoryId: result.insertId
        });
    });
});

// UPDATE CATEGORY (ADMIN ONLY)
router.put('/:id', verifyToken, adminOnly, (req, res) => {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Category name is required'
        });
    }

    const sql = `
        UPDATE categories
        SET name = ?, description = ?
        WHERE id = ?
    `;

    db.query(sql, [
        name.trim(),
        description || null,
        req.params.id
    ], (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category updated successfully'
        });
    });
});

// DELETE CATEGORY (ADMIN ONLY)
router.delete('/:id', verifyToken, adminOnly, (req, res) => {
    const sql = 'DELETE FROM categories WHERE id = ?';

    db.query(sql, [req.params.id], (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category deleted successfully'
        });
    });
});

module.exports = router;
