
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { verifyToken, adminOnly } = require('./middleware/authMiddleware');
const productRoutes = require('./routes/product');
const categoryRoutes = require('./routes/category');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/order');

const authRoutes = require('./routes/auth');
const db = require('./config/db');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// Home route
app.get('/', (req, res) => {
    res.send('Footwear Retail Management System API is running!');
});

// Database testing route
app.get('/api/test-db', (req, res) => {
    db.query('SELECT 1 AS result', (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Database connection failed',
                error: err.message
            });
        }

        res.json({
            success: true,
            message: 'MySQL Database Connected Successfully!',
            data: results
        });
    });
});

// Server
const PORT = process.env.PORT || 5000;

// Logged-in user route

app.get('/api/profile', verifyToken, (req, res) => {
    const sql = 'SELECT id, name, email, role FROM users WHERE id = ?';

    db.query(sql, [req.user.id], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Database error',
                error: err.message
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'Profile accessed successfully',
            user: results[0]
        });
    });
});


// Admin-only route
app.get('/api/admin/dashboard', verifyToken, adminOnly, (req, res) => {
    res.json({
        success: true,
        message: 'Welcome to Admin Dashboard'
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
