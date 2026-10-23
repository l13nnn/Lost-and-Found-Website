const http = require('http');
const app = require('../src/app');
const { generateToken, verifyToken } = require('../src/utils/jwt');

async function runTests() {
  console.log('Starting API & Utility Validation Tests...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`PASS: ${message}`);
      passed++;
    } else {
      console.error(`FAIL: ${message}`);
      failed++;
    }
  }

  try {
    const payload = { id_user: 1, id_role: 1, nama_role: 'admin' };
    const token = generateToken(payload);
    const decoded = verifyToken(token);
    assert(
      decoded.id_user === 1 && decoded.nama_role === 'admin',
      'JWT sign & verify works properly'
    );
  } catch (err) {
    assert(false, `JWT test threw error: ${err.message}`);
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;

  const request = async (path, options = {}) => {
    return new Promise((resolve, reject) => {
      const url = new URL(path, baseUrl);
      const req = http.request(
        url,
        {
          method: options.method || 'GET',
          headers: options.headers || {}
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            try {
              resolve({
                status: res.statusCode,
                body: JSON.parse(data)
              });
            } catch (e) {
              resolve({
                status: res.statusCode,
                rawBody: data
              });
            }
          });
        }
      );
      req.on('error', reject);
      if (options.body) {
        req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
      }
      req.end();
    });
  };

  try {
    const healthRes = await request('/api/health');
    assert(
      healthRes.status === 200 && healthRes.body.success === true,
      'GET /api/health returns 200 OK'
    );

    const rootRes = await request('/');
    assert(
      rootRes.status === 200 && rootRes.body.message.includes('Lost and Found'),
      'GET / returns welcome message'
    );

    const notFoundRes = await request('/api/non-existent-route');
    assert(
      notFoundRes.status === 404 && notFoundRes.body.success === false,
      'GET /api/non-existent-route returns 404 with error message'
    );

    const invalidRegisterRes = await request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { email: 'not-an-email' }
    });
    assert(
      invalidRegisterRes.status === 422 && invalidRegisterRes.body.success === false,
      'POST /api/auth/register validates invalid payload (422 Unprocessable Entity)'
    );

    const unauthorizedRes = await request('/api/auth/me');
    assert(
      unauthorizedRes.status === 401 && unauthorizedRes.body.success === false,
      'GET /api/auth/me rejects unauthenticated request (401 Unauthorized)'
    );

    const adminUnauthorizedRes = await request('/api/admin/users');
    assert(
      adminUnauthorizedRes.status === 401 && adminUnauthorizedRes.body.success === false,
      'GET /api/admin/users rejects unauthenticated request (401 Unauthorized)'
    );
  } catch (err) {
    console.error('Request test error:', err);
    failed++;
  } finally {
    server.close();
  }

  console.log(`\n========================================`);
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();