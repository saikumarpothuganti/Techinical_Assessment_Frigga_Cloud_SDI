const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const Project = require('../models/Project');
const { signToken } = require('../utils/token');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');

describe('Tasks API (/api/tasks)', () => {
  let pmToken;
  let devToken;
  let otherDevToken;
  let devUser;
  let otherDev;
  let project;

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    const pm = await User.create({
      name: 'PM',
      email: 'pm@tasks.dev',
      password: 'Password123!',
      role: 'PROJECT_MANAGER',
    });
    devUser = await User.create({
      name: 'Dev 1',
      email: 'dev1@tasks.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });
    otherDev = await User.create({
      name: 'Dev 2',
      email: 'dev2@tasks.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });

    project = await Project.create({
      name: 'API Platform',
      owner: pm._id,
      members: [
        { user: pm._id, role: 'PROJECT_MANAGER' },
        { user: devUser._id, role: 'DEVELOPER' },
        { user: otherDev._id, role: 'DEVELOPER' },
      ],
    });

    pmToken = signToken(pm._id);
    devToken = signToken(devUser._id);
    otherDevToken = signToken(otherDev._id);
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  it('creates a task, enforces role permissions on edit/status/delete', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${pmToken}`)
      .send({
        title: 'Build Kanban drag-drop',
        description: 'Implement column status updates',
        project: project._id.toString(),
        assignedTo: devUser._id.toString(),
        priority: 'HIGH',
      });

    expect(createRes.statusCode).toBe(201);
    const taskId = createRes.body.task._id;
    const statusRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ status: 'IN_PROGRESS' });

    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.body.task.status).toBe('IN_PROGRESS');

    // Other developer (not assigned) cannot move status (403)
    const forbiddenStatusRes = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set('Authorization', `Bearer ${otherDevToken}`)
      .send({ status: 'COMPLETED' });

    expect(forbiddenStatusRes.statusCode).toBe(403);

    // Developer cannot delete task (403)
    const devDeleteRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${devToken}`);

    expect(devDeleteRes.statusCode).toBe(403);

    // PM can update & delete task
    const pmUpdateRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${pmToken}`)
      .send({ priority: 'CRITICAL' });

    expect(pmUpdateRes.statusCode).toBe(200);
    expect(pmUpdateRes.body.task.priority).toBe('CRITICAL');

    const pmDeleteRes = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${pmToken}`);

    expect(pmDeleteRes.statusCode).toBe(200);
  });

  it('developer member can create tasks', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Develop feature X',
        description: 'Implement new feature',
        project: project._id.toString(),
        assignedTo: devUser._id.toString(),
        priority: 'MEDIUM',
      });

    expect(createRes.statusCode).toBe(201);
    const taskId = createRes.body.task._id;
  });

  it('non-member cannot create tasks', async () => {
    const nonMember = await User.create({
      name: 'Outsider',
      email: 'outsider@tasks.dev',
      password: 'Password123!',
      role: 'DEVELOPER',
    });
    const nonMemberToken = signToken(nonMember._id);
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${nonMemberToken}`)
      .send({
        title: 'Unauthorized task',
        description: 'Should be rejected',
        project: project._id.toString(),
        assignedTo: devUser._id.toString(),
        priority: 'MEDIUM',
      });

    expect(createRes.statusCode).toBe(403);
  });
});
