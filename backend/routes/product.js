
const express = require("express");
const router = express.Router();
const db = require("../config/db");

const {
  verifyToken,
  adminOnly,
} = require("../middleware/authMiddleware");

// GET ALL PRODUCTS WITH VARIANTS
router.get("/", (req, res) => {
  const sql = `
    SELECT
      p.*,
      c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY p.id DESC
  `;

  db.query(sql, (err, products) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Unable to fetch products",
      });
    }

    if (!products.length) {
      return res.json({ success: true, products: [] });
    }

    const ids = products.map((p) => p.id);

    db.query(
      "SELECT * FROM product_variants WHERE product_id IN (?) ORDER BY id",
      [ids],
      (variantErr, variants) => {
        if (variantErr) {
          return res.status(500).json({
            success: false,
            message: "Unable to fetch variants",
          });
        }

        const result = products.map((product) => ({
          ...product,
          variants: variants.filter(
            (v) => Number(v.product_id) === Number(product.id)
          ),
        }));

        res.json({
          success: true,
          products: result,
        });
      }
    );
  });
});

// CREATE PRODUCT
router.post("/", verifyToken, adminOnly, (req, res) => {
  const {
    category_id,
    name,
    description,
    price,
    image,
    stock,
  } = req.body;

  if (!name || price === undefined || Number(price) < 0) {
    return res.status(400).json({
      success: false,
      message: "Valid product name and price are required",
    });
  }

  const sql = `
    INSERT INTO products
    (category_id, name, description, price, image, stock)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [
      category_id || null,
      name,
      description || "",
      Number(price),
      image || "",
      Math.max(0, Number(stock) || 0),
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Product creation failed",
        });
      }

      res.status(201).json({
        success: true,
        message: "Product created successfully",
        productId: result.insertId,
      });
    }
  );
});

// ADD VARIANT
router.post("/:id/variants", verifyToken, adminOnly, (req, res) => {
  const productId = Number(req.params.id);
  const { size, color, stock } = req.body;
  const quantity = Number(stock);

  if (
    !size ||
    !color ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid size, color and stock are required",
    });
  }

  db.query(
    "SELECT id FROM products WHERE id = ?",
    [productId],
    (err, products) => {
      if (err || !products.length) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      db.query(
        `INSERT INTO product_variants
         (product_id, size, color, stock)
         VALUES (?, ?, ?, ?)`,
        [productId, size, color, quantity],
        (insertErr, result) => {
          if (insertErr) {
            return res.status(500).json({
              success: false,
              message: "Unable to add variant",
            });
          }

          db.query(
            `UPDATE products
             SET stock = (
               SELECT COALESCE(SUM(stock), 0)
               FROM product_variants
               WHERE product_id = ?
             )
             WHERE id = ?`,
            [productId, productId],
            () => {
              res.status(201).json({
                success: true,
                message: "Variant added successfully",
                variantId: result.insertId,
              });
            }
          );
        }
      );
    }
  );
});

// UPDATE VARIANT STOCK / DETAILS
router.put("/variants/:variantId", verifyToken, adminOnly, (req, res) => {
  const variantId = Number(req.params.variantId);
  const { size, color, stock } = req.body;

  const quantity = Number(stock);

  if (
    !size ||
    !color ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid variant details",
    });
  }

  db.query(
    "SELECT * FROM product_variants WHERE id = ?",
    [variantId],
    (err, rows) => {
      if (err || !rows.length) {
        return res.status(404).json({
          success: false,
          message: "Variant not found",
        });
      }

      const oldVariant = rows[0];

      db.query(
        `UPDATE product_variants
         SET size = ?, color = ?, stock = ?
         WHERE id = ?`,
        [size, color, quantity, variantId],
        (updateErr) => {
          if (updateErr) {
            return res.status(500).json({
              success: false,
              message: "Variant update failed",
            });
          }

          const difference = quantity - Number(oldVariant.stock);

          db.query(
            `INSERT INTO inventory_logs
             (product_id, variant_id, change_type,
              quantity_change, previous_stock, new_stock, note, admin_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              oldVariant.product_id,
              variantId,
              "ADJUSTMENT",
              difference,
              oldVariant.stock,
              quantity,
              "Variant stock updated",
              req.user.id,
            ],
            () => {
              db.query(
                `UPDATE products
                 SET stock = (
                   SELECT COALESCE(SUM(stock), 0)
                   FROM product_variants
                   WHERE product_id = ?
                 )
                 WHERE id = ?`,
                [oldVariant.product_id, oldVariant.product_id],
                () => {
                  res.json({
                    success: true,
                    message: "Variant updated successfully",
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

// DELETE VARIANT
router.delete("/variants/:variantId", verifyToken, adminOnly, (req, res) => {
  const variantId = Number(req.params.variantId);

  db.query(
    "SELECT * FROM product_variants WHERE id = ?",
    [variantId],
    (err, rows) => {
      if (err || !rows.length) {
        return res.status(404).json({
          success: false,
          message: "Variant not found",
        });
      }

      const productId = rows[0].product_id;

      db.query(
        "DELETE FROM product_variants WHERE id = ?",
        [variantId],
        (deleteErr) => {
          if (deleteErr) {
            return res.status(500).json({
              success: false,
              message: "Unable to delete variant",
            });
          }

          db.query(
            `UPDATE products
             SET stock = (
               SELECT COALESCE(SUM(stock), 0)
               FROM product_variants
               WHERE product_id = ?
             )
             WHERE id = ?`,
            [productId, productId],
            () => {
              res.json({
                success: true,
                message: "Variant deleted successfully",
              });
            }
          );
        }
      );
    }
  );
});

// UPDATE PRODUCT
router.put("/:id", verifyToken, adminOnly, (req, res) => {
  const {
    category_id,
    name,
    description,
    price,
    image,
    stock,
  } = req.body;

  const sql = `
    UPDATE products
    SET category_id = ?,
        name = ?,
        description = ?,
        price = ?,
        image = ?,
        stock = ?
    WHERE id = ?
  `;

  db.query(
    sql,
    [
      category_id || null,
      name,
      description || "",
      Number(price),
      image || "",
      Math.max(0, Number(stock) || 0),
      req.params.id,
    ],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Product update failed",
        });
      }

      if (!result.affectedRows) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      res.json({
        success: true,
        message: "Product updated successfully",
      });
    }
  );
});

// DELETE PRODUCT
router.delete("/:id", verifyToken, adminOnly, (req, res) => {
  db.query(
    "DELETE FROM products WHERE id = ?",
    [req.params.id],
    (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Delete failed. Product may be used in existing orders.",
        });
      }

      if (!result.affectedRows) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      res.json({
        success: true,
        message: "Product deleted successfully",
      });
    }
  );
});

// GET SINGLE PRODUCT
router.get("/:id", (req, res) => {
  db.query(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = ?`,
    [req.params.id],
    (err, products) => {
      if (err || !products.length) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      db.query(
        "SELECT * FROM product_variants WHERE product_id = ?",
        [req.params.id],
        (variantErr, variants) => {
          if (variantErr) {
            return res.status(500).json({
              success: false,
              message: "Unable to fetch variants",
            });
          }

          res.json({
            success: true,
            product: {
              ...products[0],
              variants,
            },
          });
        }
      );
    }
  );
});

module.exports = router;
