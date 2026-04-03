const express = require('express');

const app = express();
app.use(express.json());

const port = process.argv[2] || 5001;

// In-memory key-value store using an object
const store = {};

app.post('/store', (req, res) => {
  const { key, value } = req.body;
  if (!key || !value) return res.status(400).json({ error: 'Missing key or value' });
  
  store[key] = value;
  console.log(`[Worker ${port}] Stored: ${key} = ${value}`);
  res.json({ success: true, node: port });
});

app.get('/get/:key', (req, res) => {
  const key = req.params.key;
  if (store.hasOwnProperty(key)) {
    console.log(`[Worker ${port}] Retrieved: ${key}`);
    res.json({ value: store[key], node: port });
  } else {
    res.status(404).json({ error: 'Not found' });
  }
});

app.get('/crash', (req, res) => {
  console.log(`[Worker ${port}] CRASHED! (process.exit)`);
  res.json({ status: 'crashed', node: port });
  // Close the process shortly after sending the response to ensure curl succeeds gracefully
  setTimeout(() => {
    process.exit(1);
  }, 100);
});

app.listen(port, () => {
  console.log(`Worker node running on port ${port}`);
});
