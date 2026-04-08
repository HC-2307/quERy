# Query-Viz — SQL to Visual Schema Generator

SQL to Visual Schema Generator - Web Technology Project

## What It Does

This tool parses SQL CREATE TABLE statements and generates a visual representation of your database schema. It extracts tables, columns, primary keys, foreign keys, and constraints, then displays them as interactive cards and an ER diagram.

## Tech Stack

- Backend: Node.js, Express, MongoDB
- Frontend: HTML, CSS, JavaScript
- Parsing: Pure JavaScript regex-based SQL parser

## Folder Structure

```
query-viz/
├── backend/
│   ├── server.js       # Main Express server
│   ├── routes.js       # API routes (login, register, parse, history)
│   ├── model.js        # Mongoose schemas (User, SchemaHistory)
│   └── db.js           # MongoDB connection
├── frontend/
│   ├── index.html      # Main app UI
│   ├── login.html      # Authentication page
│   ├── styles.css      # CSS styles
│   ├── app.js          # Main app logic
│   └── components/
│       ├── input.js    # SQL input and file upload
│       ├── visualize.js # Schema rendering and export
│       └── history.js  # Query history management
└── package.json
```

## How to Run

1. Install dependencies: `npm install`
2. Start MongoDB (if using history feature)
3. Run the server: `npm start`
4. Open http://localhost:3000 in your browser

MongoDB connected successfully

Query-Viz Server running at: http://localhost:3000

## API Reference

- POST /api/login - User login
- POST /api/register - User registration
- POST /api/parse - Parse SQL and save to history
- GET /api/history - Get last 10 queries
- DELETE /api/history/:id - Delete a history entry

## Features

- Parse multiple CREATE TABLE statements
- Extract: table names, columns, types, PK, FK, NOT NULL, UNIQUE
- Visual card-based ER diagram (pure CSS — no libraries)
- FK relationship arrows
- Raw JSON output with copy button
- Save history to MongoDB
- Load past queries from history
- Sample SQL presets (3 examples)
- Error handling for empty/invalid SQL

## Future Enhancements (Beyond Syllabus)

- Support for MySQL, PostgreSQL, SQLite dialects
- Drag-and-drop table positioning
- Export as PNG image