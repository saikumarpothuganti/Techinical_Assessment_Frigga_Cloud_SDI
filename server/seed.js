const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Task = require('./models/Task');
const Issue = require('./models/Issue');
const Activity = require('./models/Activity');
const { ROLES } = require('./utils/constants');

const seedDatabase = async () => {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error(
      'Refusing to run destructive seed script in production without ALLOW_PRODUCTION_SEED=true.'
    );
  }

  await connectDB();

  console.log('Clearing existing DevFlow data...');
  await Promise.all([
    Activity.deleteMany({}),
    Issue.deleteMany({}),
    Task.deleteMany({}),
    Project.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Creating users...');
  const admin = await User.create({
    name: 'Aarav Sharma',
    email: 'admin@devflow.dev',
    password: 'Password123!',
    role: ROLES.ADMIN,
    jobTitle: 'Engineering Director',
    bio: 'Oversees engineering delivery, architecture standards, and team operations.',
    avatarColor: '#4f46e5',
  });

  const pm = await User.create({
    name: 'Priya Nair',
    email: 'pm@devflow.dev',
    password: 'Password123!',
    role: ROLES.PROJECT_MANAGER,
    jobTitle: 'Technical Project Manager',
    bio: 'Coordinates sprints, task velocity, and release milestones.',
    avatarColor: '#0284c7',
  });

  const dev1 = await User.create({
    name: 'Rohan Verma',
    email: 'rohan@devflow.dev',
    password: 'Password123!',
    role: ROLES.DEVELOPER,
    jobTitle: 'Full-Stack Developer',
    bio: 'Focuses on React interfaces, REST APIs, and MongoDB performance.',
    avatarColor: '#059669',
  });

  const dev2 = await User.create({
    name: 'Ananya Iyer',
    email: 'ananya@devflow.dev',
    password: 'Password123!',
    role: ROLES.DEVELOPER,
    jobTitle: 'Backend & QA Engineer',
    bio: 'Builds reliable services, automated test suites, and CI workflows.',
    avatarColor: '#d97706',
  });

  const now = new Date();
  const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  console.log('Creating projects...');
  const cloudPortal = await Project.create({
    name: 'Frigga Cloud Billing Portal',
    description: 'Customer-facing billing analytics, invoice generation, and usage metering dashboard.',
    owner: pm._id,
    members: [
      { user: pm._id, role: ROLES.PROJECT_MANAGER },
      { user: dev1._id, role: ROLES.DEVELOPER },
      { user: dev2._id, role: ROLES.DEVELOPER },
    ],
    status: 'ACTIVE',
    startDate: daysFromNow(-21),
    dueDate: daysFromNow(18),
  });

  const authGateway = await Project.create({
    name: 'Zero-Trust Auth Gateway',
    description: 'Centralized JWT & SSO authentication microservice with rate limiting and audit trails.',
    owner: admin._id,
    members: [
      { user: admin._id, role: ROLES.PROJECT_MANAGER },
      { user: pm._id, role: ROLES.PROJECT_MANAGER },
      { user: dev1._id, role: ROLES.DEVELOPER },
    ],
    status: 'ACTIVE',
    startDate: daysFromNow(-14),
    dueDate: daysFromNow(30),
  });

  const docsHub = await Project.create({
    name: 'Developer Docs Hub',
    description: 'Interactive API reference portal and onboarding playbooks for engineering hires.',
    owner: pm._id,
    members: [
      { user: pm._id, role: ROLES.PROJECT_MANAGER },
      { user: dev2._id, role: ROLES.DEVELOPER },
    ],
    status: 'PLANNING',
    startDate: daysFromNow(-5),
    dueDate: daysFromNow(45),
  });

  console.log('Creating tasks...');
  const createdTasks = await Task.insertMany([
    {
      title: 'Design invoice summary REST endpoint',
      description: 'Aggregate monthly usage charges and expose paginated billing endpoints.',
      project: cloudPortal._id,
      assignedTo: dev2._id,
      createdBy: pm._id,
      priority: 'HIGH',
      status: 'COMPLETED',
      dueDate: daysFromNow(-3),
    },
    {
      title: 'Build responsive billing overview cards',
      description: 'Create KPI summary cards and usage breakdown charts in React + Tailwind.',
      project: cloudPortal._id,
      assignedTo: dev1._id,
      createdBy: pm._id,
      priority: 'HIGH',
      status: 'IN_REVIEW',
      dueDate: daysFromNow(2),
    },
    {
      title: 'Fix CSV export timezone offset bug',
      description: 'Ensure exported billing statements format timestamps in UTC consistently.',
      project: cloudPortal._id,
      assignedTo: dev1._id,
      createdBy: pm._id,
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      dueDate: daysFromNow(-1), // Intentionally overdue to demonstrate overdue KPI
    },
    {
      title: 'Add webhook retry exponential backoff',
      description: 'Implement retry queue with jitter for failed payment notifications.',
      project: cloudPortal._id,
      assignedTo: dev2._id,
      createdBy: pm._id,
      priority: 'MEDIUM',
      status: 'TODO',
      dueDate: daysFromNow(8),
    },
    {
      title: 'Configure Helmet CSP & CORS allowlist',
      description: 'Harden Express middleware headers and restrict origins to verified domains.',
      project: authGateway._id,
      assignedTo: dev1._id,
      createdBy: admin._id,
      priority: 'CRITICAL',
      status: 'COMPLETED',
      dueDate: daysFromNow(-5),
    },
    {
      title: 'Implement refresh token rotation tests',
      description: 'Write Supertest integration tests verifying token invalidation on logout.',
      project: authGateway._id,
      assignedTo: dev1._id,
      createdBy: pm._id,
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      dueDate: daysFromNow(5),
    },
    {
      title: 'Draft OpenAPI schema for v1 endpoints',
      description: 'Document request/response payloads and error codes for public developer docs.',
      project: docsHub._id,
      assignedTo: dev2._id,
      createdBy: pm._id,
      priority: 'LOW',
      status: 'TODO',
      dueDate: daysFromNow(14),
    },
  ]);

  console.log('Creating issues...');
  await Issue.insertMany([
    {
      title: 'Rate limiter triggers prematurely behind reverse proxy',
      description: 'Express trust proxy setting was missing, causing shared client IPs to hit auth rate limit.',
      project: authGateway._id,
      reportedBy: dev1._id,
      assignedTo: dev1._id,
      severity: 'HIGH',
      status: 'RESOLVED',
      resolutionNotes: 'Enabled app.set("trust proxy", 1) in Express configuration.',
    },
    {
      title: 'Invoice PDF download stalls on slow 3G connections',
      description: 'No loading indicator is displayed while streaming large invoice PDFs.',
      project: cloudPortal._id,
      reportedBy: dev2._id,
      assignedTo: dev1._id,
      severity: 'MEDIUM',
      status: 'OPEN',
    },
    {
      title: 'Duplicate email error returns generic 500 on edge case',
      description: 'MongoDB E11000 error should consistently map to HTTP 409 Conflict.',
      project: authGateway._id,
      reportedBy: pm._id,
      assignedTo: dev1._id,
      severity: 'CRITICAL',
      status: 'IN_PROGRESS',
    },
    {
      title: 'Sidebar focus outline clipped on mobile drawer',
      description: 'Keyboard focus ring needs padding inside scrollable navigation list.',
      project: docsHub._id,
      reportedBy: dev2._id,
      assignedTo: dev2._id,
      severity: 'LOW',
      status: 'OPEN',
    },
  ]);

  console.log('Creating activity logs...');
  await Activity.insertMany([
    {
      user: admin._id,
      project: authGateway._id,
      action: 'PROJECT_CREATED',
      entityType: 'PROJECT',
      entityId: authGateway._id,
      description: 'Created project "Zero-Trust Auth Gateway"',
    },
    {
      user: pm._id,
      project: cloudPortal._id,
      action: 'PROJECT_CREATED',
      entityType: 'PROJECT',
      entityId: cloudPortal._id,
      description: 'Created project "Frigga Cloud Billing Portal"',
    },
    {
      user: dev2._id,
      project: cloudPortal._id,
      action: 'TASK_STATUS_CHANGED',
      entityType: 'TASK',
      entityId: createdTasks[0]._id,
      description: 'Moved "Design invoice summary REST endpoint" from IN_REVIEW to COMPLETED',
    },
    {
      user: dev1._id,
      project: authGateway._id,
      action: 'ISSUE_STATUS_CHANGED',
      entityType: 'ISSUE',
      description: 'Marked issue "Rate limiter triggers prematurely behind reverse proxy" as RESOLVED',
    },
    {
      user: pm._id,
      project: cloudPortal._id,
      action: 'TASK_CREATED',
      entityType: 'TASK',
      entityId: createdTasks[2]._id,
      description: 'Created task "Fix CSV export timezone offset bug" in "Frigga Cloud Billing Portal"',
    },
  ]);

  console.log('Seed complete!');
  console.log('Demo Credentials (Password for all: Password123!):');
  console.log('  ADMIN:           admin@devflow.dev');
  console.log('  PROJECT_MANAGER: pm@devflow.dev');
  console.log('  DEVELOPER:       rohan@devflow.dev');
  console.log('  DEVELOPER:       ananya@devflow.dev');

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
