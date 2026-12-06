import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
  LayoutDashboard,
  ShoppingBag,
  Tags,
  Package,
  Search,
  LogOut,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Save,
  ClipboardList,
  ShoppingCart,
  Menu,
  ArrowRight,
  Sparkles,
  X,
} from "lucide-react";

import AdminProducts from "./AdminProducts";
import AdminCategories from "./AdminCategories";
import CustomerCart from "./CustomerCart";
import MyOrders from "./MyOrders";
import "./App.css";

const API = "http://localhost:5000/api";
const LOW_STOCK_LIMIT = 10;

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);

  const [page, setPage] = useState("Dashboard");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);

  const [error, setError] = useState("");
  const [loginMode, setLoginMode] = useState(true);

  const [stockDrafts, setStockDrafts] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);

  // SIZE AND COLOR SELECTION
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });

  const authHeaders = {
    headers: { Authorization: `Bearer ${token}` },
  };

  // LOAD PROFILE
  const loadProfile = async (authToken) => {
    try {
      const res = await axios.get(`${API}/profile`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      setUser(res.data.user);
    } catch {
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);
    }
  };

  // LOAD PRODUCTS AND CATEGORIES
  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [p, c] = await Promise.all([
        axios.get(`${API}/products`),
        axios.get(`${API}/categories`),
      ]);

      setProducts(p.data.products || []);
      setCategories(c.data.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load data. Check backend.",
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD ORDERS
  const loadOrders = async () => {
    setOrderLoading(true);

    try {
      const res = await axios.get(`${API}/orders`, authHeaders);
      setOrders(res.data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load orders.");
    } finally {
      setOrderLoading(false);
    }
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = async (id, status) => {
    try {
      await axios.put(`${API}/orders/${id}/status`, { status }, authHeaders);

      alert("Order status updated successfully!");
      await loadOrders();
    } catch (err) {
      alert(err.response?.data?.message || "Status update failed.");
    }
  };

  useEffect(() => {
    if (token) loadProfile(token);
  }, []);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  useEffect(() => {
    if (page === "Orders" && user?.role === "admin") {
      loadOrders();
    }
  }, [page, user]);

  // LOGIN AND REGISTER
  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (loginMode) {
        const res = await axios.post(`${API}/auth/login`, {
          email: form.email,
          password: form.password,
        });

        localStorage.setItem("token", res.data.token);
        setToken(res.data.token);
        await loadProfile(res.data.token);
      } else {
        await axios.post(`${API}/auth/register`, form);
        setLoginMode(true);
        setError("Registration successful. Please login.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  // CLOSE VARIANT POPUP
  const closeVariantPopup = () => {
    if (addingToCart) return;

    setSelectedProduct(null);
    setSelectedSize("");
    setSelectedColor("");
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setProducts([]);
    setCategories([]);
    setOrders([]);
    setPage("Dashboard");
    setSelectedProduct(null);
    setSelectedSize("");
    setSelectedColor("");
  };

  // ADD SELECTED PRODUCT AND VARIANT TO CART
  const submitAddToCart = async (product, variantId = 0) => {
    if (!token) {
      alert("Please login first.");
      return;
    }

    setAddingToCart(true);

    try {
      await axios.post(
        `${API}/cart/add`,
        {
          product_id: product.id,
          quantity: 1,
          variant_id: variantId,
        },
        authHeaders,
      );

      alert("Product added to cart successfully!");

      setSelectedProduct(null);
      setSelectedSize("");
      setSelectedColor("");
    } catch (err) {
      alert(err.response?.data?.message || "Unable to add product to cart.");
    } finally {
      setAddingToCart(false);
    }
  };

  // OPEN SIZE AND COLOR POPUP
  const addToCart = (product) => {
    const hasVariants =
      Array.isArray(product.variants) && product.variants.length > 0;

    if (hasVariants) {
      const variants = product.variants.filter((v) => Number(v.stock) > 0);

      if (variants.length === 0) {
        alert("All sizes and colors are out of stock.");
        return;
      }

      const sizes = [
        ...new Set(
          variants.map((v) => String(v.size || "").trim()).filter(Boolean),
        ),
      ];

      const initialSize = sizes.length === 1 ? sizes[0] : "";

      const matchingVariants = variants.filter(
        (v) => !initialSize || String(v.size || "").trim() === initialSize,
      );

      const colors = [
        ...new Set(
          matchingVariants
            .map((v) => String(v.color || "").trim())
            .filter(Boolean),
        ),
      ];

      setSelectedProduct(product);
      setSelectedSize(initialSize);
      setSelectedColor(colors.length === 1 ? colors[0] : "");
      return;
    }

    if (Number(product.stock) <= 0) {
      alert("This product is out of stock.");
      return;
    }

    submitAddToCart(product, 0);
  };

  // AVAILABLE VARIANTS
  const availableVariants = useMemo(() => {
    if (!selectedProduct) return [];

    return (selectedProduct.variants || []).filter((v) => Number(v.stock) > 0);
  }, [selectedProduct]);

  // AVAILABLE SIZES BASED ON COLOR
  const availableSizes = useMemo(() => {
    return [
      ...new Set(
        availableVariants
          .filter(
            (v) =>
              !selectedColor || String(v.color || "").trim() === selectedColor,
          )
          .map((v) => String(v.size || "").trim())
          .filter(Boolean),
      ),
    ];
  }, [availableVariants, selectedColor]);

  // AVAILABLE COLORS BASED ON SIZE
  const availableColors = useMemo(() => {
    return [
      ...new Set(
        availableVariants
          .filter(
            (v) =>
              !selectedSize || String(v.size || "").trim() === selectedSize,
          )
          .map((v) => String(v.color || "").trim())
          .filter(Boolean),
      ),
    ];
  }, [availableVariants, selectedSize]);

  // SELECTED VARIANT
  const selectedVariant = availableVariants.find(
    (v) =>
      String(v.size || "").trim() === selectedSize &&
      String(v.color || "").trim() === selectedColor,
  );

  // SEARCH PRODUCTS
  const filteredProducts = products.filter((p) =>
    `${p.name} ${p.category_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  // INVENTORY CALCULATIONS
  const totalStock = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);

  const lowStockProducts = products.filter(
    (p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= LOW_STOCK_LIMIT,
  );

  const outOfStockProducts = products.filter((p) => Number(p.stock || 0) === 0);

  // UPDATE STOCK
  const updateStock = async (product) => {
    const newStock = Number(stockDrafts[product.id]);

    if (
      stockDrafts[product.id] === undefined ||
      stockDrafts[product.id] === "" ||
      !Number.isInteger(newStock) ||
      newStock < 0
    ) {
      alert("Please enter a valid stock quantity.");
      return;
    }

    setUpdatingId(product.id);

    try {
      await axios.put(
        `${API}/products/${product.id}`,
        {
          category_id: product.category_id || null,
          name: product.name,
          description: product.description || "",
          price: Number(product.price),
          image: product.image || "",
          stock: newStock,
        },
        authHeaders,
      );

      alert("Stock updated successfully!");

      setStockDrafts((prev) => {
        const updated = { ...prev };
        delete updated[product.id];
        return updated;
      });

      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Stock update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  // NAVIGATION
  const menu = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Products", icon: ShoppingBag },
    { name: "Categories", icon: Tags },
    ...(user?.role === "admin"
      ? [
          { name: "Inventory", icon: Package },
          { name: "Admin Panel", icon: ShieldCheck },
          { name: "Orders", icon: ClipboardList },
        ]
      : [
          { name: "Cart", icon: ShoppingCart },
          { name: "My Orders", icon: ClipboardList },
        ]),
  ];

  const changePage = (name) => {
    setPage(name);
    setSearch("");
    setError("");
    setMobileMenu(false);
  };

  // LOGIN PAGE
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-visual">
          <div className="auth-brand">
            <span className="brand-symbol">S</span>
            <div>
              <strong>SOLE HOUSE</strong>
              <small>THE FOOTWEAR COLLECTION</small>
            </div>
          </div>

          <div className="auth-visual-content">
            <span className="eyebrow">WALK YOUR STYLE</span>
            <h1>
              Every step
              <br />
              <em>makes a statement.</em>
            </h1>
            <p>
              Discover footwear that brings together timeless design, everyday
              comfort and exceptional quality.
            </p>
            <div className="auth-line" />
            <span className="auth-caption">EST. FOR EVERY JOURNEY</span>
          </div>
        </div>

        <div className="auth-form-side">
          <form className="auth-box" onSubmit={handleAuth}>
            <div className="auth-mobile-brand">
              <span className="brand-symbol">S</span>
              <strong>SOLE HOUSE</strong>
            </div>

            <span className="eyebrow">WELCOME TO SOLE HOUSE</span>
            <h2>{loginMode ? "Welcome back." : "Create your account."}</h2>

            <p className="auth-description">
              {loginMode
                ? "Sign in to continue your shopping experience."
                : "Join us and discover your perfect pair."}
            </p>

            {!loginMode && (
              <>
                <label>Full name</label>
                <input
                  placeholder="Enter your full name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />

                <label>Phone number</label>
                <input
                  placeholder="Enter phone number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </>
            )}

            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            {error && <p className="error">{error}</p>}

            <button className="auth-submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : loginMode
                  ? "Sign In"
                  : "Create Account"}
              <ArrowRight size={18} />
            </button>

            <p className="auth-switch">
              {loginMode
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => {
                  setLoginMode(!loginMode);
                  setError("");
                }}
              >
                {loginMode ? "Create account" : "Sign in"}
              </button>
            </p>

            <div className="auth-footer">PREMIUM FOOTWEAR · TIMELESS STYLE</div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      {mobileMenu && (
        <div className="mobile-overlay" onClick={() => setMobileMenu(false)} />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-symbol">S</span>
          <div>
            <strong>SOLE HOUSE</strong>
            <small>FOOTWEAR STUDIO</small>
          </div>
        </div>

        <div className="sidebar-section-label">MENU</div>

        <nav className="sidebar-nav">
          {menu.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${page === item.name ? "active" : ""}`}
                onClick={() => changePage(item.name)}
                title={item.name}
              >
                <Icon size={19} />
                <span>{item.name}</span>
                {page === item.name && <span className="nav-active-dot" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <Sparkles size={19} />
            <strong>Style that lasts.</strong>
            <span>Quality in every step.</span>
          </div>

          <div className="profile-mini">
            <div className="avatar">{(user.name || "U")[0].toUpperCase()}</div>
            <div className="profile-details">
              <strong>{user.name || "User"}</strong>
              <small>{user.role || "Customer"}</small>
            </div>
          </div>

          <button className="logout-btn" onClick={logout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* MAIN AREA */}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileMenu(!mobileMenu)}
            >
              <Menu size={21} />
            </button>

            <div>
              <span className="topbar-overline">SOLE HOUSE / COLLECTION</span>
              <h2>{page}</h2>
            </div>
          </div>

          <div className="topbar-right">
            {page !== "Admin Panel" && (
              <div className="topbar-search">
                <Search size={17} />
                <input
                  placeholder="Search collection..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (page !== "Products") setPage("Products");
                  }}
                />
              </div>
            )}

            {user.role !== "admin" && (
              <button
                className="topbar-cart"
                onClick={() => changePage("Cart")}
                title="Shopping cart"
              >
                <ShoppingCart size={19} />
              </button>
            )}

            <div className="top-user">
              <div className="avatar">
                {(user.name || "U")[0].toUpperCase()}
              </div>
              <div className="top-user-details">
                <strong>{user.name || "User"}</strong>
                <small>
                  {user.role === "admin" ? "Administrator" : "Customer"}
                </small>
              </div>
            </div>
          </div>
        </header>

        <section className="content">
          {error && <p className="error">{error}</p>}

          {/* DASHBOARD */}
          {page === "Dashboard" && (
            <>
              <div className="hero-banner">
                <div className="hero-content">
                  <span className="eyebrow">
                    {user.role === "admin"
                      ? "YOUR STORE AT A GLANCE"
                      : "THE NEW COLLECTION"}
                  </span>

                  <h1>
                    {user.role === "admin" ? (
                      <>
                        Welcome back,
                        <br />
                        <em>{user.name || "Admin"}.</em>
                      </>
                    ) : (
                      <>
                        Find your
                        <br />
                        <em>perfect stride.</em>
                      </>
                    )}
                  </h1>

                  <p>
                    {user.role === "admin"
                      ? "Manage your store, track inventory and keep every order moving."
                      : "Thoughtfully selected footwear for every occasion and every journey."}
                  </p>

                  <button
                    className="hero-button"
                    onClick={() =>
                      changePage(
                        user.role === "admin" ? "Admin Panel" : "Products",
                      )
                    }
                  >
                    {user.role === "admin"
                      ? "MANAGE PRODUCTS"
                      : "EXPLORE COLLECTION"}
                    <ArrowRight size={17} />
                  </button>
                </div>

                <div className="hero-decoration">
                  <span className="hero-circle circle-one" />
                  <span className="hero-circle circle-two" />
                  <div className="hero-letter">S</div>
                  <span className="hero-decoration-text">
                    WALK WITH CONFIDENCE
                  </span>
                </div>
              </div>

              {user.role === "admin" && (
                <>
                  <div className="dashboard-intro">
                    <div>
                      <span className="eyebrow">STORE PERFORMANCE</span>
                      <h2>Overview</h2>
                    </div>

                    <button
                      className="outline-btn"
                      onClick={loadData}
                      disabled={loading}
                    >
                      <RefreshCw size={16} /> Refresh
                    </button>
                  </div>

                  <div className="stats-grid">
                    <StatCard
                      icon={ShoppingBag}
                      label="Total Products"
                      value={products.length}
                      note="Products in store"
                    />
                    <StatCard
                      icon={Tags}
                      label="Categories"
                      value={categories.length}
                      note="Available collections"
                    />
                    <StatCard
                      icon={Package}
                      label="Total Stock"
                      value={totalStock}
                      note="Units available"
                    />
                    <StatCard
                      icon={ClipboardList}
                      label="Low Stock"
                      value={lowStockProducts.length}
                      note="Needs attention"
                    />
                  </div>

                  <div className="admin-shortcuts">
                    <button onClick={() => changePage("Admin Panel")}>
                      <ShoppingBag size={20} />
                      <span>
                        <strong>Manage Products</strong>
                        <small>Add, edit and remove products</small>
                      </span>
                      <ArrowRight size={17} />
                    </button>

                    <button onClick={() => changePage("Inventory")}>
                      <Package size={20} />
                      <span>
                        <strong>Inventory</strong>
                        <small>Monitor product stock</small>
                      </span>
                      <ArrowRight size={17} />
                    </button>

                    <button onClick={() => changePage("Orders")}>
                      <ClipboardList size={20} />
                      <span>
                        <strong>Orders</strong>
                        <small>Manage customer orders</small>
                      </span>
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </>
              )}

              {user.role !== "admin" && (
                <>
                  <div className="collection-heading">
                    <div>
                      <span className="eyebrow">CURATED FOR YOU</span>
                      <h2>Shop by collection</h2>
                    </div>

                    <button onClick={() => changePage("Categories")}>
                      VIEW ALL <ArrowRight size={16} />
                    </button>
                  </div>

                  <div className="category-grid">
                    {categories.slice(0, 4).map((c, index) => (
                      <button
                        className={`category-card category-tone-${index % 4}`}
                        key={c.id}
                        onClick={() => {
                          setSearch(c.name);
                          setPage("Products");
                        }}
                      >
                        <span className="category-number">0{index + 1}</span>
                        <span className="category-icon">✦</span>
                        <strong>{c.name}</strong>
                        <small>EXPLORE COLLECTION</small>
                        <ArrowRight size={17} />
                      </button>
                    ))}

                    {categories.length === 0 && (
                      <p className="empty">No categories available.</p>
                    )}
                  </div>
                </>
              )}

              <div className="collection-heading product-heading">
                <div>
                  <span className="eyebrow">
                    {user.role === "admin"
                      ? "LATEST ADDITIONS"
                      : "HANDPICKED FOR YOU"}
                  </span>
                  <h2>Featured products</h2>
                </div>

                <button onClick={() => changePage("Products")}>
                  VIEW COLLECTION <ArrowRight size={16} />
                </button>
              </div>

              <ProductGrid
                products={products.slice(0, 4)}
                onAddToCart={user.role !== "admin" ? addToCart : null}
              />
            </>
          )}

          {/* PRODUCTS */}
          {page === "Products" && (
            <>
              <div className="page-intro">
                <span className="eyebrow">DISCOVER YOUR STYLE</span>
                <h1>Our Collection</h1>
                <p>Explore footwear selected for comfort, quality and style.</p>
              </div>

              <div className="collection-toolbar">
                <div>
                  <strong>{filteredProducts.length} Products</strong>
                  <span> / All collections</span>
                </div>

                <div className="search-box">
                  <Search size={17} />
                  <input
                    placeholder="Search by name or category..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <ProductGrid
                products={filteredProducts}
                onAddToCart={user.role !== "admin" ? addToCart : null}
              />
            </>
          )}

          {/* CATEGORIES */}
          {page === "Categories" && (
            <>
              {user.role === "admin" ? (
                <AdminCategories />
              ) : (
                <>
                  <div className="page-intro">
                    <span className="eyebrow">EXPLORE OUR RANGE</span>
                    <h1>Collections</h1>
                    <p>Find the right footwear for your style.</p>
                  </div>

                  <div className="category-grid">
                    {categories.map((c, index) => (
                      <button
                        className={`category-card category-tone-${index % 4}`}
                        key={c.id}
                        onClick={() => {
                          setSearch(c.name);
                          setPage("Products");
                        }}
                      >
                        <span className="category-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="category-icon">✦</span>
                        <strong>{c.name}</strong>
                        <small>{c.description || "FOOTWEAR COLLECTION"}</small>
                        <ArrowRight size={17} />
                      </button>
                    ))}

                    {categories.length === 0 && (
                      <p className="empty">No categories found.</p>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* INVENTORY */}
          {page === "Inventory" && user.role === "admin" && (
            <>
              <div className="page-intro">
                <span className="eyebrow">STORE MANAGEMENT</span>
                <h1>Inventory</h1>
                <p>Monitor stock levels and manage product availability.</p>
              </div>

              <div className="inventory-toolbar">
                <div>
                  <strong>Stock overview</strong>
                  <small>Last updated from your product database</small>
                </div>

                <button
                  className="outline-btn"
                  onClick={loadData}
                  disabled={loading}
                >
                  <RefreshCw size={16} /> Refresh
                </button>
              </div>

              <div className="stats-grid inventory-stats">
                <StatCard
                  icon={ShoppingBag}
                  label="Total Products"
                  value={products.length}
                  note="Listed products"
                />
                <StatCard
                  icon={Package}
                  label="Total Stock"
                  value={totalStock}
                  note="Available units"
                />
                <StatCard
                  icon={AlertTriangle}
                  label="Low Stock"
                  value={lowStockProducts.length}
                  note="1 to 10 units"
                />
                <StatCard
                  icon={XCircle}
                  label="Out of Stock"
                  value={outOfStockProducts.length}
                  note="Unavailable products"
                />
              </div>

              {lowStockProducts.length > 0 && (
                <div className="inventory-alert">
                  <AlertTriangle size={20} />
                  <div>
                    <strong>Low Stock Alert</strong>
                    <p>
                      {lowStockProducts.length} product(s) have 10 or fewer
                      units remaining.
                    </p>
                  </div>
                </div>
              )}

              {outOfStockProducts.length > 0 && (
                <div className="inventory-alert out-alert">
                  <XCircle size={20} />
                  <div>
                    <strong>Out of Stock Alert</strong>
                    <p>
                      {outOfStockProducts.length} product(s) are unavailable.
                    </p>
                  </div>
                </div>
              )}

              <div className="table-wrap">
                <div className="table-heading">
                  <div>
                    <span className="eyebrow">STOCK CONTROL</span>
                    <h3>Product stock details</h3>
                  </div>
                </div>

                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Current Stock</th>
                      <th>Status</th>
                      <th>Update Stock</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.map((p) => {
                      const stock = Number(p.stock || 0);

                      return (
                        <tr key={p.id}>
                          <td className="table-product-name">{p.name}</td>
                          <td>{p.category_name || "Uncategorized"}</td>
                          <td>
                            ₹{Number(p.price || 0).toLocaleString("en-IN")}
                          </td>
                          <td>{stock}</td>
                          <td>
                            <span
                              className={`stock-status ${
                                stock === 0
                                  ? "out-stock"
                                  : stock <= LOW_STOCK_LIMIT
                                    ? "low-stock"
                                    : "in-stock"
                              }`}
                            >
                              {stock === 0
                                ? "Out of Stock"
                                : stock <= LOW_STOCK_LIMIT
                                  ? "Low Stock"
                                  : "In Stock"}
                            </span>
                          </td>
                          <td>
                            <div className="stock-update">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                placeholder={String(stock)}
                                value={stockDrafts[p.id] ?? ""}
                                onChange={(e) =>
                                  setStockDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: e.target.value,
                                  }))
                                }
                              />

                              <button
                                onClick={() => updateStock(p)}
                                disabled={updatingId === p.id}
                              >
                                <Save size={15} />
                                {updatingId === p.id ? "Saving" : "Save"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {products.length === 0 && (
                  <p className="empty">No inventory available.</p>
                )}
              </div>

              <div className="inventory-legend">
                <span>
                  <CheckCircle size={15} /> In Stock: More than 10
                </span>
                <span>
                  <AlertTriangle size={15} /> Low Stock: 1–10
                </span>
                <span>
                  <XCircle size={15} /> Out of Stock: 0
                </span>
              </div>
            </>
          )}

          {/* CUSTOMER CART */}
          {page === "Cart" && user.role !== "admin" && (
            <div className="inner-page">
              <div className="page-intro">
                <span className="eyebrow">YOUR SELECTION</span>
                <h1>Shopping Cart</h1>
                <p>Your selected footwear, ready for the next step.</p>
              </div>

              <CustomerCart
                token={token}
                onOrderPlaced={() => {
                  setPage("My Orders");
                  loadData();
                }}
              />
            </div>
          )}

          {/* CUSTOMER ORDERS */}
          {page === "My Orders" && user.role !== "admin" && (
            <div className="inner-page">
              <div className="page-intro">
                <span className="eyebrow">YOUR PURCHASES</span>
                <h1>My Orders</h1>
                <p>Track and review your footwear orders.</p>
              </div>

              <MyOrders token={token} />
            </div>
          )}

          {/* ADMIN ORDERS */}
          {page === "Orders" && user.role === "admin" && (
            <>
              <div className="page-intro">
                <span className="eyebrow">STORE MANAGEMENT</span>
                <h1>Customer Orders</h1>
                <p>Review purchases and manage order status.</p>
              </div>

              <div className="stats-grid">
                <StatCard
                  icon={ClipboardList}
                  label="Total Orders"
                  value={orders.length}
                  note="All customer orders"
                />
                <StatCard
                  icon={Package}
                  label="Pending"
                  value={orders.filter((o) => o.status === "Pending").length}
                  note="Awaiting processing"
                />
                <StatCard
                  icon={CheckCircle}
                  label="Delivered"
                  value={orders.filter((o) => o.status === "Delivered").length}
                  note="Successfully delivered"
                />
              </div>

              <div className="table-wrap">
                <div className="table-heading">
                  <div>
                    <span className="eyebrow">ORDER ACTIVITY</span>
                    <h3>All customer orders</h3>
                  </div>

                  <button
                    className="outline-btn"
                    onClick={loadOrders}
                    disabled={orderLoading}
                  >
                    <RefreshCw size={15} /> Refresh
                  </button>
                </div>

                {orderLoading ? (
                  <p className="loading">Loading orders...</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Email</th>
                        <th>Amount</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Update</th>
                      </tr>
                    </thead>

                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td className="table-product-name">#{order.id}</td>
                          <td>{order.customer_name}</td>
                          <td>{order.email}</td>
                          <td>
                            ₹
                            {Number(order.total_amount).toLocaleString("en-IN")}
                          </td>
                          <td>
                            {new Date(order.created_at).toLocaleDateString(
                              "en-IN",
                            )}
                          </td>
                          <td>
                            <span
                              className={`stock-status ${
                                order.status === "Delivered"
                                  ? "in-stock"
                                  : order.status === "Cancelled"
                                    ? "out-stock"
                                    : "low-stock"
                              }`}
                            >
                              {order.status}
                            </span>
                          </td>
                          <td>
                            <select
                              value={order.status}
                              onChange={(e) =>
                                updateOrderStatus(order.id, e.target.value)
                              }
                            >
                              <option value="Pending">Pending</option>
                              <option value="Processing">Processing</option>
                              <option value="Shipped">Shipped</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {!orderLoading && orders.length === 0 && (
                  <p className="empty">No orders found.</p>
                )}
              </div>
            </>
          )}

          {/* ADMIN PRODUCT PANEL */}
          {page === "Admin Panel" && user.role === "admin" && (
            <div className="inner-page">
              <div className="page-intro">
                <span className="eyebrow">STORE MANAGEMENT</span>
                <h1>Manage Products</h1>
                <p>Add, edit and manage your footwear collection.</p>
              </div>

              <AdminProducts onProductChanged={loadData} />
            </div>
          )}

          {loading && (
            <p className="loading">
              <RefreshCw size={17} /> Loading...
            </p>
          )}

          <footer className="app-footer">
            <span>SOLE HOUSE</span>
            <span>CRAFTED FOR EVERY STEP.</span>
          </footer>
        </section>
      </main>

      {/* SIZE AND COLOR MODAL */}
      {selectedProduct && (
        <div
          className="variant-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeVariantPopup();
            }
          }}
        >
          <div className="variant-modal">
            <button
              className="variant-close"
              onClick={closeVariantPopup}
              disabled={addingToCart}
            >
              <X size={21} />
            </button>

            <div className="variant-modal-image">
              {selectedProduct.image ? (
                <img src={selectedProduct.image} alt={selectedProduct.name} />
              ) : (
                <div className="variant-placeholder">SOLE HOUSE</div>
              )}
            </div>

            <div className="variant-modal-content">
              <span className="eyebrow">CUSTOMIZE YOUR PAIR</span>

              <h2>{selectedProduct.name}</h2>

              <strong className="variant-price">
                ₹{Number(selectedProduct.price || 0).toLocaleString("en-IN")}
              </strong>

              {/* SIZE */}
              {availableSizes.length > 0 && (
                <div className="variant-option">
                  <div className="variant-option-heading">
                    <strong>Select Size</strong>
                    <span>
                      {selectedSize
                        ? `Selected: ${selectedSize}`
                        : "Choose your size"}
                    </span>
                  </div>

                  <div className="variant-size-list">
                    {availableSizes.map((size) => (
                      <button
                        type="button"
                        key={size}
                        className={selectedSize === size ? "selected" : ""}
                        onClick={() => {
                          setSelectedSize(size);

                          const matchingColors = availableVariants
                            .filter((v) => String(v.size || "").trim() === size)
                            .map((v) => String(v.color || "").trim())
                            .filter(Boolean);

                          const uniqueColors = [...new Set(matchingColors)];

                          setSelectedColor(
                            uniqueColors.length === 1 ? uniqueColors[0] : "",
                          );
                        }}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* COLOR */}
              {availableColors.length > 0 && (
                <div className="variant-option">
                  <div className="variant-option-heading">
                    <strong>Select Color</strong>
                    <span>{selectedColor || "Choose your color"}</span>
                  </div>

                  <div className="variant-color-list">
                    {availableColors.map((color) => (
                      <button
                        type="button"
                        key={color}
                        className={selectedColor === color ? "selected" : ""}
                        onClick={() => {
                          setSelectedColor(color);

                          const matchingSizes = availableVariants
                            .filter(
                              (v) => String(v.color || "").trim() === color,
                            )
                            .map((v) => String(v.size || "").trim())
                            .filter(Boolean);

                          const uniqueSizes = [...new Set(matchingSizes)];

                          if (
                            selectedSize &&
                            !uniqueSizes.includes(selectedSize)
                          ) {
                            setSelectedSize(
                              uniqueSizes.length === 1 ? uniqueSizes[0] : "",
                            );
                          }
                        }}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* STOCK */}
              {selectedVariant && (
                <p className="variant-stock">
                  <CheckCircle size={16} />
                  {selectedVariant.stock} pairs available
                </p>
              )}

              {!selectedVariant && (
                <p className="variant-hint">
                  Please select an available size and color combination.
                </p>
              )}

              <button
                className="variant-add-button"
                disabled={!selectedVariant || addingToCart}
                onClick={() =>
                  submitAddToCart(selectedProduct, selectedVariant.id)
                }
              >
                {addingToCart ? "ADDING..." : "ADD TO CART"}
                <ShoppingCart size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// STATISTICS CARD
function StatCard({ icon: Icon, label, value, note }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">
          <Icon size={20} />
        </div>
      </div>

      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

// PRODUCT GRID
function ProductGrid({ products, onAddToCart }) {
  if (!products.length) {
    return (
      <div className="empty-products">
        <ShoppingBag size={30} />
        <h3>No products found</h3>
        <p>Try another search or add products to your collection.</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((p, index) => {
        const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;

        const availableVariantStock = hasVariants
          ? p.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
          : Number(p.stock || 0);

        return (
          <article className="product-card" key={p.id}>
            <div className="product-image-wrap">
              {p.image ? (
                <img
                  src={p.image}
                  alt={p.name}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    e.currentTarget.parentElement.classList.add("image-failed");
                  }}
                />
              ) : (
                <div className="product-placeholder">S</div>
              )}

              <span className="product-index">
                {String(index + 1).padStart(2, "0")}
              </span>

              {availableVariantStock <= 0 && (
                <span className="product-sold-out">SOLD OUT</span>
              )}
            </div>

            <div className="product-info">
              <small className="product-category">
                {p.category_name || "FOOTWEAR"}
              </small>

              <h3>{p.name}</h3>

              <p>
                {p.description || "Designed for everyday comfort and style."}
              </p>

              {hasVariants && (
                <small className="variant-available-label">
                  Sizes and colors available
                </small>
              )}

              <div className="product-footer">
                <strong>₹{Number(p.price || 0).toLocaleString("en-IN")}</strong>

                <span>
                  {availableVariantStock > 0 ? "Available" : "Unavailable"}
                </span>
              </div>

              {onAddToCart && (
                <button
                  className="product-add-btn"
                  disabled={availableVariantStock <= 0}
                  onClick={() => onAddToCart(p)}
                >
                  <span>
                    {availableVariantStock <= 0
                      ? "Out of Stock"
                      : hasVariants
                        ? "Choose Size & Color"
                        : "Add to Bag"}
                  </span>

                  <ShoppingCart size={17} />
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default App;
