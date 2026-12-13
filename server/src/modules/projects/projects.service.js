import {
  Project,
  ProjectTeam,
  ProjectMilestone,
  ProjectSubmission,
  IndustryChallenge,
  ChallengeApplication,
  Organization,
  OrganizationMember,
  User,
  PortfolioProject,
  MentorReview,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES, PROJECT_STATUS } from '../../config/constants.js';

export async function listProjects(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.domain) filter.domain = query.domain;
  if (query.organization) filter.organization = query.organization;
  if (query.challenge) filter.challenge = query.challenge;
  if (query.verified === 'true') filter.verified = true;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { domain: rx }];
  }

  // Students see only their own team's projects + verified public projects.
  if (user?.role === ROLES.STUDENT) {
    const teams = await ProjectTeam.find({ members: user._id }).distinct('_id');
    filter.$or = filter.$or || [];
    filter.$or.push({ team: { $in: teams } });
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [{ verified: true, status: 'completed' }, { team: { $in: teams } }],
    });
  } else if (user?.role === ROLES.ORGANIZATION && query.forMe === 'true') {
    const orgs = await OrganizationMember.find({ user: user._id, status: 'active' }).distinct('organization');
    filter.organization = { $in: orgs };
  }

  const [items, total] = await Promise.all([
    Project.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('team', 'name leader members')
      .populate('organization', 'name slug logo')
      .populate('challenge', 'title domain classification')
      .lean(),
    Project.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getProject(id, user) {
  const project = await Project.findById(id)
    .populate('team', 'name leader members mentor companyReviewer')
    .populate('organization', 'name slug logo industry website')
    .populate('challenge', 'title domain classification applyBy')
    .lean();
  if (!project) throw ApiError.notFound('Project not found.');

  const isMember = project.team?.members?.some((m) => String(m._id || m) === String(user?._id)) || String(project.team?.leader) === String(user?._id);
  const canViewOrg =
    user?.role === ROLES.ADMIN ||
    String(project.organization?._id) === String((await OrganizationMember.findOne({ user: user?._id, status: 'active' })?.organization)) ||
    user?.role === ROLES.ORGANIZATION;

  if (user?.role === ROLES.STUDENT && !isMember && !(project.verified && project.status === 'completed')) {
    throw ApiError.forbidden('You can only view projects you are part of or verified completed projects.');
  }
  return { project, isMember: Boolean(isMember), canViewOrg: Boolean(canViewOrg) };
}

export async function createProject(challengeId, data, user) {
  const challenge = await IndustryChallenge.findById(challengeId);
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  if (challenge.status !== 'open' && challenge.status !== 'reviewing') throw ApiError.badRequest('This challenge is not accepting projects.');

  // The user must have an accepted application.
  const application = await ChallengeApplication.findOne({ challenge: challengeId, applicant: user._id, status: 'accepted' });
  if (!application) throw ApiError.forbidden('You must have an accepted application to create a project for this challenge.');

  // Team check: user must be leader or member of an approved team for this challenge.
  const team = await ProjectTeam.findOne({ challenge: challengeId, members: user._id, status: { $in: ['approved', 'active'] } });
  if (!team) throw ApiError.forbidden('You must be part of an approved team for this challenge.');

  const existing = await Project.exists({ team: team._id });
  if (existing) throw ApiError.conflict('A project already exists for this team.', 'DUPLICATE_PROJECT');

  const org = await Organization.findById(challenge.organization);
  const project = await Project.create({
    ...data,
    challenge: challengeId,
    team: team._id,
    organization: challenge.organization,
  });

  // Link the application to the project.
  application.project = project._id;
  await application.save();

  // Link team to project.
  team.project = project._id;
  team.status = 'active';
  await team.save();

  await IndustryChallenge.updateOne({ _id: challengeId }, { $inc: { 'stats.projects': 1 } });

  // Notify mentors/reviewers
  const reviewers = await OrganizationMember.find({
    organization: challenge.organization,
    canReviewSubmissions: true,
    status: 'active',
  }).populate('user', '_id').lean();
  notify(
    reviewers.map((r) => r.user._id).filter(Boolean),
    { type: 'info', title: `New project started`, body: `A team started work on "${challenge.title}".`, link: `/organization/${org.slug}/projects/${project._id}` },
  );

  audit({ user }, 'project.create', { targetType: 'project', targetId: project._id });
  return project;
}

export async function updateProject(id, data, user) {
  const project = await Project.findById(id);
  if (!project) throw ApiError.notFound('Project not found.');
  const team = await ProjectTeam.findById(project.team);
  const isLeader = String(team?.leader) === String(user._id);
  const isMember = team?.members?.includes(user._id);
  const canEdit = user.role === ROLES.ADMIN || isLeader || (isMember && user.role === ROLES.ORGANIZATION);
  if (!canEdit) throw ApiError.forbidden('You can only edit projects you lead or belong to.');
  Object.assign(project, data);
  await project.save();
  audit({ user }, 'project.update', { targetType: 'project', targetId: project._id });
  return project;
}

export async function removeProject(id, user) {
  const project = await Project.findById(id);
  if (!project) throw ApiError.notFound('Project not found.');
  const team = await ProjectTeam.findById(project.team);
  const canDelete = user.role === ROLES.ADMIN || String(team?.leader) === String(user._id);
  if (!canDelete) throw ApiError.forbidden('Only the project leader or an admin can delete a project.');
  await project.deleteOne();
  await ProjectMilestone.deleteMany({ project: id });
  audit({ user }, 'project.delete', { targetType: 'project', targetId: id, meta: { title: project.title } });
}

export async function createMilestone(projectId, data, user) {
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound('Project not found.');
  const team = await ProjectTeam.findById(project.team);
  const canEdit = user.role === ROLES.ADMIN || String(team?.leader) === String(user._id);
  if (!canEdit) throw ApiError.forbidden('Only the project leader can add milestones.');
  const milestone = await ProjectMilestone.create({ ...data, project: projectId });
  await Project.updateOne({ _id: projectId }, { $inc: { 'stats.milestones': 1 } });
  audit({ user }, 'project.milestone-create', { targetType: 'project-milestone', targetId: milestone._id });
  return milestone;
}

export async function updateMilestone(milestoneId, data, user) {
  const milestone = await ProjectMilestone.findById(milestoneId);
  if (!milestone) throw ApiError.notFound('Milestone not found.');
  const project = await Project.findById(milestone.project);
  const team = await ProjectTeam.findById(project.team);
  const canEdit = user.role === ROLES.ADMIN || String(team?.leader) === String(user._id) || String(data.assignedTo) === String(user._id);
  if (!canEdit) throw ApiError.forbidden('You cannot update this milestone.');
  Object.assign(milestone, data);
  if (data.status === 'completed' && !milestone.completedAt) milestone.completedAt = new Date();
  if (data.status !== 'completed') milestone.completedAt = undefined;
  await milestone.save();

  // Recompute project milestone completion stats.
  const total = await ProjectMilestone.countDocuments({ project: milestone.project });
  const done = await ProjectMilestone.countDocuments({ project: milestone.project, status: 'completed' });
  await Project.updateOne({ _id: milestone.project }, { $set: { 'stats.milestonesCompleted': done } });
  audit({ user }, 'project.milestone-update', { targetType: 'project-milestone', targetId: milestone._id });
  return milestone;
}

export async function listMilestones(projectId, user) {
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound('Project not found.');
  const isMember = await ProjectTeam.exists({ _id: project.team, members: user._id }) || String((await ProjectTeam.findById(project.team)).leader) === String(user._id);
  if (user.role !== ROLES.ADMIN && user.role !== ROLES.ORGANIZATION && !isMember) throw ApiError.forbidden();
  return ProjectMilestone.find({ project: projectId }).sort({ order: 1, createdAt: 1 }).lean();
}

export async function getProjectStats(projectId) {
  const [submissions, reviews, milestones, completedMilestones] = await Promise.all([
    ProjectSubmission.countDocuments({ project: projectId }),
    MentorReview.countDocuments({ project: projectId }),
    ProjectMilestone.countDocuments({ project: projectId }),
    ProjectMilestone.countDocuments({ project: projectId, status: 'completed' }),
  ]);
  return { submissions, reviews, milestones, completedMilestones };
}

async function canManageOrgProject(organizationId, user) {
  if (user.role === ROLES.ADMIN) return true;
  const member = await OrganizationMember.findOne({ organization: organizationId, user: user._id, status: 'active' });
  return Boolean(member && (member.role === 'owner' || member.role === 'admin' || member.canReviewSubmissions));
}
