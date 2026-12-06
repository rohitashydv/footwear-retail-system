import { useEffect, useState } from "react";
import axios from "axios";
import { Pencil, Trash2, X } from "lucide-react";

const API = "http://localhost:5000/api";

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);

  const headers = {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  };

  const loadCategories = async () => {
    try {
      const res = await axios.get(`${API}/categories`);
      setCategories(res.data.categories || []);
    } catch (error) {
      alert(error.response?.data?.message || "Unable to load categories");
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const resetForm = () => {
    setName("");
    setDescription("");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const data = { name, description };

      if (editingId) {
        await axios.put(`${API}/categories/${editingId}`, data, { headers });
        alert("Category updated successfully!");
      } else {
        await axios.post(`${API}/categories`, data, { headers });
        alert("Category added successfully!");
      }

      resetForm();
      loadCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Category operation failed");
    }
  };

  const editCategory = (category) => {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description || "");
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("Delete this category?")) return;

    try {
      await axios.delete(`${API}/categories/${id}`, { headers });
      alert("Category deleted successfully!");
      loadCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Category Management</h2>
      <p>Add and manage footwear categories</p>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gap: "12px",
          maxWidth: "500px",
          padding: "20px",
          margin: "20px 0",
          background: "white",
          border: "1px solid #ddd",
          borderRadius: "10px",
        }}
      >
        <h3>{editingId ? "Edit Category" : "Add Category"}</h3>

        <input
          placeholder="Category Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <textarea
          placeholder="Category Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <button type="submit">
          {editingId ? "Update Category" : "Add Category"}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm}>
            <X size={16} /> Cancel
          </button>
        )}
      </form>

      <h3>All Categories ({categories.length})</h3>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.name}</td>
                <td>{c.description || "-"}</td>
                <td>
                  <button onClick={() => editCategory(c)}>
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => deleteCategory(c.id)}
                    style={{ marginLeft: "10px", color: "red" }}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminCategories;
