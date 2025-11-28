// Run `npm run seed` to populate db.json with sample products
const { Low, JSONFile } = require('lowdb');
const { nanoid } = require('nanoid');
const fs = require('fs');

(async function seed() {
  const adapter = new JSONFile('db.json');
  const db = new Low(adapter);
  await db.read();
  db.data = db.data || {};
  db.data.products = db.data.products || [];

  if (db.data.products.length === 0) {
    db.data.products.push(
      { id: 'p-' + nanoid(6), title: 'Blue T-Shirt', price: 19.99, description: 'Soft cotton T-shirt', image: 'https://via.placeholder.com/150' },
      { id: 'p-' + nanoid(6), title: 'Sneakers', price: 49.99, description: 'Comfortable running shoes', image: 'https://via.placeholder.com/150' },
      { id: 'p-' + nanoid(6), title: 'Backpack', price: 34.99, description: 'Durable everyday backpack', image: 'https://via.placeholder.com/150' }
    );
    db.data.users = [];
    db.data.orders = [];
    await db.write();
    console.log('✅ Database seeded!');
  } else {
    console.log('ℹ️ Products already exist');
  }
})();
