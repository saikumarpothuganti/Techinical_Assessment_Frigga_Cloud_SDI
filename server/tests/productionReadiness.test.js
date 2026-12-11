const request = require('supertest');
const path = require('path');
const app = require('../app');
const User = require('../models/User');
const { signToken } = require('../utils/token');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

describe('Production Readiness Checks', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it('returns healthy status from GET /api/health without exposing sensitive fields', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(res.body.mongodbUri).toBeUndefined();
    expect(res.body.jwtSecret).toBeUndefined();
  });

  it('rejects disallowed CORS origins with 403', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-untrusted-site.example.com');

    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('safely handles regex metacharacters in search queries without 500 errors', async () => {
    const user = await User.create({
      name: 'Search Tester',
      email: 'search@test.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });
    const token = signToken(user._id);

    const [projRes, taskRes, issueRes, userRes] = await Promise.all([
      request(app).get('/api/projects?search=[unclosed(').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/tasks?search=.*+?^$').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/issues?search=(bug)').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/users?search=[admin]').set('Authorization', `Bearer ${token}`),
    ]);

    expect(projRes.statusCode).toBe(200);
    expect(taskRes.statusCode).toBe(200);
    expect(issueRes.statusCode).toBe(200);
    expect(userRes.statusCode).toBe(200);
  });

  it('fails fast in production mode when required env variables are missing', () => {
    const envPath = path.resolve(__dirname, '../config/env.js');
    const originalEnv = { ...process.env };

    try {
      jest.resetModules();
      jest.doMock('dotenv', () => ({ config: jest.fn() }));
      process.env.NODE_ENV = 'production';
      delete process.env.MONGODB_URI;
      delete process.env.JWT_SECRET;
      delete process.env.CLIENT_URL;

      expect(() => {
        require(envPath);
      }).toThrow(/Missing required production environment variables/);
    } finally {
      jest.dontMock('dotenv');
      process.env = originalEnv;
      jest.resetModules();
    }
  });
});
