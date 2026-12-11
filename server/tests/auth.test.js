const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

describe('Auth API (/api/auth)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it('registers a new user and defaults role to DEVELOPER (prevents privilege escalation)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Developer',
      email: 'alice@devflow.dev',
      password: 'Password123!',
      role: 'ADMIN',
      jobTitle: 'Backend Developer',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe('alice@devflow.dev');
    expect(res.body.user.role).toBe('DEVELOPER');
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.token).toBeTruthy();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('rejects duplicate email registration with 409', async () => {
    await User.create({
      name: 'Existing User',
      email: 'dup@devflow.dev',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@devflow.dev',
      password: 'Password123!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('validates registration fields and returns 400 on invalid input', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it('logs in with valid credentials and fetches /api/auth/me', async () => {
    await User.create({
      name: 'Login User',
      email: 'login@devflow.dev',
      password: 'Password123!',
      role: 'PROJECT_MANAGER',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'login@devflow.dev',
      password: 'Password123!',
    });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.user.role).toBe('PROJECT_MANAGER');
    const token = loginRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe('login@devflow.dev');
  });

  it('rejects invalid credentials with 401', async () => {
    await User.create({
      name: 'Valid User',
      email: 'valid@devflow.dev',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'valid@devflow.dev',
      password: 'WrongPassword!',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  it('clears auth cookie on logout', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
