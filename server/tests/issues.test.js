const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Project = require('../models/Project');
const { signToken } = require('../utils/token');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

describe('Issues, Users & Dashboard API', () => {
  let pmToken;
  let devToken;
  let devUser;
  let project;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const pm = await User.create({
      name: 'PM',
      email: 'pm@issues.dev',
      password: 'Password123!',
      role: 'PROJECT_MANAGER',
    });
    devUser = await User.create({
      name: 'Dev',
      email: 'dev@issues.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });

    project = await Project.create({
      name: 'Tracker App',
      owner: pm._id,
      members: [
        { user: pm._id, role: 'PROJECT_MANAGER' },
        { user: devUser._id, role: 'DEVELOPER' },
      ],
    });

    pmToken = signToken(pm._id);
    devToken = signToken(devUser._id);
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it('allows project member to report and resolve an issue, and updates dashboard stats', async () => {
    const issueRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Session cookie missing on Safari',
        description: 'SameSite attribute needs adjustment in production.',
        project: project._id.toString(),
        severity: 'HIGH',
      });

    expect(issueRes.statusCode).toBe(201);
    const issueId = issueRes.body.issue._id;

    // Dashboard should reflect 1 open issue and 1 project
    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${devToken}`);

    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.stats.totalProjects).toBe(1);
    expect(statsRes.body.stats.openIssues).toBe(1);

    // Resolve issue
    const resolveRes = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        status: 'RESOLVED',
        resolutionNotes: 'Updated cookie SameSite configuration',
      });

    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.body.issue.status).toBe('RESOLVED');

    // PM can delete issue
    const delRes = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${pmToken}`);
    expect(delRes.statusCode).toBe(200);
  });

  it('allows user to update own profile and password securely without escalating role', async () => {
    const roleEscalationRes = await request(app)
      .put(`/api/users/${devUser._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ role: 'ADMIN' });

    expect(roleEscalationRes.statusCode).toBe(403);

    const profileRes = await request(app)
      .put(`/api/users/${devUser._id}`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ name: 'Updated Dev Name', jobTitle: 'Senior React Dev' });

    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.body.user.name).toBe('Updated Dev Name');

    const pwRes = await request(app)
      .patch(`/api/users/${devUser._id}/password`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ currentPassword: 'Password123!', newPassword: 'NewPassword456!' });

    expect(pwRes.statusCode).toBe(200);

    const reloginRes = await request(app).post('/api/auth/login').send({
      email: 'dev@issues.dev',
      password: 'NewPassword456!',
    });
    expect(reloginRes.statusCode).toBe(200);
  });
});
