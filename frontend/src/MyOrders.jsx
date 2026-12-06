import { useEffect, useState } from "react";
import axios from "axios";
import { RefreshCw, Eye, ArrowLeft } from "lucide-react";

const API = "http://localhost:5000/api";

export default function MyOrders({ token }) {
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const loadOrders = async () => {
    setLoading(true);

    try {
      const res = await axios.get(`${API}/orders`, { headers });
      setOrders(res.data.orders || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const viewDetails = async (id) => {
    try {
      const res = await axios.get(`${API}/orders/${id}`, { headers });
      setSelected(res.data.order);
      setItems(res.data.items || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load order details");
    }
  };

  if (selected) {
    return (
      <div className="table-wrap">
        <button onClick={() => setSelected(null)}>
          <ArrowLeft size={16} /> Back to Orders
        </button>

        <h3>Order #{selected.id}</h3>
        <p>
          Status: <strong>{selected.status}</strong>
        </p>
        <p>
          Order Date:{" "}
          {new Date(selected.created_at).toLocaleDateString("en-IN")}
        </p>
        <p>Total: ₹{Number(selected.total_amount).toLocaleString("en-IN")}</p>

        <h3>Order Items</h3>

        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.product_name}</td>
                <td>₹{Number(item.price).toLocaleString("en-IN")}</td>
                <td>{item.quantity}</td>
                <td>
                  ₹
                  {(Number(item.price) * Number(item.quantity)).toLocaleString(
                    "en-IN",
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div>
      <div className="section-heading">
        <div>
          <h3>My Orders</h3>
          <p>Track your footwear orders.</p>
        </div>

        <button onClick={loadOrders} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {loading && <p>Loading orders...</p>}

      {!loading && orders.length === 0 && (
        <p className="empty">You have not placed any orders yet.</p>
      )}

      {orders.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id}</td>
                  <td>
                    {new Date(order.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td>₹{Number(order.total_amount).toLocaleString("en-IN")}</td>
                  <td>{order.status}</td>
                  <td>
                    <button onClick={() => viewDetails(order.id)}>
                      <Eye size={16} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
