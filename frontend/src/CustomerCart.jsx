import { useEffect, useState } from "react";
import axios from "axios";
import {
  ShoppingBag,
  Trash2,
  RefreshCw,
  Plus,
  Minus,
  ShieldCheck,
  Truck,
  CreditCard,
  PackageCheck,
} from "lucide-react";
import "./CustomerCart.css";

const API = "http://localhost:5000/api";

export default function CustomerCart({ token, onOrderPlaced }) {
  const [items, setItems] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const headers = { Authorization: `Bearer ${token}` };

  const loadCart = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/cart`, { headers });
      const data = res.data.items || [];
      setItems(data);

      const values = {};
      data.forEach((item) => {
        values[item.cart_id] = Number(item.quantity);
      });
      setQuantities(values);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, [token]);

  const updateLocalQuantity = (id, value, stock) => {
    let qty = Number(value);
    if (!Number.isInteger(qty) || qty < 1) return;
    if (stock !== null && stock !== undefined) {
      qty = Math.min(qty, Number(stock));
    }
    setQuantities((prev) => ({ ...prev, [id]: qty }));
  };

  const saveQuantity = async (item) => {
    const qty = Number(quantities[item.cart_id]);

    if (!Number.isInteger(qty) || qty < 1) {
      alert("Enter a valid quantity");
      return;
    }

    if (item.stock != null && qty > Number(item.stock)) {
      alert(`Only ${item.stock} items are available`);
      return;
    }

    setSavingId(item.cart_id);
    try {
      await axios.put(
        `${API}/cart/${item.cart_id}`,
        { quantity: qty },
        { headers },
      );
      await loadCart();
    } catch (err) {
      alert(err.response?.data?.message || "Update failed");
    } finally {
      setSavingId(null);
    }
  };

  const removeItem = async (id) => {
    if (!window.confirm("Remove this product from your cart?")) return;
    try {
      await axios.delete(`${API}/cart/${id}`, { headers });
      await loadCart();
    } catch (err) {
      alert(err.response?.data?.message || "Remove failed");
    }
  };

  const placeOrder = async () => {
    if (!items.length) return;

    const changed = items.some(
      (item) => Number(quantities[item.cart_id]) !== Number(item.quantity),
    );

    if (changed) {
      alert("Please save your quantity changes first.");
      return;
    }

    if (!window.confirm("Confirm your Cash on Delivery order?")) return;

    setPlacingOrder(true);
    try {
      const res = await axios.post(`${API}/orders`, {}, { headers });

      alert(
        `${res.data.message}\nOrder ID: ${res.data.order_id}\nTotal: ₹${Number(res.data.total_amount).toLocaleString("en-IN")}`,
      );

      await loadCart();
      if (onOrderPlaced) onOrderPlaced();
    } catch (err) {
      alert(err.response?.data?.message || "Order placement failed");
    } finally {
      setPlacingOrder(false);
    }
  };

  const total = items.reduce((sum, item) => {
    return (
      sum +
      Number(item.price) * Number(quantities[item.cart_id] ?? item.quantity)
    );
  }, 0);

  const totalQuantity = items.reduce(
    (sum, item) => sum + Number(quantities[item.cart_id] ?? item.quantity),
    0,
  );

  const changed = items.some(
    (item) => Number(quantities[item.cart_id]) !== Number(item.quantity),
  );

  return (
    <div className="lux-cart">
      <div className="lux-cart-heading">
        <div>
          <span className="lux-eyebrow">YOUR SELECTION</span>
          <h2>Shopping Bag</h2>
          <p>{items.length} different products in your bag</p>
        </div>

        <button className="lux-refresh" onClick={loadCart} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {loading && <div className="lux-empty">Loading your shopping bag...</div>}

      {!loading && items.length === 0 && (
        <div className="lux-empty">
          <ShoppingBag size={48} />
          <h3>Your shopping bag is empty</h3>
          <p>Discover your perfect pair of footwear.</p>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="lux-cart-layout">
          <div className="lux-cart-products">
            {items.map((item) => {
              const qty = Number(quantities[item.cart_id] ?? item.quantity);
              const stock = item.stock == null ? null : Number(item.stock);

              return (
                <div className="lux-product" key={item.cart_id}>
                  <div className="lux-product-image">
                    {item.image ? (
                      <img src={item.image} alt={item.name} />
                    ) : (
                      <ShoppingBag size={35} />
                    )}
                  </div>

                  <div className="lux-product-details">
                    <div className="lux-product-top">
                      <div>
                        <span className="lux-product-label">
                          FOOTWEAR COLLECTION
                        </span>
                        <h3>{item.name}</h3>
                        <p className="lux-unit-price">
                          ₹{Number(item.price).toLocaleString("en-IN")} / pair
                        </p>
                      </div>

                      <button
                        className="lux-remove"
                        onClick={() => removeItem(item.cart_id)}
                        title="Remove product"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="lux-product-bottom">
                      <div className="lux-quantity">
                        <button
                          onClick={() =>
                            updateLocalQuantity(item.cart_id, qty - 1, stock)
                          }
                          disabled={qty <= 1}
                        >
                          <Minus size={14} />
                        </button>

                        <span>{qty}</span>

                        <button
                          onClick={() =>
                            updateLocalQuantity(item.cart_id, qty + 1, stock)
                          }
                          disabled={stock !== null && qty >= stock}
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        className="lux-update"
                        onClick={() => saveQuantity(item)}
                        disabled={
                          savingId === item.cart_id ||
                          qty === Number(item.quantity)
                        }
                      >
                        {savingId === item.cart_id ? "Saving..." : "Update"}
                      </button>

                      <strong>
                        ₹{(Number(item.price) * qty).toLocaleString("en-IN")}
                      </strong>
                    </div>

                    {stock !== null && (
                      <p className="lux-stock">
                        {stock > 0
                          ? `${stock} pairs available`
                          : "Out of stock"}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lux-summary">
            <span className="lux-eyebrow">ORDER DETAILS</span>
            <h3>Order Summary</h3>

            <div className="lux-summary-line">
              <span>Products</span>
              <strong>{items.length}</strong>
            </div>

            <div className="lux-summary-line">
              <span>Total Quantity</span>
              <strong>{totalQuantity} pairs</strong>
            </div>

            <div className="lux-summary-line">
              <span>Delivery</span>
              <strong className="lux-free">Free</strong>
            </div>

            <div className="lux-summary-total">
              <span>Grand Total</span>
              <strong>₹{total.toLocaleString("en-IN")}</strong>
            </div>

            <div className="lux-payment">
              <CreditCard size={19} />
              <div>
                <strong>Cash on Delivery</strong>
                <p>Pay when your order arrives</p>
              </div>
            </div>

            {changed && (
              <p className="lux-warning">
                Save your quantity changes before checkout.
              </p>
            )}

            <button
              className="lux-checkout"
              onClick={placeOrder}
              disabled={placingOrder || changed || items.length === 0}
            >
              <PackageCheck size={19} />
              {placingOrder ? "Processing Order..." : "CONFIRM & PLACE ORDER"}
            </button>

            <div className="lux-trust">
              <ShieldCheck size={17} />
              <span>Secure Order Processing</span>
            </div>

            <div className="lux-trust">
              <Truck size={17} />
              <span>Convenient Home Delivery</span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
