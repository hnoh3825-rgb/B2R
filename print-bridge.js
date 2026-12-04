// تشغيل: node print-bridge.js   (يحتاج Node.js)
const http = require('http'), net = require('net');
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') return res.end();
  let body = '';
  req.on('data', d => body += d);
  req.on('end', () => {
    try {
      const { ip, port, data } = JSON.parse(body);
      const s = net.connect({ host: ip, port: port || 9100, timeout: 5000 }, () => s.end(Buffer.from(data, 'base64')));
      s.on('close', () => res.end('ok'));
      s.on('timeout', () => { s.destroy(); res.statusCode = 500; res.end('انتهت مهلة الاتصال بالطابعة'); });
      s.on('error', e => { res.statusCode = 500; res.end('تعذر الاتصال بالطابعة: ' + e.message); });
    } catch (e) { res.statusCode = 400; res.end('bad request'); }
  });
}).listen(9101, () => console.log('Print bridge on http://localhost:9101'));
