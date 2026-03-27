const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const shortid = require('shortid');
const app = express();

// Basic middleware
app.use(express.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('./urls.db');

// Create table
db.run(`CREATE TABLE IF NOT EXISTS urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    short_code TEXT UNIQUE,
    original_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);

// Routes
app.post('/api/shorten', (req, res) => {
    const { url } = req.body;
    const shortCode = shortid.generate();
    
    // Insert into database (vulnerable to SQL injection)
    db.run(`INSERT INTO urls (short_code, original_url) VALUES ('${shortCode}', '${url}')`, function(err) {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json({ 
            shortUrl: `http://localhost:3000/${shortCode}`,
            originalUrl: url
        });
    });
});

// Redirect route
app.get('/:code', (req, res) => {
    const shortCode = req.params.code;
    
    // Vulnerable query
    db.get(`SELECT original_url FROM urls WHERE short_code = '${shortCode}'`, (err, row) => {
        if (err) {
            return res.status(500).send('Server error');
        }
        if (row) {
            res.redirect(row.original_url);
        } else {
            res.status(404).send('URL not found');
        }
    });
});

// Get all URLs (no pagination - performance issue)
app.get('/api/urls', (req, res) => {
    db.all('SELECT * FROM urls ORDER BY created_at DESC', (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(rows);
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});