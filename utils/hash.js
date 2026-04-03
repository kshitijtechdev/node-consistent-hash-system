const crypto = require('crypto');

function hash(key) {
  const md5 = crypto.createHash('md5').update(key).digest('hex');
  return parseInt(md5.substring(0, 8), 16);
}

module.exports = { hash };
