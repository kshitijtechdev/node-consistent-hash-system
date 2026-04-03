const express = require('express');
const axios = require('axios');
const ConsistentRing = require('../hash/ring');

const app = express();
app.use(express.json());

const ring = new ConsistentRing(5); // >3 virtual nodes per requirement
const WORKERS = ['http://127.0.0.1:5001', 'http://127.0.0.1:5002', 'http://127.0.0.1:5003'];

// Register workers in ring
WORKERS.forEach(w => ring.addNode(w));

app.post('/set', async (req, res) => {
  const { key, value } = req.body;
  if (!key || !value) return res.status(400).json({ error: 'Missing key/value' });

  const replicas = ring.getReplicas(key, 3);
  console.log(`\n[Gateway] Setting '${key}' -> mapped to replicas:`, replicas);
  console.log(`[Gateway] Primary node: ${replicas[0]}`);

  let successCount = 0;
  for (const nodeUrl of replicas) {
    try {
      await axios.post(`${nodeUrl}/store`, { key, value }, { timeout: 1000 });
      successCount++;
    } catch (err) {
      console.error(`[Gateway] Failed to set on node ${nodeUrl}`);
    }
  }

  if (successCount > 0) {
    res.json({ message: 'Success', replicas, successCount });
  } else {
    res.status(500).json({ error: 'All replicas failed' });
  }
});

app.get('/get/:key', async (req, res) => {
  const key = req.params.key;
  const replicas = ring.getReplicas(key, 3);
  
  console.log(`\n[Gateway] Getting '${key}' -> Checking replicas:`, replicas);
  console.log(`[Gateway] Primary node: ${replicas[0]}`);

  for (const nodeUrl of replicas) {
    try {
      // 1s max per request timeout
      const response = await axios.get(`${nodeUrl}/get/${key}`, { timeout: 1000 });
      if (response.data) {
        console.log(`[Gateway] Fetched '${key}' from ${nodeUrl}`);
        return res.json({ value: response.data.value, node: nodeUrl, replicas });
      }
    } catch (err) {
      console.error(`[Gateway] Node ${nodeUrl} failed or missing key. Retrying next replica...`);
    }
  }

  res.status(404).json({ error: 'Key not found or all replica nodes failed' });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Gateway running on port ${PORT}`));
