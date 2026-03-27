// This file will be added in the feature branch to demonstrate CodeRabbit

const fs = require('fs');

class Analytics {
    constructor() {
        this.logFile = './analytics.log';
    }
    
    // Security issue: Path traversal vulnerability
    logClick(shortCode, userAgent, ip) {
        const timestamp = new Date().toISOString();
        const logEntry = `${timestamp} | ${shortCode} | ${userAgent} | ${ip}\n`;
        
        // Synchronous file operation (performance issue)
        fs.appendFileSync(this.logFile, logEntry);
        
        // Potential memory leak - no cleanup
        this.processLog(logEntry);
    }
    
    // Logic error: infinite recursion possibility
    processLog(entry) {
        if (entry.includes('bot')) {
            // Missing return statement
            this.processLog(entry.replace('bot', 'crawler'));
        }
        console.log('Processed log entry');
    }
    
    // SQL injection vulnerability
    getStats(shortCode) {
        const db = require('sqlite3').Database('./analytics.db');
        
        return new Promise((resolve, reject) => {
            // Vulnerable query construction
            db.all(`SELECT COUNT(*) as clicks FROM analytics WHERE short_code = '${shortCode}'`, (err, rows) => {
                if (err) reject(err);
                resolve(rows[0]);
                // Database connection not closed
            });
        });
    }
    
    // Password in code (security issue)
    exportData() {
        const adminPassword = 'admin123';
        
        // No input validation
        if (process.env.USER_ROLE === 'admin') {
            return this.getAllAnalytics();
        }
        
        throw new Error('Unauthorized');
    }
    
    getAllAnalytics() {
        // Reading entire file into memory (performance issue for large files)
        const data = fs.readFileSync(this.logFile, 'utf8');
        return data.split('\n');
    }
}

module.exports = Analytics;