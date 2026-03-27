# QuickLink - URL Shortener

A simple URL shortener service built with Node.js and Express.

## Features

- Shorten long URLs to compact links
- Redirect shortened URLs to original destinations  
- View recent shortened URLs
- Simple and clean web interface

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open http://localhost:3000 in your browser

## API Endpoints

- `POST /api/shorten` - Create a shortened URL
- `GET /api/urls` - Get all shortened URLs
- `GET /:code` - Redirect to original URL

## Tech Stack

- Node.js
- Express.js
- SQLite3
- HTML/CSS/JavaScript

## Development

Run in development mode with auto-reload:
```bash
npm run dev
```

## Testing

Run tests:
```bash
npm test
```