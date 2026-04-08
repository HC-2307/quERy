const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const connectDB = require('./db');
const routes = require('./routes');
const path = require('path');

const app = express();
const PORT = 3003 ;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, '../frontend')));

app.use('/api', routes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\nQuery-Viz Server running at: http://localhost:${PORT}`);
    console.log(`API endpoint: http://localhost:${PORT}/api/parse`);
    console.log(`Open the app in your browser at: http://localhost:${PORT}\n`);
  });
});