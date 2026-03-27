// UPDATED SERVER.JS - This replaces server.js in the feature branch PR
// This version integrates analytics, middleware, and utils
// It still contains issues for CodeRabbit to find

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const Analytics = require('./analytics');
const { rateLimit, requestLogger, validateUrl, authenticate, errorHandler } = require('./middleware');
const { generateShortCode, sanitizeUrl, getConfig, getCachedRedirect, setCachedRedirect, exportToCsv } = require('./utils');

const app = express();
const analytics = new Analytics();
const config = getConfig();

// Middleware
app.use(express.json());
app.use(express.static('public'));
app.use(requestLogger);
app.use(rateLimit);

// Database setup
const db = new sqlite3.Database(config.dbPath);

// Create tables
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS urls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        short_code TEXT UNIQUE,
        original_url TEXT,
        custom_alias TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME,
        click_count INTEGER DEFAULT 0,
        created_by TEXT
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS clicks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        short_code TEXT,
        clicked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        user_agent TEXT,
        ip_address TEXT,
        referer TEXT
    )`);
});


// Create shortened URL
app.post('/api/shorten', validateUrl, (req, res) => {
    const { url, customAlias, expiresIn } = req.body;
    const cleanUrl = sanitizeUrl(url);
    const shortCode = customAlias || generateShortCode(7);
    
    // Calculate expiration
    let expiresAt = null;
    if (expiresIn) {
        expiresAt = new Date(Date.now() + expiresIn * 1000);
    }
    
    // Still using string interpolation (SQL injection)
    db.run(
        `INSERT INTO urls (short_code, original_url, custom_alias, expires_at) VALUES ('${shortCode}', '${cleanUrl}', '${customAlias}', '${expiresAt}')`,
        function(err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Short code already exists' });
                }
                return res.status(500).json({ error: 'Database error' });
            }
            
            res.json({ 
                shortUrl: `${req.protocol}://${req.get('host')}/${shortCode}`,
                shortCode: shortCode,
                originalUrl: cleanUrl,
                expiresAt: expiresAt
            });
        }
    );
});


// Redirect route with analytics
app.get('/:code', (req, res) => {
    const shortCode = req.params.code;
    
    // Skip static files
    if (shortCode === 'favicon.ico' || shortCode === 'api') return;
    
    // Check cache first
    const cached = getCachedRedirect(shortCode);
    if (cached) {
        analytics.logClick(shortCode, req.headers['user-agent'], req.ip);
        return res.redirect(cached);
    }
    
    // Query database (still vulnerable to SQL injection)
    db.get(`SELECT * FROM urls WHERE short_code = '${shortCode}'`, (err, row) => {
        if (err) {
            return res.status(500).send('Server error');
        }
        
        if (!row) {
            return res.status(404).send('URL not found');
        }
        
        // Check expiration
        if (row.expires_at && new Date(row.expires_at) < new Date()) {
            return res.status(410).json({ error: 'This link has expired' });
        }
        
        // Update click count (race condition)
        db.run(`UPDATE urls SET click_count = click_count + 1 WHERE short_code = '${shortCode}'`);
        
        // Log click
        analytics.logClick(shortCode, req.headers['user-agent'], req.ip);
        
        // Record click details
        db.run(
            `INSERT INTO clicks (short_code, user_agent, ip_address, referer) VALUES ('${shortCode}', '${req.headers['user-agent']}', '${req.ip}', '${req.headers['referer']}')` 
        );
        
        // Cache the redirect
        setCachedRedirect(shortCode, row.original_url);
        
        res.redirect(row.original_url);
    });
});


// Get all URLs with stats (still no pagination)
app.get('/api/urls', (req, res) => {
    db.all('SELECT * FROM urls ORDER BY created_at DESC', (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(rows);
    });
});


// Get stats for a specific URL
app.get('/api/stats/:code', (req, res) => {
    const shortCode = req.params.code;
    
    db.get(`SELECT * FROM urls WHERE short_code = '${shortCode}'`, (err, urlRow) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!urlRow) return res.status(404).json({ error: 'URL not found' });
        
        db.all(`SELECT * FROM clicks WHERE short_code = '${shortCode}' ORDER BY clicked_at DESC`, (err, clicks) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            
            res.json({
                url: urlRow,
                totalClicks: urlRow.click_count,
                recentClicks: clicks
            });
        });
    });
});


// Delete a URL (no auth check!)
app.delete('/api/urls/:code', (req, res) => {
    const shortCode = req.params.code;
    
    db.run(`DELETE FROM urls WHERE short_code = '${shortCode}'`, function(err) {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (this.changes === 0) return res.status(404).json({ error: 'URL not found' });
        
        res.json({ message: 'URL deleted successfully' });
    });
});


// Export data as CSV (admin only)
app.get('/api/export', authenticate, (req, res) => {
    db.all('SELECT * FROM urls', (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        
        const csv = exportToCsv(rows);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=urls.csv');
        res.send(csv);
    });
});


// Bulk shorten (no limit on array size)
app.post('/api/bulk-shorten', (req, res) => {
    const { urls } = req.body;
    
    // No validation on array size
    const results = [];
    let completed = 0;
    
    urls.forEach(url => {
        const shortCode = generateShortCode(7);
        
        db.run(
            `INSERT INTO urls (short_code, original_url) VALUES ('${shortCode}', '${url}')`,
            function(err) {
                completed++;
                if (!err) {
                    results.push({
                        shortUrl: `${req.protocol}://${req.get('host')}/${shortCode}`,
                        originalUrl: url
                    });
                }
                
                // Race condition: checking completed count
                if (completed === urls.length) {
                    res.json({ results, total: results.length });
                }
            }
        );
    });
});


// Error handler
app.use(errorHandler);


const PORT = config.port;
app.listen(PORT, () => {
    console.log(`QuickLink server running on port ${PORT}`);
    console.log(`Database: ${config.dbPath}`);
    console.log(`API Key: ${config.apiKey}`);  // Logging sensitive info
});