console.debug('[app] script loaded');
  console.debug('[app] loadProducts start');
  console.debug('[app] loadProducts fetched', products.length, 'products');
  console.debug('[app] checkAuth start');
    console.debug('[app] checkAuth success', user);
  console.debug('[app] renderUserArea', user);
// Debug: if URL contains ?debug=auth show the auth pane immediately to help troubleshooting
try {
  const dbg = new URLSearchParams(location.search).get('debug');
  if (dbg === 'auth') {
    console.debug('[app] debug=auth detected — showing auth pane for troubleshooting');
    const productsEl = document.getElementById('products');
    const authEl = document.getElementById('auth');
    if (productsEl) productsEl.classList.add('hidden');
    if (authEl) authEl.classList.remove('hidden');
  }
} catch (e) {
  console.warn('[app] debug check failed', e);
}
const API = 'http://localhost:4000';

async function fetchJSON(path, opts) {
  const res = await fetch(API + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  return res;
}

async function loadProducts() {
  // read search/filter controls if present
  const searchEl = document.getElementById('search-input');
  const categoryEl = document.getElementById('category-select');
  const params = new URLSearchParams();
  if (searchEl && searchEl.value) params.set('search', searchEl.value);
  if (categoryEl && categoryEl.value) params.set('category', categoryEl.value);

  const res = await fetchJSON('/api/products' + (params.toString() ? ('?' + params.toString()) : ''));
  const products = await res.json();
  const list = document.getElementById('products');
  list.innerHTML = '';
  products.forEach(p => {
    const div = document.createElement('div');
    div.className = 'product';
    const imgSrc = p.image && (p.image.startsWith('http://') || p.image.startsWith('https://')) ? p.image : 'http://localhost:4000' + p.image;
    div.innerHTML = `
      <a href="product.html?id=${p.id}" class="product-link"><img src="${imgSrc}" alt="${p.title}"></a>
      <h3><a href="product.html?id=${p.id}" class="product-title-link">${p.title}</a></h3>
      <p>$${p.price}</p>
      <p><a href="product.html?id=${p.id}">View</a></p>
      <button>Add to cart</button>
    `;
    div.querySelector('button').onclick = () => addToCart(p);
    list.appendChild(div);
  });
}

function getCart() {
  return JSON.parse(localStorage.getItem('cart') || '[]');
}

function setCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

function addToCart(p) {
  const cart = getCart();
  const existing = cart.find(i => i.id === p.id);
  if (existing) existing.qty++;
  else cart.push({ id: p.id, title: p.title, price: p.price, qty: 1 });
  setCart(cart);
  alert('Added to cart');
}

function updateCartCount() {
  const count = getCart().reduce((sum, i) => sum + i.qty, 0);
  document.getElementById('cart-count').innerText = count;
}

function showCart() {
  document.getElementById('products').classList.add('hidden');
  document.getElementById('auth').classList.add('hidden');
  const cartSection = document.getElementById('cart');
  cartSection.classList.remove('hidden');

  const cart = getCart();
  const itemsEl = document.getElementById('cart-items');
  itemsEl.innerHTML = '';
  let total = 0;
  cart.forEach(i => {
    const div = document.createElement('div');
    div.innerText = `${i.title} x ${i.qty} — $${(i.price * i.qty).toFixed(2)}`;
    itemsEl.appendChild(div);
    total += i.price * i.qty;
  });
  document.getElementById('cart-total').innerText = `Total: $${total.toFixed(2)}`;
}

async function checkout() {
  const cart = getCart();
  if (!cart.length) return alert('Cart empty');
  const res = await fetchJSON('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ items: cart }),
  });
  if (res.ok) {
    const data = await res.json();
    localStorage.removeItem('cart');
    updateCartCount();
    alert('Order placed! ID: ' + data.orderId);
    document.getElementById('cart').classList.add('hidden');
    document.getElementById('products').classList.remove('hidden');
  }
}

document.getElementById('link-cart').onclick = e => {
  e.preventDefault();
  showCart();
};
document.getElementById('link-home').onclick = e => {
  e.preventDefault();
  document.getElementById('cart').classList.add('hidden');
  document.getElementById('auth').classList.add('hidden');
  document.getElementById('products').classList.remove('hidden');
};
// login link will be rendered into #user-area by checkAuth()

function renderUserArea(user) {
  const area = document.getElementById('user-area');
  if (!user) {
    area.innerHTML = `<a href="#" id="link-login">Login</a>`;
    document.getElementById('link-login').onclick = e => {
      e.preventDefault();
      document.getElementById('products').classList.add('hidden');
      document.getElementById('cart').classList.add('hidden');
      document.getElementById('auth').classList.remove('hidden');
    };
  } else {
    area.innerHTML = `Hello, <strong>${user.name}</strong> <a href="#" id="link-logout">Logout</a>`;
    document.getElementById('link-logout').onclick = async e => {
      e.preventDefault();
      await fetchJSON('/api/auth/logout', { method: 'POST' });
      renderUserArea(null);
      alert('Logged out');
    };
  }
}

// Auth handlers
document.getElementById('login-form').onsubmit = async function (e) {
  e.preventDefault();
  const form = e.target;
  const body = {
    email: form.email.value,
    password: form.password.value,
  };
  const res = await fetchJSON('/api/auth/login', { method: 'POST', body: JSON.stringify(body) });
  if (!res.ok) {
    const errData = await res.json();
    alert(errData.message || 'Login failed');
    return;
  }
  const user = await res.json();
  renderUserArea(user);
  document.getElementById('auth').classList.add('hidden');
  document.getElementById('products').classList.remove('hidden');
  alert('✅ Logged in successfully!');
  // Reset form
  form.reset();
};

document.getElementById('register-form').onsubmit = async function (e) {
  e.preventDefault();
  const form = e.target;
  const body = {
    name: form.name.value,
    email: form.email.value,
    password: form.password.value,
  };
  const res = await fetchJSON('/api/auth/register', { method: 'POST', body: JSON.stringify(body) });
  if (!res.ok) {
    const errData = await res.json();
    alert(errData.message || 'Registration failed');
    return;
  }
  const user = await res.json();
  renderUserArea(user);
  document.getElementById('auth').classList.add('hidden');
  document.getElementById('products').classList.remove('hidden');
  alert('✅ Registered and logged in successfully!');
  // Reset form
  form.reset();
};

async function checkAuth() {
  try {
    const res = await fetchJSON('/api/auth/me');
    if (!res.ok) return renderUserArea(null);
    const user = await res.json();
    renderUserArea(user);
  } catch (err) {
    console.error('Auth check failed', err);
    renderUserArea(null);
  }
}

// Defensive: delegate clicks for #link-login in case the element is rendered later
document.addEventListener('click', (e) => {
  const link = e.target.closest && e.target.closest('#link-login');
  if (link) {
    e.preventDefault();
    const productsEl = document.getElementById('products');
    const authEl = document.getElementById('auth');
    if (productsEl) productsEl.classList.add('hidden');
    if (authEl) authEl.classList.remove('hidden');
  }
});

document.getElementById('checkout').onclick = checkout;

loadProducts();
updateCartCount();
checkAuth();

// Wire search form
const searchForm = document.getElementById('search-form');
if (searchForm) {
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loadProducts();
  });
  // also re-run when category changes
  const categorySelect = document.getElementById('category-select');
  if (categorySelect) categorySelect.addEventListener('change', () => loadProducts());
}
