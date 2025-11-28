const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Low, JSONFile } = require('lowdb');
const { nanoid } = require('nanoid');
const path = require('path');
const productsList = require('./product.js');

const app = express();
const PORT = process.env.PORT || 4000;

// Serve product images (from frontend/images)
app.use('/images', express.static(path.join(__dirname, '../frontend/images')));

// Database setup with LowDB
const file = path.join(__dirname, 'db.json');
const adapter = new JSONFile(file);
const db = new Low(adapter);

async function initDb() {
  await db.read();
  // initialize if empty
  db.data = db.data || { products: productsList, users: [], orders: [] };
  // If products array is empty, seed from productsList
  if (!db.data.products || db.data.products.length === 0) db.data.products = productsList;
  await db.write();
}

// Initialize DB before starting server
initDb().catch((err) => {
  console.error('Failed to initialize DB', err);
  process.exit(1);
});

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(bodyParser.json());
app.use(
  session({
    secret: 'dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 }, // 1 day
  })
);

// ---------------------- AUTH ROUTES ----------------------

// Register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ message: 'Missing fields' });
  await db.read();

  if (db.data.users.find((u) => u.email === email)) {
    return res.status(400).json({ message: 'Email already registered' });
  }

  const hash = await bcrypt.hash(password, 10);
  const user = { id: 'u-' + nanoid(8), name, email, passwordHash: hash };

  db.data.users.push(user);
  await db.write();

  req.session.userId = user.id;
  res.json({ id: user.id, name, email });
});

// Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Missing email or password' });

  await db.read();
  const user = db.data.users.find((u) => u.email === email);
  if (!user) return res.status(400).json({ message: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(400).json({ message: 'Invalid credentials' });

  req.session.userId = user.id;
  res.json({ id: user.id, name: user.name, email: user.email });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// Current user
app.get('/api/auth/me', async (req, res) => {
  await db.read();
  const user = db.data.users.find((u) => u.id === req.session.userId);
  if (!user) return res.json(null);
  res.json({ id: user.id, name: user.name, email: user.email });
});

// ---------------------- PRODUCT ROUTES ----------------------

// Get all products (supports optional search and category filtering)
app.get('/api/products', async (req, res) => {
  await db.read();
  let products = db.data.products || [];

  const { search, category, minPrice, maxPrice } = req.query;

  if (search) {
    const q = String(search).toLowerCase();
    products = products.filter(
      (p) => (p.title && p.title.toLowerCase().includes(q)) || (p.description && p.description.toLowerCase().includes(q))
    );
  }

  if (category) {
    const c = String(category).toLowerCase();
    products = products.filter((p) => p.category && String(p.category).toLowerCase() === c);
  }

  if (minPrice) {
    const min = parseFloat(minPrice) || 0;
    products = products.filter((p) => parseFloat(p.price) >= min);
  }

  if (maxPrice) {
    const max = parseFloat(maxPrice);
    if (!Number.isNaN(max)) products = products.filter((p) => parseFloat(p.price) <= max);
  }

  res.json(products);
});

// Get single product
app.get('/api/products/:id', async (req, res) => {
  await db.read();
  const product = (db.data.products || []).find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json(product);
});

// ---------------------- ORDER PROCESSING ----------------------

// Create new order
app.post('/api/orders', async (req, res) => {
  const { items } = req.body || {};
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Cart is empty' });
  }

  await db.read();

  // Validate stock availability
  for (const it of items) {
    const prod = (db.data.products || []).find((p) => p.id === it.id);
    if (!prod) return res.status(400).json({ message: `Product not found: ${it.id}` });
    const qty = Number(it.qty) || 0;
    if (qty <= 0) return res.status(400).json({ message: 'Invalid quantity' });
    if (typeof prod.stock === 'number' && prod.stock < qty) {
      return res.status(400).json({ message: `Not enough stock for product ${prod.title}` });
    }
  }

  // Decrement stock
  for (const it of items) {
    const prod = (db.data.products || []).find((p) => p.id === it.id);
    if (typeof prod.stock === 'number') {
      prod.stock = Math.max(0, prod.stock - (Number(it.qty) || 0));
    }
  }

  const total = items.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);

  const order = {
    id: 'o-' + nanoid(8),
    userId: req.session.userId || null,
    items: items.map((i) => ({ id: i.id, title: i.title, price: i.price, qty: i.qty })),
    total,
    status: 'Processing',
    createdAt: new Date().toISOString(),
  };

  db.data.orders.push(order);
  await db.write();

  res.json({ ok: true, message: '✅ Order placed successfully', order });
});

// Get all orders
app.get('/api/orders', async (req, res) => {
  await db.read();
  res.json(db.data.orders || []);
});

// Get user-specific orders
app.get('/api/my-orders', async (req, res) => {
  await db.read();
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ message: 'Not logged in' });
  const userOrders = (db.data.orders || []).filter((o) => o.userId === userId);
  res.json(userOrders);
});

// Graceful server start with EADDRINUSE handling
const server = app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please stop the process using it or set a different PORT.`);
    process.exit(1);
  } else {
    console.error('Server error', err);
    process.exit(1);
  }
});

// export for tests if needed
module.exports = app;
