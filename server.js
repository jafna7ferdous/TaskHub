// server.js - the whole back end is in this one file

const express = require("express");
const session = require("express-session");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const path = require("path");

const app = express();

// Lets the server read JSON data sent from the browser
app.use(express.json());

// Sessions: after login the server remembers the user with a cookie.
// The cookie only holds a random id, the real data stays on the server.
app.use(session({
  secret: process.env.SESSION_SECRET || "taskhub-secret-key",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true }
}));

// Serve the html, css and js files inside the "public" folder
// (__dirname is the folder where server.js is saved)
app.use(express.static(path.join(__dirname, "public")));

// Connection to MySQL.
// On our own computer the values after || are used.
// When the website is hosted online, the hosting website gives the real values.
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "taskhub",
  // Online databases need a secure connection, so we turn it on only when asked
  ssl: process.env.DB_SSL ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined
});

// The only priorities we allow for a task
const priorities = ["low", "medium", "high"];

// Check if the text looks like an email
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Middleware: runs before the protected routes.
// If nobody is logged in, stop and send 401 (not allowed).
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Please log in first" });
  }
  next();
}

// ---------------- USER ROUTES ----------------

// REGISTER: create a new user
app.post("/api/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (name.length < 2 || !isValidEmail(email) || password.length < 6) {
      return res.status(400).json({ message: "Please enter a valid name, email and a password of at least 6 characters" });
    }

    // Check if this email is already used
    const [existing] = await db.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    // Hide the real password before saving it
    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
      [name, email, hashedPassword]
    );

    res.json({ message: "Registration successful" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// LOGIN: check email and password, then start a session
app.post("/api/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const remember = req.body.remember;

    const [users] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    if (users.length === 0) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    const user = users[0];
    const passwordIsCorrect = await bcrypt.compare(password, user.password);
    if (!passwordIsCorrect) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    // Save the user id in the session. This is what "logged in" means.
    req.session.userId = user.id;

    // "Remember me" keeps the cookie for 7 days, otherwise it ends when the browser closes
    req.session.cookie.maxAge = remember ? 7 * 24 * 60 * 60 * 1000 : null;

    res.json({ message: "Login successful" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// LOGOUT: destroy the session
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

// ME: get the details of the logged in user (used by the dashboard)
app.get("/api/me", requireLogin, async (req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, name, email, created_at FROM users WHERE id = ?",
      [req.session.userId]
    );
    if (users.length === 0) {
      return res.status(401).json({ message: "Please log in first" });
    }

    const user = users[0];
    // Never send the password, only the safe details
    res.json({ id: user.id, name: user.name, email: user.email, createdAt: user.created_at });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE ACCOUNT: remove the user (the tasks are removed too because of ON DELETE CASCADE)
app.delete("/api/me", requireLogin, async (req, res) => {
  try {
    await db.query("DELETE FROM users WHERE id = ?", [req.session.userId]);
    req.session.destroy(() => {
      res.json({ message: "Account deleted" });
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- TASK ROUTES (CRUD) ----------------
// The user id always comes from the session, never from the browser,
// so nobody can read or change another person's tasks.

// CREATE: add a new task
app.post("/api/tasks", requireLogin, async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const priority = req.body.priority || "medium";

    if (title.length < 2 || title.length > 150) {
      return res.status(400).json({ message: "Task title must be 2 to 150 characters" });
    }
    if (!priorities.includes(priority)) {
      return res.status(400).json({ message: "Priority must be low, medium or high" });
    }

    await db.query(
      "INSERT INTO tasks (title, priority, user_id) VALUES (?, ?, ?)",
      [title, priority, req.session.userId]
    );
    res.json({ message: "Task added" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// READ: get all tasks of the logged in user (newest first)
app.get("/api/tasks", requireLogin, async (req, res) => {
  try {
    const [tasks] = await db.query(
      "SELECT id, title, priority, done FROM tasks WHERE user_id = ? ORDER BY id DESC",
      [req.session.userId]
    );
    res.json(tasks);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// UPDATE: change the title, priority or done status of a task.
// We only send the fields we want to change. COALESCE keeps the old value when we send null.
app.put("/api/tasks/:id", requireLogin, async (req, res) => {
  try {
    let { title, priority, done } = req.body;

    if (title !== undefined) {
      title = String(title).trim();
      if (title.length < 2 || title.length > 150) {
        return res.status(400).json({ message: "Task title must be 2 to 150 characters" });
      }
    }
    if (priority !== undefined && !priorities.includes(priority)) {
      return res.status(400).json({ message: "Priority must be low, medium or high" });
    }

    await db.query(
      "UPDATE tasks SET title = COALESCE(?, title), priority = COALESCE(?, priority), done = COALESCE(?, done) WHERE id = ? AND user_id = ?",
      [title ?? null, priority ?? null, done ?? null, req.params.id, req.session.userId]
    );
    res.json({ message: "Task updated" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE: remove a task
app.delete("/api/tasks/:id", requireLogin, async (req, res) => {
  try {
    await db.query(
      "DELETE FROM tasks WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.userId]
    );
    res.json({ message: "Task deleted" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Start the server (hosting websites choose the port themselves, so we read it from process.env.PORT)
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log("Server running on port " + port);
});
