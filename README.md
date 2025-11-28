<<<<<<< HEAD
# E-commerce Project

A simple e-commerce application with Express.js backend and static HTML/CSS/JS frontend.

## Features

- Product listing with search and category filters
- Product details view with related products
- Shopping cart with local storage
- User authentication (register/login)
- Order processing with stock management

## Setup

### Backend

```bash
cd backend
npm install
npm start
```

Backend runs on http://localhost:4000

### Frontend

```bash
cd frontend
npm install
npm start
```

Frontend runs on http://localhost:3000

## API Endpoints

- `GET /api/products` - List all products (supports search, category, minPrice, maxPrice)
- `GET /api/products/:id` - Get single product
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `POST /api/orders` - Create order
- `GET /api/orders` - List all orders (admin)
- `GET /api/my-orders` - List user's orders

## Tech Stack

- Backend: Node.js, Express, lowdb (JSON file database)
- Frontend: HTML, CSS, JavaScript
- Authentication: express-session
- Static file serving: serve
=======
# my-ecommerce-project
>>>>>>> 1e95f7b0043e41b9e4acc8e4455a4d5feec22732
