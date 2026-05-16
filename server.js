// ============================================================
//  Full Stack Development SDP — JSSATEB, May 2026
//  server.js — REST API + bcryptjs + JWT
// ============================================================

const express  = require("express");
const { Pool } = require("pg");
const bcrypt   = require("bcryptjs");
const jwt      = require("jsonwebtoken");
const path     = require("path");

const app        = express();
const PORT       = 3000;
const JWT_SECRET = "jssateb_sdp_secret_2026";

app.use(express.json());
app.use(express.static(path.join(__dirname)));

const pool = new Pool({
  user:     "postgres",
  host:     "localhost",
  database: "Students",
  password: "admin123",
  port:     5432,
});

pool.connect((err, client, release) => {
  if (err) { console.error("❌ Database connection failed:", err.message); }
  else      { console.log("✅ Connected to PostgreSQL"); release(); }
});

// ─────────────────────────────────────────────
//  POST /register
// ─────────────────────────────────────────────
app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username && !password)
    return res.status(400).json({ success: false, message: "Username and password are required" });
  if (!username)
    return res.status(400).json({ success: false, message: "Username is required" });
  if (!password)
    return res.status(400).json({ success: false, message: "Password is required" });
  if (password.length < 6)
    return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });

  try {
    const existing = await pool.query("SELECT id FROM users WHERE username = $1", [username]);
    if (existing.rowCount > 0)
      return res.status(409).json({
        success: false,
        message: `Username '${username}' is already taken. Please choose a different one.`,
      });

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id, username, created_at",
      [username, hashedPassword]
    );

    res.status(201).json({
      success: true,
      message: `User '${username}' registered successfully! Please login to get your token.`,
      user: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────
//  POST /login
//  Verifies hashed password → signs JWT → returns token + expiry info
// ─────────────────────────────────────────────
app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username && !password)
    return res.status(400).json({ success: false, message: "Username and password are required" });
  if (!username)
    return res.status(400).json({ success: false, message: "Username is required" });
  if (!password)
    return res.status(400).json({ success: false, message: "Password is required" });

  try {
    const result = await pool.query("SELECT * FROM users WHERE username = $1", [username]);

    if (result.rowCount === 0)
      return res.status(404).json({
        success: false,
        message: `No account found with username '${username}'`,
      });

    const user    = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch)
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Please try again.",
      });

    // ── JWT Sign ──────────────────────────────
    // Payload : user id + username (stored inside token)
    // Secret  : used to sign and later verify the token
    // Expires : 1 hour from login time
    const token = jwt.sign(
      { id: user.id, username: user.username },   // payload
      JWT_SECRET,                                  // secret key
      { expiresIn: "1h" }                          // time limit
    );

    // Calculate human-readable expiry time
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toLocaleTimeString();

    res.status(200).json({
      success:   true,
      message:   `Welcome back, ${user.username}! Your session is valid for 1 hour.`,
      token,                            // ← JWT token returned to user
      token_type:  "Bearer",
      expires_in:  "1 hour",
      expires_at:  expiresAt,
      user: {
        id:         user.id,
        username:   user.username,
        created_at: user.created_at,
      },
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────────
//  MIDDLEWARE — Verify JWT on protected routes
//  Usage in Postman: Headers → Authorization: Bearer <token>
// ─────────────────────────────────────────────
function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token      = authHeader && authHeader.split(" ")[1];

  if (!token)
    return res.status(401).json({ success: false, message: "Access denied. No token provided." });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError")
      return res.status(403).json({ success: false, message: "Token expired. Please login again." });
    res.status(403).json({ success: false, message: "Invalid token." });
  }
}

// ─────────────────────────────────────────────
//  GET /students  (protected — needs JWT)
// ─────────────────────────────────────────────
app.get("/students", verifyToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM students ORDER BY id");
    res.status(200).json({ success: true, total: result.rowCount, students: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/students/:id", verifyToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM students WHERE id = $1", [req.params.id]);
    if (result.rowCount === 0)
      return res.status(404).json({ success: false, message: "Student not found" });
    res.status(200).json({ success: true, student: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.patch("/students/:id", verifyToken, async (req, res) => {
  const { attendance, score, section } = req.body;
  const fields = [], values = [];
  let i = 1;

  if (attendance !== undefined) { fields.push(`attendance = $${i++}`); values.push(attendance); }
  if (score      !== undefined) { fields.push(`score = $${i++}`);      values.push(score); }
  if (section    !== undefined) { fields.push(`section = $${i++}`);    values.push(section); }

  if (fields.length === 0)
    return res.status(400).json({ success: false, message: "No valid fields to update" });

  values.push(req.params.id);

  try {
    const result = await pool.query(
      `UPDATE students SET ${fields.join(", ")} WHERE id = $${i} RETURNING *`, values
    );
    if (result.rowCount === 0)
      return res.status(404).json({ success: false, message: "Student not found" });
    res.status(200).json({ success: true, message: "Student updated", updated: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete("/students/:id", verifyToken, async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM students WHERE id = $1 RETURNING *", [req.params.id]);
    if (result.rowCount === 0)
      return res.status(404).json({ success: false, message: "Student not found" });
    res.status(200).json({
      success: true,
      message: `Student '${result.rows[0].name}' deleted`,
      deleted: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`\nAvailable routes:`);
  console.log(`  POST   /register      → create account`);
  console.log(`  POST   /login         → get JWT token`);
  console.log(`  GET    /students      → protected (needs token)`);
  console.log(`  GET    /students/:id  → protected (needs token)`);
  console.log(`  PATCH  /students/:id  → protected (needs token)`);
  console.log(`  DELETE /students/:id  → protected (needs token)`);
});