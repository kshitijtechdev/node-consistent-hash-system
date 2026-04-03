const { hash } = require('../utils/hash');

class ConsistentRing {
  constructor(virtualNodes = 3) {
    this.virtualNodes = virtualNodes;
    this.ring = [];
    this.nodes = new Set();
  }

  addNode(nodeUrl) {
    if (this.nodes.has(nodeUrl)) return;
    this.nodes.add(nodeUrl);
    
    for (let i = 0; i < this.virtualNodes; i++) {
      const vNodeKey = `${nodeUrl}#v${i}`;
      this.ring.push({ hash: hash(vNodeKey), url: nodeUrl });
    }
    
    this.ring.sort((a, b) => a.hash - b.hash);
  }

  getNode(key) {
    if (this.ring.length === 0) return null;
    
    const keyHash = hash(key);
    let left = 0;
    let right = this.ring.length - 1;
    let index = -1;
    
    while (left <= right) {
      let mid = Math.floor((left + right) / 2);
      if (this.ring[mid].hash >= keyHash) {
        index = mid;
        right = mid - 1;
      } else {
        left = mid + 1;
      }
    }
    
    if (index === -1) index = 0;
    return this.ring[index].url;
  }

  getReplicas(key, N = 3) {
    if (this.nodes.size === 0) return [];
    if (this.nodes.size <= N) return Array.from(this.nodes);

    const baseNodeUrl = this.getNode(key);
    const replicas = [baseNodeUrl];
    
    let index = this.ring.findIndex(n => n.hash >= hash(key));
    if (index === -1) index = 0;

    let curr = (index + 1) % this.ring.length;
    while (replicas.length < N) {
      const url = this.ring[curr].url;
      if (!replicas.includes(url)) {
        replicas.push(url);
      }
      curr = (curr + 1) % this.ring.length;
    }
    
    return replicas;
  }
}

module.exports = ConsistentRing;
