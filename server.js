require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
  console.error('Missing SESSION_SECRET environment variable.');
  process.exit(1);
}

app.set('trust proxy', 1);
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));

app.use(session({
  name: 'outr.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// The folder is named "Public" with a capital P. Linux hosting is case-sensitive.
app.use(express.static(path.join(__dirname, 'Public')));

const dbConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 4000),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  ssl: process.env.DB_SSL === 'false' ? undefined : { minVersion: 'TLSv1.2' }
};

let pool;

function redirectWithAlert(res, message, page) {
  const safeMessage = JSON.stringify(message);
  res.send(`<script>alert(${safeMessage}); window.location.href=${JSON.stringify(page)};</script>`);
}

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

app.post('/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!name || !email || password.length < 8) {
      return redirectWithAlert(res, 'Enter your name and email. Password must be at least 8 characters.', '/register.html');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await pool.execute(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );

    return redirectWithAlert(res, 'Registration successful! Please log in.', '/login.html');
  } catch (error) {
    console.error('Registration error:', error.code || error.message);
    if (error.code === 'ER_DUP_ENTRY') {
      return redirectWithAlert(res, 'This email is already registered. Please log in.', '/login.html');
    }
    return redirectWithAlert(res, 'Registration failed. Please try again later.', '/register.html');
  }
});

app.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    const [rows] = await pool.execute(
      'SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return redirectWithAlert(res, 'Invalid email or password.', '/login.html');
    }

    req.session.user = {
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email
    };

    return req.session.save((error) => {
      if (error) {
        console.error('Session save error:', error.message);
        return redirectWithAlert(res, 'Login could not be completed. Please try again.', '/login.html');
      }
      return redirectWithAlert(res, `Welcome, ${rows[0].name}!`, '/');
    });
  } catch (error) {
    console.error('Login error:', error.code || error.message);
    return redirectWithAlert(res, 'Login service is temporarily unavailable.', '/login.html');
  }
});

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('outr.sid');
    res.redirect('/');
  });
});

async function start() {
  const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing database environment variables: ${missing.join(', ')}`);
  }

  pool = mysql.createPool(dbConfig);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY unique_users_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((error) => {
  console.error('Could not start application:', error.message);
  process.exit(1);
});
