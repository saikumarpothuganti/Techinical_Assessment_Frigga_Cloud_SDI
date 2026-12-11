const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const { signToken } = require('../utils/token');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

describe('Projects & Team API (/api/projects)', () => {
  let adminToken;
  let pmToken;
  let devToken;
  let outsiderToken;
  let pmUser;
  let devUser;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@test.dev',
      password: 'Password123!',
      role: 'ADMIN',
    });
    pmUser = await User.create({
      name: 'PM User',
      email: 'pm@test.dev',
      password: 'Password123!',
      role: 'PROJECT_MANAGER',
    });
    devUser = await User.create({
      name: 'Dev User',
      email: 'dev@test.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });
    const outsider = await User.create({
      name: 'Outsider Dev',
      email: 'outsider@test.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });

    adminToken = signToken(admin._id);
    pmToken = signToken(pmUser._id);
    devToken = signToken(devUser._id);
    outsiderToken = signToken(outsider._id);
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it('prevents DEVELOPER from creating a project (403)', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${devToken}`)
      .send({ name: 'Unauthorized Project' });

    expect(res.statusCode).toBe(403);
  });

  it('allows PROJECT_MANAGER to create, update, add/remove members, and blocks unauthorized access', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${pmToken}`)
      .send({
        name: 'Cloud Migration',
        description: 'Migrate services to Kubernetes',
        status: 'ACTIVE',
      });

    expect(createRes.statusCode).toBe(201);
    const projectId = createRes.body.project._id;

    // Add devUser as member
    const addMemberRes = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${pmToken}`)
      .send({ userId: devUser._id.toString(), role: 'DEVELOPER' });

    expect(addMemberRes.statusCode).toBe(200);
    expect(addMemberRes.body.members.length).toBe(2);

    // devUser can view project
    const devViewRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${devToken}`);
    expect(devViewRes.statusCode).toBe(200);

    // outsider cannot view project
    const outsiderRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(outsiderRes.statusCode).toBe(403);

    // admin can view and update project
    const adminUpdateRes = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'COMPLETED' });
    expect(adminUpdateRes.statusCode).toBe(200);
    expect(adminUpdateRes.body.project.status).toBe('COMPLETED');

    // remove devUser
    const removeRes = await request(app)
      .delete(`/api/projects/${projectId}/members/${devUser._id}`)
      .set('Authorization', `Bearer ${pmToken}`);
    expect(removeRes.statusCode).toBe(200);
    expect(removeRes.body.members.length).toBe(1);

    // delete project
    const deleteRes = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${pmToken}`);
    expect(deleteRes.statusCode).toBe(200);
  });
});
