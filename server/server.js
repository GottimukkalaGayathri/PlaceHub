// server/server.js
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// MySQL Connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'placement_system'
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed:', err);
    return;
  }
  console.log('Connected to MySQL database');
});

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'change_this_in_production';

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      // token invalid or expired
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// ----------------- Routes -----------------

// Health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Register
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role = 'student', rollNumber = null, department = null, phone = null } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const checkUser = 'SELECT id FROM users WHERE email = ?';
    db.query(checkUser, [email], async (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
      }

      if (results.length > 0) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const insertUser = 'INSERT INTO users (name, email, password, role, roll_number, department, phone) VALUES (?, ?, ?, ?, ?, ?, ?)';
      db.query(insertUser, [name, email, hashedPassword, role, rollNumber, department, phone], (err, result) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ error: 'Failed to create user' });
        }

        const userPayload = { id: result.insertId, email, role };
        const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '6h' });
        res.status(201).json({
          message: 'User created successfully',
          token,
          user: { id: result.insertId, name, email, role }
        });
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login
app.post('/api/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const query = 'SELECT * FROM users WHERE email = ?';
    db.query(query, [email], async (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ error: 'Database error' });
      }
      if (results.length === 0) {
        return res.status(400).json({ error: 'User not found' });
      }

      const user = results[0];
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ error: 'Invalid password' });
      }

      const userPayload = { id: user.id, email: user.email, role: user.role };
      const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '6h' });
      res.json({
        message: 'Login successful',
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role }
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get companies (public)
app.get('/api/companies', (req, res) => {
  const query = 'SELECT * FROM companies ORDER BY created_at DESC';
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Add company (admin only)
app.post('/api/companies', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });

  const { name, description, requirements, package_offered, location, application_deadline } = req.body;
  const query = 'INSERT INTO companies (name, description, requirements, package_offered, location, application_deadline) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(query, [name, description, requirements, package_offered, location, application_deadline], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to add company' });
    }
    res.status(201).json({ message: 'Company added successfully', id: result.insertId });
  });
});

// Submit application
app.post('/api/applications', authenticateToken, upload.single('resume'), (req, res) => {
  const company_id = req.body.company_id || req.body.companyId || req.body.companyId;
  const user_id = req.user.id;
  const resume_path = req.file ? path.join('server', 'uploads', path.basename(req.file.path)) : null;

  const query = 'INSERT INTO applications (user_id, company_id, resume_path, status) VALUES (?, ?, ?, ?)';
  db.query(query, [user_id, company_id, resume_path, 'pending'], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to submit application' });
    }
    res.status(201).json({ message: 'Application submitted successfully' });
  });
});

// Get applications (admin or user)
app.get('/api/applications', authenticateToken, (req, res) => {
  let query;
  let params;
  if (req.user.role === 'admin') {
    query = `SELECT a.*, u.name as student_name, u.email as student_email, c.name as company_name 
             FROM applications a 
             JOIN users u ON a.user_id = u.id 
             JOIN companies c ON a.company_id = c.id 
             ORDER BY a.created_at DESC`;
    params = [];
  } else {
    query = `SELECT a.*, c.name as company_name, c.package_offered 
             FROM applications a 
             JOIN companies c ON a.company_id = c.id 
             WHERE a.user_id = ? 
             ORDER BY a.created_at DESC`;
    params = [req.user.id];
  }

  db.query(query, params, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(results);
  });
});

// Update application status (admin)
app.put('/api/applications/:id/status', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });

  const { status } = req.body;
  const applicationId = req.params.id;
  const query = 'UPDATE applications SET status = ? WHERE id = ?';
  db.query(query, [status, applicationId], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: 'Failed to update status' });
    }
    res.json({ message: 'Application status updated successfully' });
  });
});

// Protected stats route
app.get('/api/stats', authenticateToken, (req, res) => {
  const queries = {
    totalStudents: 'SELECT COUNT(*) as count FROM users WHERE role = "student"',
    totalCompanies: 'SELECT COUNT(*) as count FROM companies',
    totalApplications: 'SELECT COUNT(*) as count FROM applications',
    placedStudents: 'SELECT COUNT(*) as count FROM applications WHERE status = "accepted"'
  };

  const stats = {};
  let completed = 0;
  const keys = Object.keys(queries);

  keys.forEach(key => {
    db.query(queries[key], (err, results) => {
      if (err) {
        console.error(err);
        stats[key] = 0;
      } else {
        stats[key] = results[0].count || 0;
      }
      completed++;
      if (completed === keys.length) {
        res.json({
          totalStudents: stats.totalStudents,
          totalCompanies: stats.totalCompanies,
          totalApplications: stats.totalApplications,
          placedStudents: stats.placedStudents
        });
      }
    });
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
