import {
  ProjectSubmission,
  Project,
  ProjectTeam,
  ProjectMilestone,
  User,
  Organization,
  OrganizationMember,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listSubmissions(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.project) filter.project = query.project;
  if (query.milestone) filter.milestone = query.milestone;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  if (user?.role === ROLES.STUDENT && query.forMe === 'true') {
    filter.submittedBy = user._id;
  } else if (user?.role === ROLES.ORGANIZATION) {
    const orgs = await OrganizationMember.find({ user: user._id, status: 'active' }).distinct('organization');
    const projects = await Project.find({ organization: { $in: orgs } }).distinct('_id');
    filter.project = { $in: projects };
  }

  const [items, total] = await Promise.all([
    ProjectSubmission.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('submittedBy', 'name email avatar')
      .populate('project', 'title domain status')
      .populate('milestone', 'title dueAt')
      .lean(),
    ProjectSubmission.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getSubmission(id, user) {
  const submission = await ProjectSubmission.findById(id)
    .populate('project', 'title domain status organization team')
    .populate('submittedBy', 'name email avatar')
    .lean();
  if (!submission) throw ApiError.notFound('Submission not found.');
  const project = await Project.findById(submission.project._id).populate('team', 'members leader').lean();
  const isMember = project.team?.members?.includes(user?._id) || String(project.team?.leader) === String(user?._id);
  if (user?.role === ROLES.STUDENT && String(submission.submittedBy._id) !== String(user._id) && !isMember) {
    throw ApiError.forbidden('You can only view submissions you made or that belong to your team.');
  }
  return submission;
}

export async function createSubmission(data, user) {
  const project = await Project.findById(data.project);
  if (!project) throw ApiError.notFound('Project not found.');
  const team = await ProjectTeam.findById(project.team);
  const isMember = team?.members?.includes(user._id) || String(team?.leader) === String(user._id);
  if (!isMember) throw ApiError.forbidden('Only team members can make submissions.');

  const submission = await ProjectSubmission.create({
    ...data,
    submittedBy: user._id,
    team: team._id,
    submittedAt: data.status === 'submitted' ? new Date() : undefined,
  });
  await Project.updateOne({ _id: data.project }, { $inc: { 'stats.submissions': 1 } });

  // Notify org reviewers
  const reviewers = await OrganizationMember.find({
    organization: project.organization,
    canReviewSubmissions: true,
    status: 'active',
  }).populate('user', '_id').lean();
  notify(
    reviewers.map((r) => r.user._id).filter(Boolean),
    { type: 'opportunity', title: `New project submission`, body: `A submission was made for "${project.title}".`, link: `/organization/projects/${project._id}/submissions` },
  );

  audit({ user }, 'submission.create', { targetType: 'project-submission', targetId: submission._id });
  return submission;
}

export async function updateSubmission(id, data, user) {
  const submission = await ProjectSubmission.findById(id);
  if (!submission) throw ApiError.notFound('Submission not found.');
  if (String(submission.submittedBy) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only edit your own submissions.');
  }
  if (submission.status !== 'draft' && submission.status !== 'revisions-requested') {
    throw ApiError.badRequest('This submission cannot be edited in its current state.');
  }
  Object.assign(submission, data);
  if (data.status === 'submitted') submission.submittedAt = new Date();
  await submission.save();
  audit({ user }, 'submission.update', { targetType: 'project-submission', targetId: submission._id });
  return submission;
}

export async function removeSubmission(id, user) {
  const submission = await ProjectSubmission.findById(id);
  if (!submission) throw ApiError.notFound('Submission not found.');
  if (String(submission.submittedBy) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete your own submissions.');
  }
  await submission.deleteOne();
  audit({ user }, 'submission.delete', { targetType: 'project-submission', targetId: id, meta: { title: submission.title } });
}

export async function reviewSubmission(submissionId, data, user) {
  const submission = await ProjectSubmission.findById(submissionId).populate('project', 'title organization').lean();
  if (!submission) throw ApiError.notFound('Submission not found.');
  const canReview =
    user.role === ROLES.ADMIN ||
    (await canReviewOrgSubmission(submission.project.organization, user));
  if (!canReview) throw ApiError.forbidden('You can only review submissions for organizations you belong to.');
  if (submission.status !== 'submitted' && submission.status !== 'revisions-requested') {
    throw ApiError.badRequest('This submission is not open for review.');
  }

  submission.status = data.status;
  submission.reviewedAt = new Date();
  submission.review = {
    ...submission.review,
    score: data.score,
    feedback: data.feedback,
    reviewedBy: user._id,
    reviewedAt: new Date(),
    rubric: data.rubric,
  };
  await submission.save();

  notify([String(submission.submittedBy)], {
    type: data.status === 'accepted' ? 'info' : 'warn',
    title: `Submission ${data.status}`,
    body: `Your submission "${submission.title}" was ${data.status}. ${data.feedback || ''}`,
    link: `/app/projects/${submission.project._id}`,
  });

  audit({ user }, 'submission.review', { targetType: 'project-submission', targetId: submissionId });
  return submission;
}

export async function mySubmissions(user) {
  const items = await ProjectSubmission.find({ submittedBy: user._id })
    .sort({ createdAt: -1 })
    .populate('project', 'title domain status')
    .lean();
  return items;
}

async function canReviewOrgSubmission(organizationId, user) {
  if (user.role === ROLES.ADMIN) return true;
  const member = await OrganizationMember.findOne({ organization: organizationId, user: user._id, status: 'active' });
  return Boolean(member && (member.role === 'owner' || member.role === 'admin' || member.canReviewSubmissions));
}
