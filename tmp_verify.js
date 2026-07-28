import http from 'http';

const body = JSON.stringify({
  title: 'Pothole on main road',
  category: 'Pothole',
  severity: 'Medium',
  image: 'data:image/png;base64,' + 'a'.repeat(200),
  latitude: 28.6139,
  longitude: 77.2090
});

const options = {
  hostname: '127.0.0.1',
  port: 4000,
  path: '/api/verify-report',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body)
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log(data);
  });
});

req.on('error', (err) => {
  console.error('ERR', err.message);
});

req.write(body);
req.end();
