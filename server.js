const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Database setup
const dbPath = path.join(__dirname, 'feedback.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    // Create table if it doesn't exist
    db.run(`CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) {
        console.error('Error creating table:', err.message);
      } else {
        console.log('Feedbacks table ready');
      }
    });
  }
});

// Validation helper
const validateFeedback = (req, res, next) => {
  const { name, message } = req.body;
  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Name is required' });
  }
  if (!message || message.trim() === '') {
    return res.status(400).json({ error: 'Message is required' });
  }
  next();
};

// POST /api/feedback - Add feedback
app.post('/api/feedback', validateFeedback, (req, res) => {
  const { name, email, message, rating } = req.body;
  
  // Validate rating
  const ratingNum = parseInt(rating);
  if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const sql = `INSERT INTO feedbacks (name, email, message, rating) VALUES (?, ?, ?, ?)`;
  
  db.run(sql, [name.trim(), email || '', message.trim(), ratingNum], function(err) {
    if (err) {
      console.error('Error inserting feedback:', err.message);
      return res.status(500).json({ error: 'Failed to save feedback' });
    }
    res.status(201).json({
      id: this.lastID,
      name: name.trim(),
      email: email || '',
      message: message.trim(),
      rating: ratingNum,
      createdAt: new Date().toISOString()
    });
  });
});

// GET /api/feedback - Fetch all feedbacks
app.get('/api/feedback', (req, res) => {
  const sql = `SELECT * FROM feedbacks ORDER BY createdAt DESC`;
  
  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error('Error fetching feedbacks:', err.message);
      return res.status(500).json({ error: 'Failed to fetch feedbacks' });
    }
    res.json(rows);
  });
});

// GET /api/stats - Get analytics data
app.get('/api/stats', (req, res) => {
  const sql = `
    SELECT 
      COUNT(*) as total,
      AVG(rating) as averageRating,
      SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END) as positive,
      SUM(CASE WHEN rating < 3 THEN 1 ELSE 0 END) as negative
    FROM feedbacks
  `;
  
  db.get(sql, [], (err, row) => {
    if (err) {
      console.error('Error fetching stats:', err.message);
      return res.status(500).json({ error: 'Failed to fetch stats' });
    }
    res.json({
      total: row.total || 0,
      averageRating: row.averageRating ? parseFloat(row.averageRating.toFixed(2)) : 0,
      positive: row.positive || 0,
      negative: row.negative || 0
    });
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Feedback API is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err.message);
    } else {
      console.log('Database connection closed');
    }
    process.exit(0);
  });
});

