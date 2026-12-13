import {
  MentorReview,
  Project,
  ProjectSubmission,
  User,
  Organization,
  OrganizationMember,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listReviews(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.project) filter.project = query.project;
  if (query.submission) filter.submission = query.submission;
  if (query.reviewerRole) filter.reviewerRole = query.reviewerRole;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ summary: rx }];
  }

  if (user?.role === ROLES.STUDENT && query.forMe === 'true') {
    // Student sees reviews of their projects/submissions.
    const projects = await Project.find({ 'team.members': user._id }).distinct('_id');
    filter.project = { $in: projects };
  } else if (user?.role === ROLES.ORGANIZATION) {
    const orgs = await OrganizationMember.find({ user: user._id, status: 'active' }).distinct('organization');
    const projects = await Project.find({ organization: { $in: orgs } }).distinct('_id');
    filter.project = { $in: projects };
  }

  const [items, total] = await Promise.all([
    MentorReview.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reviewer', 'name role avatar')
      .populate('project', 'title domain status')
      .populate('submission', 'title status')
      .lean(),
    MentorReview.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getReview(id, user) {
  const review = await MentorReview.findById(id)
    .populate('reviewer', 'name role avatar')
    .populate('project', 'title domain status organization')
    .populate('submission', 'title status')
    .lean();
  if (!review) throw ApiError.notFound('Review not found.');
  const project = await Project.findById(review.project._id).populate('team', 'members leader').lean();
  const isMember = project.team?.members?.includes(user?._id) || String(project.team?.leader) === String(user?._id);
  if (user?.role === ROLES.STUDENT && !isMember) throw ApiError.forbidden('You can only view reviews of your own projects.');
  return review;
}

export async function createReview(data, user) {
  const project = await Project.findById(data.project);
  if (!project) throw ApiError.notFound('Project not found.');
  // Only mentors, company reps and admins can create reviews.
  if (![ROLES.ADMIN, ROLES.MENTOR, ROLES.ORGANIZATION].includes(user.role)) {
    throw ApiError.forbidden('Only mentors, company reviewers and admins can create reviews.');
  }

  const maxTotal = data.rubric.reduce((sum, r) => sum + (r.maxScore || 0), 0);
  const totalScore = data.rubric.reduce((sum, r) => sum + (r.score || 0), 0);
  const percentage = maxTotal ? Math.round((totalScore / maxTotal) * 100) : 0;

  let grade = '';
  if (percentage >= 90) grade = 'A+';
  else if (percentage >= 80) grade = 'A';
  else if (percentage >= 70) grade = 'B';
  else if (percentage >= 60) grade = 'C';
  else if (percentage >= 50) grade = 'D';
  else grade = 'F';

  const reviewerRole = user.role === ROLES.ORGANIZATION ? 'company' : user.role === ROLES.MENTOR ? 'mentor' : 'admin';

  const review = await MentorReview.create({
    ...data,
    reviewer: user._id,
    reviewerRole,
    totalScore,
    maxTotalScore: maxTotal,
    percentage,
    grade,
    submittedAt: data.status === 'completed' ? new Date() : undefined,
  });

  // Update the project's overall score if this is the latest completed review.
  if (data.status === 'completed') {
    await Project.updateOne(
      { _id: data.project },
      { $set: { overallScore: percentage, grade, 'stats.reviews': 1 } },
    );
    // Notify project team
    const team = await ProjectTeam.findById(project.team).populate('members', '_id').lean();
    if (team) {
      notify(
        team.members.map((m) => m._id).filter(Boolean),
        { type: 'info', title: `Project review completed`, body: `Your project "${project.title}" received a review (${percentage}%).`, link: `/app/projects/${project._id}` },
      );
    }
  }

  audit({ user }, 'review.create', { targetType: 'mentor-review', targetId: review._id });
  return review;
}

export async function updateReview(id, data, user) {
  const review = await MentorReview.findById(id);
  if (!review) throw ApiError.notFound('Review not found.');
  if (String(review.reviewer) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only edit reviews you wrote.');
  }

  if (data.rubric) {
    const maxTotal = data.rubric.reduce((sum, r) => sum + (r.maxScore || 0), 0);
    const totalScore = data.rubric.reduce((sum, r) => sum + (r.score || 0), 0);
    const percentage = maxTotal ? Math.round((totalScore / maxTotal) * 100) : 0;
    let grade = '';
    if (percentage >= 90) grade = 'A+';
    else if (percentage >= 80) grade = 'A';
    else if (percentage >= 70) grade = 'B';
    else if (percentage >= 60) grade = 'C';
    else if (percentage >= 50) grade = 'D';
    else grade = 'F';
    Object.assign(review, { ...data, totalScore, maxTotalScore: maxTotal, percentage, grade });
  } else {
    Object.assign(review, data);
  }
  if (data.status === 'completed' && !review.submittedAt) review.submittedAt = new Date();
  await review.save();
  audit({ user }, 'review.update', { targetType: 'mentor-review', targetId: review._id });
  return review;
}

export async function removeReview(id, user) {
  const review = await MentorReview.findById(id);
  if (!review) throw ApiError.notFound('Review not found.');
  if (String(review.reviewer) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete reviews you wrote.');
  }
  await review.deleteOne();
  audit({ user }, 'review.delete', { targetType: 'mentor-review', targetId: id, meta: { project: String(review.project) } });
}

export async function myReviews(user) {
  // Reviews received by the user's projects (student) or written by the user (mentor/org/admin).
  if (user.role === ROLES.STUDENT) {
    const projects = await Project.find({ 'team.members': user._id }).distinct('_id');
    return MentorReview.find({ project: { $in: projects } }).sort({ createdAt: -1 }).populate('reviewer', 'name role').populate('project', 'title domain').lean();
  }
  return MentorReview.find({ reviewer: user._id }).sort({ createdAt: -1 }).populate('project', 'title domain').lean();
}
