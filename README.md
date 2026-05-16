# SDP Notes API

A RESTful API built during the **Full Stack Development Student Development Program**
at JSS Academy of Technical Education, Bengaluru (May 2026).

**Resource Person:** Mr. Chirag Mittal, SDE @ Slice | Alumni - IIIT Dharwad

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Database | PostgreSQL |
| Authentication | JWT (jsonwebtoken) |
| Password Hashing | bcryptjs |
| API Testing | Postman |

---

## Project Structure

```
webdevworkshop/
├── server.js       # Main server file — all routes and middleware
├── data.json       # Sample student data (initial reference)
├── package.json    # Project dependencies
└── README.md       # Project documentation
```

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL (v15+)
- Postman

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/webdevworkshop.git
cd webdevworkshop

# 2. Install dependencies
npm install

# 3. Set up PostgreSQL
# Open pgAdmin and create a database named: Students
# Then run the SQL below in the Query Tool
```

### Database Setup

```sql
-- Users table
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  username   VARCHAR(50) UNIQUE NOT NULL,
  password   VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notes table
CREATE TABLE notes (
  id         SERIAL PRIMARY KEY,
  user_id    INT REFERENCES users(id) ON DELETE CASCADE,
  title      VARCHAR(200) NOT NULL,
  content    TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Configuration

In `server.js`, update the database credentials:

```js
const pool = new Pool({
  user:     "postgres",
  host:     "localhost",
  database: "Students",
  password: "your_password",   // replace with your password
  port:     5432,
});
```

### Run the server

```bash
# Production
node server.js

# Development (auto-restart on file save)
npx nodemon server.js
```

---

## API Reference

### Public Routes (no token required)

#### Register
```
POST /register
Content-Type: application/json

{
  "username": "advaith",
  "password": "mypassword"
}
```

#### Login
```
POST /login
Content-Type: application/json

{
  "username": "advaith",
  "password": "mypassword"
}
```
Returns a JWT token valid for **1 hour**. Use this token in the `Authorization` header for all protected routes.

---

### Protected Routes (JWT required)

Add this header to every request:
```
Authorization: Bearer <your_token>
```

#### Notes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notes` | Get all notes for logged-in user |
| GET | `/notes/:id` | Get a single note by ID |
| POST | `/notes` | Create a new note |
| PATCH | `/notes/:id` | Update a note's title or content |
| DELETE | `/notes/:id` | Delete a note |

**Create a note — Body:**
```json
{
  "title": "SDP Day 1",
  "content": "Learned Express, PostgreSQL and JWT auth"
}
```

**Update a note — Body:**
```json
{
  "title": "Updated title"
}
```

---

## Custom Response Headers

Every response includes these headers:

| Header | Value |
|---|---|
| `X-App-Name` | SDP Notes API |
| `X-Powered-By` | Node.js + Express |
| `X-API-Version` | 1.0.0 |
| `Content-Type` | application/json |

---

## Error Responses

| Status | Meaning |
|---|---|
| 400 | Bad request — missing or invalid fields |
| 401 | Unauthorized — no token provided |
| 403 | Forbidden — token invalid or expired |
| 404 | Resource not found |
| 409 | Conflict — username already taken |
| 500 | Server error |

---

## Developer

**Advaith R**
B.E. CSE (AI & ML) — 4th Semester
JSS Academy of Technical Education, Bengaluru
GitHub: [@advaith0717](https://github.com/advaith0717)

---

*Built as part of the Two-Day SDP on Full Stack Development — JSSATEB, May 2026*
