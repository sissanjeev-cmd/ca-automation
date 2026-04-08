// CA Automation Backend - Express server
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 4000;

// Ensure required directories exist
['uploads', 'outputs'].forEach((d) => {
  const p = path.join(__dirname, d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

app.use(cors());
app.use(express.json());
app.use('/outputs', express.static(path.join(__dirname, 'outputs')));

// Routes
app.use('/upload', require('./routes/upload'));
app.use('/process', require('./routes/process'));

app.get('/', (_req, res) => res.json({ status: 'ok', service: 'ca-automation' }));

app.listen(PORT, () => {
  console.log(`CA Automation backend running on http://localhost:${PORT}`);
});
