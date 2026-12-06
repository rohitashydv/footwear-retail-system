import { useEffect, useState } from "react";
import axios from "axios";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Package,
  Save,
  Palette,
  Ruler,
  RefreshCw,
} from "lucide-react";

const API = "http://localhost:5000/api";

function AdminProducts({ onProductChanged }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [variantLoading, setVariantLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category_id: "",
    description: "",
    price: "",
    image: "",
    stock: "",
  });

  const [variantForm, setVariantForm] = useState({
    size: "",
    color: "",
    stock: "",
  });

  const token = localStorage.getItem("token");
  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const loadData = async () => {
    try {
      const [p, c] = await Promise.all([
        axios.get(`${API}/products`),
        axios.get(`${API}/categories`),
      ]);

      setProducts(p.data.products || []);
      setCategories(c.data.categories || []);

      if (selectedProduct) {
        const updated = (p.data.products || []).find(
          (item) => Number(item.id) === Number(selectedProduct.id),
        );

        setSelectedProduct(updated || null);
      }
    } catch (error) {
      alert(error.response?.data?.message || "Data loading failed");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: "",
      category_id: "",
      description: "",
      price: "",
      image: "",
      stock: "",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        ...form,
        category_id: form.category_id ? Number(form.category_id) : null,
        price: Number(form.price),
        stock: Number(form.stock || 0),
      };

      if (editingId) {
        await axios.put(`${API}/products/${editingId}`, data, { headers });

        alert("Product updated successfully!");
      } else {
        await axios.post(`${API}/products`, data, { headers });

        alert("Product added successfully!");
      }

      resetForm();
      await loadData();

      if (onProductChanged) {
        await onProductChanged();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  const editProduct = (product) => {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      category_id: product.category_id || "",
      description: product.description || "",
      price: product.price || "",
      image: product.image || "",
      stock: product.stock ?? 0,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const deleteProduct = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product?",
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API}/products/${id}`, { headers });

      alert("Product deleted successfully!");

      if (selectedProduct?.id === id) {
        setSelectedProduct(null);
      }

      await loadData();

      if (onProductChanged) {
        await onProductChanged();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  // OPEN SIZE AND COLOR MANAGER
  const openVariantManager = (product) => {
    setSelectedProduct(product);
    setEditingVariantId(null);

    setVariantForm({
      size: "",
      color: "",
      stock: "",
    });
  };

  // RESET VARIANT FORM
  const resetVariantForm = () => {
    setEditingVariantId(null);

    setVariantForm({
      size: "",
      color: "",
      stock: "",
    });
  };

  // EDIT EXISTING VARIANT
  const editVariant = (variant) => {
    setEditingVariantId(variant.id);

    setVariantForm({
      size: variant.size || "",
      color: variant.color || "",
      stock: variant.stock ?? 0,
    });
  };

  // ADD OR UPDATE VARIANT
  const saveVariant = async (e) => {
    e.preventDefault();

    if (!selectedProduct) return;

    if (
      !variantForm.size.trim() ||
      !variantForm.color.trim() ||
      variantForm.stock === ""
    ) {
      alert("Please enter size, color and stock.");
      return;
    }

    const stock = Number(variantForm.stock);

    if (!Number.isInteger(stock) || stock < 0) {
      alert("Stock must be a valid non-negative whole number.");
      return;
    }

    const data = {
      size: variantForm.size.trim(),
      color: variantForm.color.trim(),
      stock,
    };

    setVariantLoading(true);

    try {
      if (editingVariantId) {
        await axios.put(`${API}/products/variants/${editingVariantId}`, data, {
          headers,
        });

        alert("Size, color and stock updated successfully!");
      } else {
        await axios.post(
          `${API}/products/${selectedProduct.id}/variants`,
          data,
          { headers },
        );

        alert("New size and color added successfully!");
      }

      resetVariantForm();

      await loadData();

      if (onProductChanged) {
        await onProductChanged();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Unable to save variant");
    } finally {
      setVariantLoading(false);
    }
  };

  // DELETE VARIANT
  const deleteVariant = async (variantId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this size and color?",
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`${API}/products/variants/${variantId}`, { headers });

      alert("Variant deleted successfully!");

      if (editingVariantId === variantId) {
        resetVariantForm();
      }

      await loadData();

      if (onProductChanged) {
        await onProductChanged();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Unable to delete variant");
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "11px 12px",
    border: "1px solid #ddd",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box",
    outline: "none",
  };

  const primaryButton = {
    padding: "11px 16px",
    background: "#795548",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "7px",
  };

  const secondaryButton = {
    padding: "10px 13px",
    background: "#f5f0ed",
    color: "#795548",
    border: "1px solid #e4d8d1",
    borderRadius: "7px",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  };

  return (
    <div style={{ padding: "20px", color: "#30251f" }}>
      <h2 style={{ marginBottom: "5px" }}>Product Management</h2>
      <p style={{ color: "#777", marginTop: 0 }}>
        Manage footwear products, sizes, colors and inventory.
      </p>

      {/* PRODUCT FORM */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gap: "13px",
          maxWidth: "550px",
          margin: "25px 0",
          padding: "22px",
          background: "#fff",
          borderRadius: "12px",
          border: "1px solid #e8e0dc",
          boxShadow: "0 3px 12px rgba(0,0,0,0.04)",
        }}
      >
        <h3 style={{ margin: "0 0 5px" }}>
          {editingId ? "Edit Product" : "Add New Product"}
        </h3>

        <input
          style={inputStyle}
          name="name"
          placeholder="Product Name"
          value={form.name}
          onChange={handleChange}
          required
        />

        <select
          style={inputStyle}
          name="category_id"
          value={form.category_id}
          onChange={handleChange}
        >
          <option value="">Select Category</option>

          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <textarea
          style={inputStyle}
          name="description"
          placeholder="Product Description"
          value={form.description}
          onChange={handleChange}
          rows={3}
        />

        <input
          style={inputStyle}
          name="price"
          type="number"
          min="0"
          placeholder="Price"
          value={form.price}
          onChange={handleChange}
          required
        />

        <input
          style={inputStyle}
          name="image"
          placeholder="Image URL"
          value={form.image}
          onChange={handleChange}
        />

        <input
          style={inputStyle}
          name="stock"
          type="number"
          min="0"
          placeholder="Total Stock"
          value={form.stock}
          onChange={handleChange}
        />

        <button type="submit" disabled={loading} style={primaryButton}>
          {loading ? (
            "Please wait..."
          ) : (
            <>
              <Save size={17} />
              {editingId ? "Update Product" : "Add Product"}
            </>
          )}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm} style={secondaryButton}>
            <X size={16} /> Cancel Edit
          </button>
        )}
      </form>

      {/* VARIANT MANAGER */}
      {selectedProduct && (
        <div
          style={{
            margin: "25px 0",
            padding: "22px",
            background: "#fff",
            border: "1px solid #dfd2ca",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
              marginBottom: "18px",
            }}
          >
            <div>
              <h3 style={{ margin: 0 }}>Manage Sizes & Colors</h3>
              <p style={{ color: "#777", margin: "5px 0 0" }}>
                {selectedProduct.name}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              style={{
                ...secondaryButton,
                padding: "8px",
              }}
              title="Close manager"
            >
              <X size={18} />
            </button>
          </div>

          {/* VARIANT FORM */}
          <form
            onSubmit={saveVariant}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
              gap: "12px",
              padding: "16px",
              background: "#faf7f5",
              borderRadius: "10px",
              marginBottom: "20px",
            }}
          >
            <div>
              <label style={{ display: "block", marginBottom: "7px" }}>
                <Ruler size={14} style={{ verticalAlign: "middle" }} /> Size
              </label>
              <input
                style={inputStyle}
                placeholder="e.g. 7, 8, 9"
                value={variantForm.size}
                onChange={(e) =>
                  setVariantForm({
                    ...variantForm,
                    size: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "7px" }}>
                <Palette size={14} style={{ verticalAlign: "middle" }} /> Color
              </label>
              <input
                style={inputStyle}
                placeholder="e.g. Black"
                value={variantForm.color}
                onChange={(e) =>
                  setVariantForm({
                    ...variantForm,
                    color: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "7px" }}>
                <Package size={14} style={{ verticalAlign: "middle" }} /> Stock
              </label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                step="1"
                placeholder="Quantity"
                value={variantForm.stock}
                onChange={(e) =>
                  setVariantForm({
                    ...variantForm,
                    stock: e.target.value,
                  })
                }
                required
              />
            </div>

            <div style={{ display: "flex", alignItems: "end", gap: "8px" }}>
              <button
                type="submit"
                disabled={variantLoading}
                style={{ ...primaryButton, flex: 1 }}
              >
                {variantLoading ? (
                  "Saving..."
                ) : (
                  <>
                    {editingVariantId ? <Save size={16} /> : <Plus size={16} />}
                    {editingVariantId ? "Update" : "Add"}
                  </>
                )}
              </button>

              {editingVariantId && (
                <button
                  type="button"
                  onClick={resetVariantForm}
                  style={secondaryButton}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </form>

          {/* EXISTING VARIANTS */}
          <h4 style={{ marginBottom: "12px" }}>
            Available Variants ({selectedProduct.variants?.length || 0})
          </h4>

          {selectedProduct.variants?.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  minWidth: "470px",
                  borderCollapse: "collapse",
                }}
              >
                <thead>
                  <tr style={{ background: "#f5f0ed" }}>
                    <th style={cellStyle}>Size</th>
                    <th style={cellStyle}>Color</th>
                    <th style={cellStyle}>Stock</th>
                    <th style={cellStyle}>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {selectedProduct.variants.map((v) => (
                    <tr key={v.id}>
                      <td style={cellStyle}>{v.size}</td>
                      <td style={cellStyle}>{v.color}</td>
                      <td style={cellStyle}>
                        <span
                          style={{
                            color: Number(v.stock) > 0 ? "#24834a" : "#c0392b",
                            fontWeight: 600,
                          }}
                        >
                          {v.stock}
                        </span>
                      </td>

                      <td style={cellStyle}>
                        <button
                          type="button"
                          onClick={() => editVariant(v)}
                          title="Edit size, color and stock"
                          style={{
                            ...secondaryButton,
                            padding: "7px",
                            marginRight: "7px",
                          }}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteVariant(v.id)}
                          title="Delete variant"
                          style={{
                            ...secondaryButton,
                            padding: "7px",
                            color: "#c0392b",
                            borderColor: "#f0d0d0",
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ color: "#888" }}>
              No sizes or colors added yet. Add your first variant above.
            </p>
          )}
        </div>
      )}

      {/* ALL PRODUCTS */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <h3>All Products ({products.length})</h3>

        <button type="button" onClick={loadData} style={secondaryButton}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            minWidth: "550px",
            borderCollapse: "collapse",
            marginTop: "15px",
            background: "#fff",
          }}
        >
          <thead>
            <tr style={{ background: "#f5f0ed" }}>
              <th style={cellStyle}>Product</th>
              <th style={cellStyle}>Price</th>
              <th style={cellStyle}>Total Stock</th>
              <th style={cellStyle}>Variants</th>
              <th style={cellStyle}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td style={cellStyle}>
                  <strong>{p.name}</strong>
                </td>

                <td style={cellStyle}>₹{p.price}</td>

                <td style={cellStyle}>{p.stock}</td>

                <td style={cellStyle}>{p.variants?.length || 0}</td>

                <td style={cellStyle}>
                  <div
                    style={{ display: "flex", gap: "7px", flexWrap: "wrap" }}
                  >
                    <button
                      type="button"
                      onClick={() => openVariantManager(p)}
                      title="Manage sizes and colors"
                      style={{
                        ...primaryButton,
                        padding: "8px 10px",
                        fontSize: "12px",
                      }}
                    >
                      <Ruler size={15} />
                      Sizes & Colors
                    </button>

                    <button
                      type="button"
                      onClick={() => editProduct(p)}
                      title="Edit Product"
                      style={{ ...secondaryButton, padding: "8px" }}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      title="Delete Product"
                      style={{
                        ...secondaryButton,
                        padding: "8px",
                        color: "#c0392b",
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {products.length === 0 && (
        <p style={{ color: "#888" }}>No products found.</p>
      )}
    </div>
  );
}

const cellStyle = {
  padding: "12px",
  textAlign: "left",
  borderBottom: "1px solid #eee",
  fontSize: "14px",
};

export default AdminProducts;
