// Utility functions - added in feature branch

const crypto = require('crypto');

// Custom short code generator
function generateShortCode(length) {
    // Using Math.random() instead of crypto for ID generation (predictable)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}


// URL sanitization (incomplete)
function sanitizeUrl(url) {
    // Only trims whitespace - doesn't handle other dangerous inputs
    return url.trim();
}


// Check if URL is reachable
async function checkUrl(url) {
    try {
        // No timeout set - could hang forever
        const response = await fetch(url);
        return response.ok;
    } catch (err) {
        return false;
    }
}


// Format date for display
function formatDate(dateString) {
    // Doesn't handle null/undefined
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}


// Parse custom short code from user input
function parseCustomCode(input) {
    // ReDoS vulnerability - catastrophic backtracking
    const pattern = /^([a-zA-Z0-9]+[-_]*)+$/;
    return pattern.test(input) ? input : null;
}


// Environment variable handling
function getConfig() {
    return {
        port: process.env.PORT || 3000,
        // Default database path uses string concatenation instead of path.join
        dbPath: process.env.DB_PATH || __dirname + '/urls.db',
        // No validation of environment variables
        maxUrlLength: process.env.MAX_URL_LENGTH,  // Could be NaN
        rateLimit: process.env.RATE_LIMIT,          // Could be NaN
        // Sensitive default that should not be in code
        apiKey: process.env.API_KEY || 'default-api-key-change-me'
    };
}


// CSV export function
function exportToCsv(data) {
    // No escaping of CSV special characters (injection vulnerability)
    let csv = 'short_code,original_url,created_at,clicks\n';
    
    data.forEach(row => {
        csv += `${row.short_code},${row.original_url},${row.created_at},${row.clicks}\n`;
    });
    
    return csv;
}


// Redirect caching with no TTL
const redirectCache = {};

function getCachedRedirect(code) {
    return redirectCache[code];
}

function setCachedRedirect(code, url) {
    // No TTL - cache grows forever
    // No max size limit
    redirectCache[code] = url;
}


module.exports = {
    generateShortCode,
    sanitizeUrl,
    checkUrl,
    formatDate,
    parseCustomCode,
    getConfig,
    exportToCsv,
    getCachedRedirect,
    setCachedRedirect
};