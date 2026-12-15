const fs = require('fs');
const html = fs.readFileSync('C:/Users/26761/Documents/deepseek-harness/default-workspace/bencao-yuanjing/index.html', 'utf8');
const js = fs.readFileSync('C:/Users/26761/Documents/deepseek-harness/default-workspace/bencao-yuanjing/assets/js/app.js', 'utf8');
const ids = new Set();
const re1 = /\$\('#([A-Za-z0-9_-]+)'/g;
const re2 = /getElementById\('([A-Za-z0-9_-]+)'\)/g;
let m;
while ((m = re1.exec(js))) ids.add(m[1]);
while ((m = re2.exec(js))) ids.add(m[1]);
const missing = [];
for (const id of ids) {
  if (!html.includes('id="' + id + '"')) missing.push(id);
}
console.log('referenced ids:', ids.size);
console.log('missing:', missing.length ? missing.join(', ') : 'none');
