// Middleware module - added in feature branch
// Contains several issues for CodeRabbit to catch

// Rate limiting with hardcoded values (should be configurable)
const rateLimitStore = {};

function rateLimit(req, res, next) {
    const ip = req.ip;
    const now = Date.now();
    
    if (!rateLimitStore[ip]) {
        rateLimitStore[ip] = { count: 1, firstRequest: now };
        return next();
    }
    
    const entry = rateLimitStore[ip];
    
    // Bug: never resets the window
    if (entry.count >= 100) {
        return res.status(429).json({ error: 'Too many requests' });
    }
    
    entry.count++;
    next();
}

// Memory leak: store never gets cleaned up
// Should periodically remove old entries


// Logging middleware with issues
function requestLogger(req, res, next) {
    // Logging sensitive data (security issue)
    console.log(`[${new Date()}] ${req.method} ${req.url} - IP: ${req.ip} - Headers: ${JSON.stringify(req.headers)}`);
    
    // Storing request body including potential passwords/tokens
    const logData = {
        method: req.method,
        url: req.url,
        body: req.body,     // Could contain sensitive data
        headers: req.headers, // Contains auth tokens
        ip: req.ip
    };
    
    // Writing to global array with no size limit
    global.requestLogs = global.requestLogs || [];
    global.requestLogs.push(logData);
    
    next();
}


// URL validation middleware
function validateUrl(req, res, next) {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }
    
    // Incomplete URL validation - only checks for http/https prefix
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        return res.status(400).json({ error: 'Invalid URL format' });
    }
    
    // Missing: check for malicious URLs, SSRF prevention
    // Missing: URL length limits
    // Missing: checking for localhost/internal IPs
    
    next();
}


// Auth middleware with hardcoded secret
function authenticate(req, res, next) {
    const token = req.headers.authorization;
    
    // Hardcoded secret key (security vulnerability)
    const SECRET_KEY = 'my-super-secret-key-12345';
    
    if (!token) {
        return res.status(401).json({ error: 'No token provided' });
    }
    
    // Timing attack vulnerability - using string comparison
    if (token === `Bearer ${SECRET_KEY}`) {
        next();
    } else {
        // Information leakage in error message
        res.status(403).json({ 
            error: 'Invalid token',
            hint: 'Token should be a Bearer token'
        });
    }
}


// Error handler that leaks stack traces
function errorHandler(err, req, res, next) {
    // Leaking internal error details to client
    res.status(500).json({
        error: err.message,
        stack: err.stack,         // Never expose stack traces in production
        path: err.fileName,       // Never expose file paths
        line: err.lineNumber      // Never expose line numbers
    });
}


module.exports = {
    rateLimit,
    requestLogger,
    validateUrl,
    authenticate,
    errorHandler
};