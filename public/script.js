// Global variables (potential memory leak)
let allUrls = [];
let currentUser = null;

async function shortenUrl() {
    const urlInput = document.getElementById('urlInput');
    const url = urlInput.value.trim();
    
    // Basic validation (missing proper URL validation)
    if (!url) {
        showError('Please enter a URL');
        return;
    }
    
    // No loading state
    try {
        const response = await fetch('/api/shorten', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url: url })
        });
        
        // No error handling for non-200 responses
        const data = await response.json();
        
        if (data.shortUrl) {
            showResult(data.originalUrl, data.shortUrl);
            urlInput.value = '';
            hideError();
        } else {
            showError('Failed to shorten URL');
        }
    } catch (error) {
        // Generic error message (no specific error handling)
        showError('Something went wrong. Please try again.');
    }
}

function showResult(originalUrl, shortUrl) {
    const resultDiv = document.getElementById('result');
    const originalUrlSpan = document.getElementById('originalUrl');
    const shortUrlSpan = document.getElementById('shortUrl');
    
    originalUrlSpan.textContent = originalUrl;
    shortUrlSpan.textContent = shortUrl;
    
    resultDiv.classList.remove('hidden');
}

function copyToClipboard() {
    const shortUrl = document.getElementById('shortUrl').textContent;
    
    // Using deprecated method instead of modern Clipboard API
    const textArea = document.createElement('textarea');
    textArea.value = shortUrl;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    
    // Update button text
    const copyBtn = document.getElementById('copyBtn');
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    
    setTimeout(() => {
        copyBtn.textContent = originalText;
    }, 2000);
}

// Function with potential performance issues
async function loadRecentUrls() {
    try {
        const response = await fetch('/api/urls');
        const urls = await response.json();
        
        // No limit - could load thousands of URLs
        allUrls = urls;
        displayUrls(urls);
        
    } catch (error) {
        showError('Failed to load recent URLs');
    }
}

function displayUrls(urls) {
    const urlList = document.getElementById('urlList');
    
    // Inefficient DOM manipulation
    urlList.innerHTML = '';
    
    urls.forEach(url => {
        const urlDiv = document.createElement('div');
        urlDiv.className = 'url-item';
        
        // Potential XSS vulnerability - no sanitization
        urlDiv.innerHTML = `
            <a href="/${url.short_code}" class="short" target="_blank">
                ${window.location.origin}/${url.short_code}
            </a>
            <div class="original">${url.original_url}</div>
            <div class="date">${new Date(url.created_at).toLocaleDateString()}</div>
        `;
        
        urlList.appendChild(urlDiv);
    });
}

function showError(message) {
    const errorDiv = document.getElementById('error');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

function hideError() {
    const errorDiv = document.getElementById('error');
    errorDiv.classList.add('hidden');
}

// Event listener that could cause memory leaks
document.getElementById('urlInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        shortenUrl();
    }
});

// No cleanup for event listeners
window.addEventListener('beforeunload', function(e) {
    // No cleanup code
});

async function loadUrlStats(code) {
    try {
        const response = await fetch(`/api/stats/${encodeURIComponent(code)}`);
        if (!response.ok) {
            throw new Error('Failed to load URL stats');
        }

        const stats = await response.json();
        alert(`Total clicks: ${stats.totalClicks}`);
    } catch (error) {
        showError('Failed to load URL stats');
    }
}
}