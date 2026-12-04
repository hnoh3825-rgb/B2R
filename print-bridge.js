// تشغيل: node print-bridge.js   (يحتاج Node.js)
// ثم افتح الكاشير من: http://localhost:9101  (يفضّل، يتفادى مشاكل المتصفح)
const http = require('http'), net = require('net'), fs = require('fs'), path = require('path');
const PORT = 9101;

function sendToPrinter(ip, port, buf) {
  return new Promise((resolve, reject) => {
    let failed = false;
    const s = net.connect({ host: ip, port: +port || 9100, timeout: 5000 });
    const fail = msg => { if (failed) return; failed = true; s.destroy(); reject(new Error(msg)); };
    s.on('connect', () => s.write(buf, () => s.end()));
    s.on('timeout', () => fail('انتهت مهلة الاتصال بالطابعة (' + ip + ':' + port + ') - تأكد أن الجهاز والطابعة على نفس الشبكة والـ IP صحيح'));
    s.on('error', e => {
      const hint = { ECONNREFUSED: 'الطابعة رفضت الاتصال - تأكد من المنفذ (غالباً 9100)', EHOSTUNREACH: 'ما أقدر أوصل للطابعة - الجهاز مو على نفس الشبكة أو الـ IP غلط', ENETUNREACH: 'الشبكة غير متاحة', ETIMEDOUT: 'انتهت مهلة الاتصال' }[e.code] || e.message;
      fail('تعذر الاتصال بالطابعة: ' + hint);
    });
    s.on('close', () => { if (!failed) resolve(); });
  });
}

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') return res.end();

  if (req.method === 'GET') {
    if (req.url === '/ping') return res.end('ok');
    const f = path.join(__dirname, 'index.html');
    if (req.url === '/' && fs.existsSync(f)) { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(fs.readFileSync(f)); }
    res.statusCode = 404; return res.end('not found');
  }

  let body = '';
  req.on('data', d => body += d);
  req.on('end', async () => {
    try {
      const { ip, port, data } = JSON.parse(body);
      if (!ip) throw new Error('لم يتم إدخال IP الطابعة');
      // فحص الاتصال فقط بدون طباعة
      if (req.url === '/check') await sendToPrinter(ip, port, Buffer.alloc(0));
      else await sendToPrinter(ip, port, Buffer.from(data, 'base64'));
      console.log(new Date().toLocaleTimeString(), req.url, ip + ':' + (port || 9100), 'OK');
      res.end('ok');
    } catch (e) {
      console.log(new Date().toLocaleTimeString(), req.url, 'ERROR', e.message);
      res.statusCode = 500; res.end(e.message);
    }
  });
}).listen(PORT, () => console.log('Print bridge on http://localhost:' + PORT));
