const fs = require('fs');
const path = require('path');

const iconDir = path.join(__dirname, 'assets', 'images', 'icon');
const files = fs.readdirSync(iconDir);

const pngFiles = files.filter(f => f.endsWith('.png') && !f.includes('@'));

let htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>List Icons</title>
  <style>
    body {
      font-family: sans-serif;
      background-color: #f8fafc;
      padding: 20px;
    }
    h1 {
      color: #0f172a;
      text-align: center;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 20px;
      margin-top: 30px;
    }
    .card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 15px;
      text-align: center;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .card img {
      max-width: 60px;
      max-height: 60px;
      margin-bottom: 10px;
      background-color: #f1f5f9;
      padding: 10px;
      border-radius: 4px;
    }
    .name {
      font-size: 12px;
      color: #475569;
      word-break: break-all;
    }
  </style>
</head>
<body>
  <h1>Icon Assets Gallery</h1>
  <div class="grid">
`;

pngFiles.forEach(file => {
  htmlContent += `
    <div class="card">
      <img src="assets/images/icon/${file}" alt="${file}">
      <div class="name">${file}</div>
    </div>
  `;
});

htmlContent += `
  </div>
</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, 'gallery.html'), htmlContent);
console.log('Gallery HTML generated successfully: gallery.html');
