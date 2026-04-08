const express = require('express');
const router = express.Router();
const { User, SchemaHistory } = require('./model');

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const user = await User.findOne({ username: username.trim() });

    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    if (user.password !== password) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    res.json({
      success: true,
      message: 'Login successful',
      user: { username: user.username, id: user._id }
    });

  } catch (err) {
    res.status(500).json({ error: 'Server error during login.' });
  }
});

router.post('/register', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters.' });
  }

  try {
    const existing = await User.findOne({ username: username.trim() });
    if (existing) {
      return res.status(409).json({ error: 'Username already taken. Choose another.' });
    }

    const newUser = new User({ username: username.trim(), password });
    await newUser.save();

    res.json({ success: true, message: 'Account created! You can now log in.' });

  } catch (err) {
    res.status(500).json({ error: 'Could not create account. Try again.' });
  }
});

function parseSQL(sql) {
  const tables = [];
  sql = sql.replace(/--[^\n]*/g, '');
  sql = sql.replace(/\/\*[\s\S]*?\*\//g, '');

  const createTableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"']?(\w+)[`"']?\s*\(([\s\S]*?)\)\s*;/gi;
  let match;

  while ((match = createTableRegex.exec(sql)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const columns = [], primaryKeys = [], foreignKeys = [];

    splitByComma(body).forEach(line => {
      line = line.trim();
      if (!line) return;
      const upper = line.toUpperCase();

      if (upper.startsWith('PRIMARY KEY')) {
        const pk = line.match(/PRIMARY\s+KEY\s*\(([^)]+)\)/i);
        if (pk) pk[1].split(',').forEach(c => {
          const n = c.trim().replace(/[`"']/g, '');
          if (!primaryKeys.includes(n)) primaryKeys.push(n);
        });
        return;
      }

      if (upper.startsWith('FOREIGN KEY')) {
        const fk = line.match(/FOREIGN\s+KEY\s*\(([^)]+)\)\s+REFERENCES\s+[`"']?(\w+)[`"']?\s*\(([^)]+)\)/i);
        if (fk) foreignKeys.push({
          column: fk[1].trim().replace(/[`"']/g, ''),
          refTable: fk[2].trim(),
          refColumn: fk[3].trim().replace(/[`"']/g, '')
        });
        return;
      }

      if (upper.startsWith('UNIQUE') || upper.startsWith('INDEX') || upper.startsWith('KEY ')) return;

      const col = line.match(/^[`"']?(\w+)[`"']?\s+(\w+(?:\s*\([^)]*\))?)(.*)/i);
      if (col) {
        const rest = col[3].toUpperCase();
        const def = {
          name: col[1], type: col[2].toUpperCase(),
          notNull: rest.includes('NOT NULL'),
          unique: rest.includes('UNIQUE'),
          isPrimaryKey: rest.includes('PRIMARY KEY'),
          defaultVal: null
        };
        const dm = col[3].match(/DEFAULT\s+([^\s,]+)/i);
        if (dm) def.defaultVal = dm[1];
        if (def.isPrimaryKey && !primaryKeys.includes(def.name)) primaryKeys.push(def.name);
        columns.push(def);
      }
    });

    columns.forEach(c => { if (primaryKeys.includes(c.name)) c.isPrimaryKey = true; });
    tables.push({ tableName, columns, primaryKeys, foreignKeys });
  }

  return tables;
}

function splitByComma(str) {
  const parts = [];
  let depth = 0, current = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) { parts.push(current); current = ''; continue; }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

router.post('/parse', async (req, res) => {
  const { sql } = req.body;

  if (!sql || sql.trim() === '') {
    return res.status(400).json({ error: 'SQL input is empty.' });
  }

  const tables = parseSQL(sql);

  if (tables.length === 0) {
    return res.status(400).json({ error: 'No valid CREATE TABLE statements found.' });
  }

  const result = { tables, tableCount: tables.length };

  try {
    await new SchemaHistory({ sqlInput: sql, parsedSchema: result }).save();
  } catch (dbErr) {
    console.warn('DB save skipped:', dbErr.message);
  }

  res.json({ success: true, schema: result });
});

router.get('/history', async (req, res) => {
  try {
    const history = await SchemaHistory.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('sqlInput createdAt parsedSchema');
    res.json({ success: true, history });
  } catch (err) {
    res.status(500).json({ error: 'Could not fetch history.' });
  }
});

router.delete('/history/:id', async (req, res) => {
  try {
    await SchemaHistory.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Could not delete record.' });
  }
});

module.exports = router;