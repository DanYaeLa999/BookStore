# BookHaven — Online Bookstore

A full-stack online bookstore built with React, TypeScript, Node.js, Express, and MongoDB. BookHaven provides a modern bookstore experience with customer accounts, book discovery, shopping cart, checkout, order management, payment verification, and an administration dashboard.

The project supports local development and containerized deployment using Docker Compose with separate frontend, backend, and MongoDB services.

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Features](#features)
- [Frontend](#frontend)
- [Backend API](#backend-api)
- [Database Models](#database-models)
- [Authentication and Security](#authentication-and-security)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Local Development](#local-development)
- [Docker Deployment](#docker-deployment)
- [Docker Commands](#docker-commands)
- [Database Backup and Restore](#database-backup-and-restore)
- [Updating the Application](#updating-the-application)
- [Production Deployment](#production-deployment)
- [Health Checks and Troubleshooting](#health-checks-and-troubleshooting)
- [Project Status](#project-status)
- [Security Notes](#security-notes)
- [License](#license)

---

## Overview

**BookHaven** is a web-based bookstore application designed to provide customers with a convenient way to browse books, manage their accounts, place orders, and track purchases.

The application also includes an administration interface for managing books, customers, orders, inventory, coupons, and reports.

### Technology Stack

| Category | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Token (JWT), bcrypt |
| Styling | CSS, Tailwind CSS |
| File Uploads | Multer |
| Containerization | Docker, Docker Compose |
| Reverse Proxy | Nginx |
| Runtime | Node.js 22 |

---

## Architecture

BookHaven uses a separated three-service Docker architecture.

```text
                         USER
                           |
                           v
                    Browser / Client
                           |
                           v
                 FRONTEND CONTAINER
                     Nginx :80
                           |
              +------------+------------+
              |                         |
              v                         v
          /api/*                   /uploads/*
              |                         |
              +------------+------------+
                           |
                           v
                  BACKEND CONTAINER
                    Express :3000
                           |
                           v
                  MONGODB CONTAINER
                     MongoDB :27017
                      Replica Set
                         rs0
```

### Docker Services

| Service | Technology | Internal Port | Responsibility |
|---|---|---:|---|
| Frontend | Nginx | 80 | Serves the React production build and forwards requests |
| Backend | Node.js / Express | 3000 | Handles API requests, authentication, business logic, and uploads |
| MongoDB | MongoDB 7 | 27017 | Stores application data |

### Request Flow

1. Customers access the application through the frontend.
2. Nginx serves the React application.
3. API requests are forwarded to the backend service.
4. The backend processes requests and communicates with MongoDB.
5. Uploaded files are stored in persistent storage.
6. Responses are returned to the frontend.

### Network Configuration

Docker Compose provides internal service communication.

The frontend communicates with the backend using:

```text
http://backend:3000
```

The backend connects to MongoDB using:

```text
mongodb://mongo:27017/bookhaven?replicaSet=rs0
```

**Important:** Inside a Docker container, `localhost` refers to that container itself. Use Docker service names such as `backend` and `mongo` for internal communication.

### Persistent Docker Volumes

BookHaven uses named Docker volumes to preserve important data independently of container recreation.

| Volume | Container Path | Purpose |
|---|---|---|
| `bookhaven_mongo_data` | `/data/db` | MongoDB database files |
| `bookhaven_bookhaven_data` | `/app/data` | Application data directory |
| `bookhaven_bookhaven_uploads` | `/app/uploads` | Uploaded book covers and payment slips |

These volumes are configured as external volumes in `compose.split.yaml`.

Rebuilding or recreating containers does not require deleting these volumes.

---

## Project Structure

```text
bookhaven/
│
├── frontend/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   ├── assets/
│   ├── components/
│   ├── i18n/
│   ├── lib/
│   └── types/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── utils/
│
├── api/
│   └── index.ts
│
├── data/
│   └── bookhaven-db.json
│
├── uploads/
│   ├── covers/
│   └── slips/
│
├── server.ts
├── server.js
├── vite.config.ts
├── nginx.conf
│
├── Dockerfile.backend
├── Dockerfile.frontend
├── compose.split.yaml
│
├── package.json
├── package-lock.json
├── .dockerignore
├── .gitignore
├── .env.example
└── README.md
```

**Note:** `server.js`, `dist/`, local database files, and uploaded files may be generated or runtime data. They should not be treated as source files that must always be committed.

---

## Features

### Customer Features

- Customer registration and login
- OTP email verification
- User profile management
- Book catalog browsing
- Book search and category filtering
- New arrivals and best sellers
- Book details and customer reviews
- Shopping cart
- Wishlist management
- Checkout and delivery information
- Coupon validation
- Wallet payment slip submission
- Order history
- Order cancellation where eligible
- Return requests
- English and Myanmar language support

### Administration Features

- Admin authentication and protected access
- Dashboard analytics
- Book management
- Inventory management
- Order management
- Payment verification
- Customer management
- Coupon management
- Revenue and order reports
- Inventory adjustment history
- Administrative activity tracking
- Google Books catalog search and import
- Contact message management

---

## Frontend

The frontend is built with React, TypeScript, and Vite.

The main application entry point is:

```text
frontend/App.tsx
```

Navigation and application views are managed through the application state.

### Main Components

| Component | Purpose |
|---|---|
| `StorefrontPage` | Book catalog, search, categories, pagination, and wishlist |
| `CategoriesPage` | Browse books by category |
| `NewArrivalsPage` | Display newly added books |
| `BestSellersPage` | Display popular books |
| `BookDetailModal` | Book details and reviews |
| `CartDrawer` | Shopping cart management |
| `CheckoutPage` | Shipping, coupon, payment, and order submission |
| `MyOrdersPage` | Customer order history and return requests |
| `AdminDashboard` | Analytics, inventory, users, coupons, and reports |
| `AuthModal` | Registration, OTP verification, and login |
| `ContactPage` | Public contact form |
| `AboutPage` | About the bookstore |

### API Client

The frontend API client is located at:

```text
frontend/lib/api.ts
```

It handles:

- JWT bearer-token authentication
- JSON requests
- FormData requests
- Network and API errors
- API base URL configuration
- Relative API URLs during development

The shopping cart is persisted in browser `localStorage` under:

```text
bookhaven_cart
```

The authentication token is persisted under:

```text
bookhaven_token
```

### Development Proxy

During local development, Vite is configured to proxy these paths to the backend:

```text
/api
/uploads
/src/assets
```

The optional frontend API environment variable is:

```env
VITE_API_BASE_URL=
```

Leave it empty when using the Vite development proxy.

---

## Backend API

The backend is initialized in:

```text
server.ts
```

It initializes the Express application, connects to the configured persistence service, registers routes, serves uploaded files and assets, and handles application errors.

### Authentication API

Base path:

```text
/api/auth
```

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/register` | Register a customer |
| POST | `/verify-otp` | Verify registration OTP |
| POST | `/resend-otp` | Resend OTP |
| POST | `/login` | Sign in |
| GET | `/profile` | Get authenticated profile |
| PUT | `/profile` | Update profile |
| GET | `/wishlist` | Get wishlist books |
| POST | `/wishlist/:bookId` | Add or remove a wishlist book |

### Book API

Base path:

```text
/api/books
```

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Search, filter, and list books |
| GET | `/:id` | Get book details |
| POST | `/:id/reviews` | Add a customer review |
| DELETE | `/:id/reviews` | Delete a review |
| POST | `/` | Create a book (Admin) |
| PUT | `/:id` | Update a book (Admin) |
| DELETE | `/:id` | Delete a book (Admin) |

### Order API

Base path:

```text
/api/orders
```

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/validate-coupon` | Validate a coupon |
| POST | `/` | Create an order |
| GET | `/my` | Get customer orders |
| PUT | `/:id/cancel` | Cancel an eligible order |
| GET | `/` | List all orders (Admin) |
| PUT | `/:id/verify-payment` | Verify or reject wallet payment |
| PUT | `/:id/status` | Update order status |
| PUT | `/:id/return-request` | Submit a return request |
| PUT | `/:id/return-resolution` | Resolve a return request |

### Admin API

Base path:

```text
/api/admin
```

Provides administration functionality, including:

- Analytics
- Revenue and order reports
- Coupon management
- Customer management
- Inventory history
- Administrative activity
- Google Books catalog search and import

### Contact API

Base path:

```text
/api/contact
```

- `POST /` allows the public contact form to submit a message.
- Protected admin endpoints support listing, reading, and deleting contact messages.

---

## Database Models

MongoDB data is managed through Mongoose models.

| Model | Main Responsibilities |
|---|---|
| `User` | Authentication, roles, OTP verification, wishlist, and shipping address |
| `Book` | Catalog details, stock, category, cover, and reviews |
| `Order` | Items, totals, payment, status history, and returns |
| `Coupon` | Discount codes, expiry, and usage limits |
| `ContactMessage` | Contact submissions and read status |
| `InventoryAdjustment` | Stock changes and audit reasons |
| `AdminActivity` | Administrative actions and entity changes |

### Database Persistence

Production uses MongoDB as its database.

Development can use the local JSON persistence mode when explicitly enabled.

Production must use MongoDB and must not fall back to JSON persistence.

---

## Authentication and Security

BookHaven includes several security mechanisms:

- Passwords are hashed using bcrypt.
- Login generates a JWT.
- Protected API routes verify bearer tokens.
- Admin routes require administrator authorization.
- Registration, OTP, and contact endpoints use rate limiting.
- Book covers and payment slips are handled through Multer upload middleware.
- Production requires MongoDB.
- Environment variables are used for sensitive configuration.

Never commit credentials or secret keys to GitHub.

---

## Prerequisites

Before starting, install:

- Node.js 22 or later
- npm
- Git
- Docker Desktop (for Docker deployment)

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/DanYaeLa999/BookStore.git
```

Navigate into the project:

```bash
cd BookStore
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

If the example file exists:

```bash
cp .env.example .env
```

Otherwise, create `.env` manually.

Generate a strong JWT secret:

```bash
openssl rand -base64 64
```

Add the generated value to your `.env` file.

Example:

```env
NODE_ENV=development
PORT=3000

JWT_SECRET=your_generated_secret

MONGODB_URI=your_mongodb_connection_string

GOOGLE_BOOKS_API_KEY=
GEMINI_API_KEY=

APP_URL=http://localhost:8080

EMAIL_FROM=BookHaven
```

Configure email credentials only if email functionality is being used.

Depending on the configured email provider, the application accepts `MAIL_*` and `SMTP_*` environment variables.

**Important:**

- Do not commit `.env`.
- Do not publish database credentials.
- Do not expose private API keys.
- Keep production secrets in your hosting platform's environment-variable settings.

---

## Local Development

Install the root project dependencies:

```bash
npm install
```

Start the development application using the root development script:

```bash
npm run dev
```

Check the available scripts in `package.json` if your local setup uses separate frontend and backend commands:

```bash
npm run
```

The application uses the Vite development configuration and backend API configuration defined by the project.

Typical development endpoints:

| Service | URL |
|---|---|
| Frontend development server | `http://localhost:5173` |
| Backend API | `http://localhost:3000` |
| Backend health check | `http://localhost:3000/api/health` |

The frontend development server proxies API, upload, and asset requests to the backend.

---

## Docker Deployment

BookHaven uses three separate containers:

1. Frontend — Nginx
2. Backend — Node.js and Express
3. Database — MongoDB 7

The Docker Compose configuration for this architecture is:

```text
compose.split.yaml
```

### 1. Start Docker Desktop

Make sure Docker Desktop is running.

Verify Docker:

```bash
docker --version
docker compose version
```

### 2. Configure Environment Variables

From the project root:

```bash
if [ ! -f .env ]; then touch .env; fi
```

Generate a strong JWT secret:

```bash
openssl rand -base64 64
```

Set the required values in `.env`:

```env
JWT_SECRET=your_generated_secret
APP_URL=http://localhost:8080
FRONTEND_PORT=8080

EMAIL_FROM=BookHaven

GOOGLE_BOOKS_API_KEY=
GEMINI_API_KEY=
```

Add your email provider settings if required.

The Compose configuration requires `JWT_SECRET`.

### 3. Create Persistent Docker Volumes

The split Compose configuration uses external named volumes.

Create them before the first deployment:

```bash
docker volume create bookhaven_mongo_data

docker volume create bookhaven_bookhaven_data

docker volume create bookhaven_bookhaven_uploads
```

These commands are safe to run when the volumes already exist.

**Important:** If you already have BookHaven data in these volumes, reuse the existing volumes. Do not remove or recreate them unnecessarily.

### 4. Start MongoDB

Start the MongoDB service:

```bash
docker compose -f compose.split.yaml up -d mongo
```

Check its status:

```bash
docker compose -f compose.split.yaml ps
```

Wait until MongoDB is healthy.

### 5. Initialize the MongoDB Replica Set

BookHaven uses MongoDB Replica Set `rs0` to support MongoDB transaction operations.

For a fresh database volume that has not been initialized, run:

```bash
docker compose -f compose.split.yaml exec mongo mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"mongo:27017"}]})'
```

This initialization is a one-time operation for a fresh database.

Verify the replica set:

```bash
docker compose -f compose.split.yaml exec mongo mongosh --quiet --eval 'rs.status().members.map(m => ({name:m.name,state:m.stateStr}))'
```

The member should report:

```text
PRIMARY
```

If the replica set is already initialized, do not run the initialization command again. Check its status instead.

### 6. Build and Start the Backend

```bash
docker compose -f compose.split.yaml up -d --build backend
```

Check backend logs:

```bash
docker compose -f compose.split.yaml logs -f backend
```

The backend should connect to MongoDB successfully.

### 7. Build and Start the Frontend

```bash
docker compose -f compose.split.yaml up -d --build frontend
```

### 8. Verify All Containers

```bash
docker compose -f compose.split.yaml ps
```

Expected services:

```text
frontend   Up
backend    Up (healthy)
mongo      Up (healthy)
```

### 9. Access BookHaven

Open the application:

```text
http://localhost:8080
```

Health check:

```text
http://localhost:8080/api/health
```

A successful health check should return an HTTP 200 response with MongoDB persistence active, for example:

```json
{
  "status": "ok",
  "database": "mongodb"
}
```

---

## Docker Commands

Run these commands from the project root.

| Command | Description |
|---|---|
| `docker compose -f compose.split.yaml up -d` | Start services |
| `docker compose -f compose.split.yaml up -d --build` | Rebuild and start services |
| `docker compose -f compose.split.yaml ps` | Check container status |
| `docker compose -f compose.split.yaml logs -f` | Follow all service logs |
| `docker compose -f compose.split.yaml logs -f frontend` | Follow frontend logs |
| `docker compose -f compose.split.yaml logs -f backend` | Follow backend logs |
| `docker compose -f compose.split.yaml logs -f mongo` | Follow MongoDB logs |
| `docker compose -f compose.split.yaml restart` | Restart services |
| `docker compose -f compose.split.yaml stop` | Stop services |
| `docker compose -f compose.split.yaml down` | Remove containers and network |

### Check MongoDB

```bash
docker compose -f compose.split.yaml exec mongo mongosh --quiet --eval 'db.adminCommand({ping:1})'
```

### Check Database Collections

```bash
docker compose -f compose.split.yaml exec mongo mongosh --quiet --eval '
const d = db.getSiblingDB("bookhaven");
printjson(d.getCollectionNames().map(name => ({
  collection: name,
  count: d.getCollection(name).countDocuments()
})));
'
```

### Important Data Safety Warning

**Never run this command unless you intentionally want to delete persistent data:**

```bash
docker compose -f compose.split.yaml down -v
```

Removing named volumes can permanently delete MongoDB data and uploaded application files.

For normal shutdown, use:

```bash
docker compose -f compose.split.yaml down
```

This preserves the external volumes.

---

## Database Backup and Restore

BookHaven uses MongoDB persistent storage. Regular database backups are recommended before major updates or database changes.

### Create a MongoDB Backup

Run:

```bash
docker compose -f compose.split.yaml exec -T mongo mongodump \
  --db bookhaven \
  --archive \
  --gzip > bookhaven-backup.archive.gz
```

Verify the backup:

```bash
ls -lh bookhaven-backup.archive.gz
```

Test the gzip archive:

```bash
gzip -t bookhaven-backup.archive.gz
```

Keep backups outside the Git repository or in a secure backup location.

### Restore a MongoDB Backup

**Warning:** Restore operations can overwrite existing database records. Back up the current database before restoring.

Restore the archive:

```bash
docker compose -f compose.split.yaml exec -T mongo mongorestore \
  --drop \
  --db bookhaven \
  --archive \
  --gzip < bookhaven-backup.archive.gz
```

Verify the database after restoration:

```bash
docker compose -f compose.split.yaml exec mongo mongosh --quiet --eval '
const d = db.getSiblingDB("bookhaven");
printjson(d.getCollectionNames());
'
```

---

## Updating the Application

When source code changes, rebuild the relevant containers.

### Rebuild Frontend and Backend

```bash
docker compose -f compose.split.yaml up -d --build frontend backend
```

### Rebuild Only the Frontend

```bash
docker compose -f compose.split.yaml up -d --build frontend
```

### Rebuild Only the Backend

```bash
docker compose -f compose.split.yaml up -d --build backend
```

### Verify the Deployment

```bash
docker compose -f compose.split.yaml ps
```

Check the API:

```bash
curl -i http://localhost:8080/api/health
```

**Important:** Rebuilding application images does not require deleting MongoDB volumes. Always preserve persistent data during application updates.

---

## Production Deployment

BookHaven can be deployed using Docker-compatible hosting infrastructure.

### Production Requirements

Configure the following environment variables securely:

| Variable | Description |
|---|---|
| `NODE_ENV` | Must be `production` |
| `PORT` | Backend application port |
| `JWT_SECRET` | Strong, unique secret |
| `MONGODB_URI` | Production MongoDB connection string |
| `MAIL_HOST` | SMTP server hostname |
| `MAIL_PORT` | SMTP server port |
| `MAIL_USERNAME` | SMTP username |
| `MAIL_PASSWORD` | SMTP password |
| `MAIL_REPLY_TO` | Optional reply-to address |
| `EMAIL_FROM` | Sender email address |
| `SMTP_HOST` | Optional SMTP compatibility setting |
| `SMTP_PORT` | Optional SMTP compatibility setting |
| `SMTP_USER` | Optional SMTP compatibility setting |
| `SMTP_PASS` | Optional SMTP compatibility setting |
| `GEMINI_API_KEY` | Optional AI integration key |
| `GOOGLE_BOOKS_API_KEY` | Optional Google Books integration key |

### Production Database

Use a production MongoDB deployment, such as MongoDB Atlas or a properly configured self-hosted MongoDB replica set.

Do not use this local Docker hostname in an external hosting environment:

```text
mongodb://mongo:27017/bookhaven
```

The hostname `mongo` is only available inside the Docker Compose network.

### Persistent File Storage

Configure persistent storage for uploaded files:

```text
/app/uploads
```

If JSON local storage is intentionally used in a development environment, also preserve:

```text
/app/data
```

Production must use MongoDB rather than JSON-store fallback.

### Deployment Security

- Use HTTPS.
- Use strong and unique secrets.
- Restrict database network access.
- Keep credentials in hosting environment variables.
- Configure persistent storage for uploaded files.
- Avoid running production containers as root.
- Configure regular database backups.
- Do not expose MongoDB publicly unless access is properly secured.

---

## Health Checks and Troubleshooting

### Check Application Health

```bash
curl -i http://localhost:8080/api/health
```

### Check Container Status

```bash
docker compose -f compose.split.yaml ps
```

### View Backend Logs

```bash
docker compose -f compose.split.yaml logs --tail=100 backend
```

### View MongoDB Logs

```bash
docker compose -f compose.split.yaml logs --tail=100 mongo
```

### Common Issues

**1. MongoDB connection error**

Check whether MongoDB is running:

```bash
docker compose -f compose.split.yaml ps
```

Check the MongoDB connection from the backend logs:

```bash
docker compose -f compose.split.yaml logs backend
```

Confirm that the MongoDB URI uses the Docker service name:

```text
mongodb://mongo:27017/bookhaven?replicaSet=rs0
```

**2. Transaction numbers are only allowed on a replica set member**

MongoDB transactions require a replica set or a sharded cluster.

Verify the replica set:

```bash
docker compose -f compose.split.yaml exec mongo mongosh --quiet --eval 'rs.status()'
```

Confirm that the replica set member is PRIMARY.

**3. Frontend cannot reach the backend**

Check that:

- The frontend container is running.
- The backend container is healthy.
- Nginx is configured to proxy `/api/` to `http://backend:3000`.
- Both services are using the same Docker Compose network.

**4. Uploaded images are missing**

Verify that the upload volume is mounted:

```bash
docker volume inspect bookhaven_bookhaven_uploads
```

Check backend logs for upload errors.

**5. Container is unhealthy**

Inspect the service logs:

```bash
docker compose -f compose.split.yaml logs --tail=100 backend
```

Also check:

```bash
docker compose -f compose.split.yaml ps
```

**6. Port 8080 is already in use**

Change the frontend port in `.env`:

```env
FRONTEND_PORT=8081
```

Restart the frontend service and access the application at:

```text
http://localhost:8081
```

---

## Project Status

### Docker Deployment Verification

The separated Docker architecture has been built and started successfully in the local development environment.

| Component | Verification |
|---|---|
| Frontend Docker image | Built successfully |
| Backend Docker image | Built successfully |
| Frontend container | Running |
| Backend container | Running and healthy |
| MongoDB container | Running and healthy |
| MongoDB connection | Connected |
| MongoDB Replica Set | Initialized as `rs0` |
| API health endpoint | HTTP 200 |
| Frontend host port | `8080` |

Verified local application URL:

```text
http://localhost:8080
```

Verified health endpoint:

```text
http://localhost:8080/api/health
```

**Note:** Successful container startup and API health checks do not automatically verify every customer and admin feature. Authentication, book management, checkout, payment uploads, orders, and administrative workflows should also be tested in the browser.

---

## Security Notes

- Never commit `.env` files.
- Never expose database credentials or API keys.
- Use strong JWT secrets.
- Use production environment variables for deployment.
- Keep MongoDB network access restricted.
- Preserve uploaded files using persistent storage.
- Back up the database before major changes.
- Avoid running production containers as root.
- Do not remove persistent Docker volumes during routine updates.
- Do not publish database archives, local backups, or private uploads to GitHub.

---

## License

This project is developed for educational and portfolio purposes.