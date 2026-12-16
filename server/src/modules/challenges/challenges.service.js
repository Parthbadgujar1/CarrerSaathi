import {
  IndustryChallenge,
  ChallengeApplication,
  ProjectTeam,
  Project,
  Organization,
  OrganizationMember,
  User,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listChallenges(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = { status: 'open' };
  if (query.type) filter.type = query.type;
  if (query.classification) filter.classification = query.classification;
  if (query.domain) filter.domain = query.domain;
  if (query.difficulty) filter.difficulty = query.difficulty;
  if (query.teamSize) filter.teamSize = query.teamSize;
  if (query.organization) filter.organization = query.organization;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { problemStatement: rx }, { domain: rx }];
  }
  if (query.skill) {
    filter.$or = filter.$or || [];
    filter.$or.push({ requiredSkills: query.skill }, { preferredSkills: query.skill });
  }
  const now = new Date();
  filter.$and = filter.$and || [];
  filter.$and.push({ $or: [{ applyBy: null }, { applyBy: { $gte: now } }] });

  // Students can only apply to challenges from verified organizations.
  if (user?.role === ROLES.STUDENT) {
    filter.organization = {
      $in: await Organization.find({ verificationStatus: 'verified', status: 'active' }).distinct('_id'),
    };
  }

  const [items, total] = await Promise.all([
    IndustryChallenge.find(filter)
      .sort({ isFeatured: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('organization', 'name slug type logo industry verificationStatus')
      .lean(),
    IndustryChallenge.countDocuments(filter),
  ]);

  let myApplication = null;
  if (user) {
    myApplication = await ChallengeApplication.findOne({ challenge: { $in: items.map((i) => i._id) }, applicant: user._id })
      .select('challenge status')
      .lean();
    const appByChallenge = new Map((myApplication ? [myApplication] : []).map((a) => [String(a.challenge), a.status]));
    items.forEach((i) => { i.myApplicationStatus = appByChallenge.get(String(i._id)) || null; });
  }

  return paginated(items, total, { page, limit });
}

export async function getChallenge(id, user) {
  const challenge = await IndustryChallenge.findById(id)
    .populate('organization', 'name slug type logo industry description website contactEmail verificationStatus stats')
    .populate('postedBy', 'name role')
    .lean();
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  if (user?.role === ROLES.STUDENT && challenge.organization?.verificationStatus !== 'verified') {
    throw ApiError.forbidden('This challenge is from an unverified organization.');
  }
  if (user) {
    const app = await ChallengeApplication.findOne({ challenge: id, applicant: user._id }).select('status team reviewNotes').lean();
    challenge.myApplication = app;
  }
  return challenge;
}

export async function createChallenge(data, user) {
  // Verify the user can publish for this organization.
  const organizationId =
    data.organization || (await OrganizationMember.findOne({ user: user._id, status: 'active' }).select('organization').lean())?.organization;
  if (!organizationId) throw ApiError.badRequest('Choose the organization this challenge is for (register one first).');
  data.organization = organizationId;
  const org = await Organization.findById(organizationId);
  if (!org) throw ApiError.notFound('Organization not found.');
  const member = await OrganizationMember.findOne({
    organization: data.organization,
    user: user._id,
    status: 'active',
  });
  const canPublish = user.role === ROLES.ADMIN || String(org.createdBy) === String(user._id) || (member && member.canPublishChallenges);
  if (!canPublish) throw ApiError.forbidden('You are not authorized to publish challenges for this organization.');
  if (org.verificationStatus !== 'verified' && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('Only verified organizations can publish challenges.');
  }

  const slugExists = await IndustryChallenge.exists({ slug: data.slug });
  if (slugExists) throw ApiError.conflict('A challenge with this slug already exists.', 'DUPLICATE_SLUG');

  if (data.maxTeamSize < data.minTeamSize) {
    throw ApiError.badRequest('Max team size must be >= min team size.', [{ field: 'maxTeamSize', message: 'Must be greater than or equal to min team size' }]);
  }

  const challenge = await IndustryChallenge.create({ ...data, postedBy: user._id });
  await Organization.updateOne({ _id: data.organization }, { $inc: { 'stats.challengesPublished': 1 } });
  audit({ user }, 'challenge.create', { targetType: 'challenge', targetId: challenge._id });

  // Notify students in matching tracks
  if (challenge.status === 'open' && challenge.suitableTracks?.length) {
    const students = await User.find({
      role: ROLES.STUDENT,
      status: 'active',
      careerTracks: { $in: challenge.suitableTracks },
    }).select('_id').limit(3000).lean();
    notify(
      students.map((s) => s._id),
      {
        type: 'opportunity',
        title: `New industry challenge: ${challenge.title}`,
        body: `${org.name} posted a ${challenge.type} challenge. Apply by ${challenge.applyBy?.toDateString() || 'soon'}.`,
        link: `/challenges/${challenge._id}`,
      },
    );
  }
  return challenge;
}

export async function updateChallenge(id, data, user) {
  const challenge = await IndustryChallenge.findById(id);
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  const canEdit =
    user.role === ROLES.ADMIN ||
    String(challenge.postedBy) === String(user._id) ||
    (await canManageOrgChallenge(challenge.organization, user));
  if (!canEdit) throw ApiError.forbidden('You can only edit challenges you posted or manage for your organization.');
  if (data.slug && data.slug !== challenge.slug) {
    const exists = await IndustryChallenge.exists({ slug: data.slug, _id: { $ne: id } });
    if (exists) throw ApiError.conflict('This slug is already taken.', 'DUPLICATE_SLUG');
  }
  Object.assign(challenge, data);
  await challenge.save();
  audit({ user }, 'challenge.update', { targetType: 'challenge', targetId: challenge._id });
  return challenge;
}

export async function removeChallenge(id, user) {
  const challenge = await IndustryChallenge.findById(id);
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  const canDelete =
    user.role === ROLES.ADMIN ||
    String(challenge.postedBy) === String(user._id) ||
    (await canManageOrgChallenge(challenge.organization, user));
  if (!canDelete) throw ApiError.forbidden('You can only delete challenges you posted or manage for your organization.');
  const activeApps = await ChallengeApplication.countDocuments({ challenge: id, status: 'accepted' });
  if (activeApps) throw ApiError.badRequest('Close or complete accepted projects before deleting this challenge.');
  await challenge.deleteOne();
  await ChallengeApplication.deleteMany({ challenge: id });
  await Organization.updateOne({ _id: challenge.organization }, { $inc: { 'stats.challengesPublished': -1 } });
  audit({ user }, 'challenge.delete', { targetType: 'challenge', targetId: id, meta: { title: challenge.title } });
}

export async function applyToChallenge(challengeId, data, user) {
  if (user.role !== ROLES.STUDENT) throw ApiError.forbidden('Only students can apply to challenges.');
  const challenge = await IndustryChallenge.findById(challengeId);
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  if (challenge.status !== 'open') throw ApiError.badRequest('This challenge is not accepting applications.');
  const now = new Date();
  if (challenge.applyBy && challenge.applyBy < now) throw ApiError.badRequest('The application deadline has passed.');
  const org = await Organization.findById(challenge.organization);
  if (org.verificationStatus !== 'verified') throw ApiError.forbidden('Applications are only open for verified organizations.');

  const existing = await ChallengeApplication.findOne({ challenge: challengeId, applicant: user._id });
  if (existing) throw ApiError.conflict('You have already applied to this challenge.', 'DUPLICATE_APPLICATION');

  const application = await ChallengeApplication.create({
    challenge: challengeId,
    applicant: user._id,
    ...data,
    status: 'pending',
  });
  await IndustryChallenge.updateOne({ _id: challengeId }, { $inc: { 'stats.applications': 1 } });

  // Notify organization members who can review
  const reviewers = await OrganizationMember.find({
    organization: challenge.organization,
    canReviewApplications: true,
    status: 'active',
  }).populate('user', '_id').lean();
  notify(
    reviewers.map((r) => r.user._id).filter(Boolean),
    { type: 'opportunity', title: `New challenge application`, body: `${user.name} applied to "${challenge.title}".`, link: `/challenges/${challengeId}/applications` },
  );
  audit({ user }, 'challenge.apply', { targetType: 'challenge-application', targetId: application._id });
  return application;
}

export async function listApplications(challengeId, query, user) {
  const challenge = await IndustryChallenge.findById(challengeId);
  if (!challenge) throw ApiError.notFound('Challenge not found.');
  const canView =
    user.role === ROLES.ADMIN ||
    String(challenge.postedBy) === String(user._id) ||
    (await canManageOrgChallenge(challenge.organization, user));
  if (!canView) throw ApiError.forbidden('You can only view applications for challenges you manage.');

  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = { challenge: challengeId };
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    ChallengeApplication.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('applicant', 'name email avatar skills education careerTracks')
      .lean(),
    ChallengeApplication.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function reviewApplication(applicationId, data, user) {
  const application = await ChallengeApplication.findById(applicationId).populate('challenge', 'title organization').lean();
  if (!application) throw ApiError.notFound('Application not found.');
  const challenge = application.challenge;
  const canReview =
    user.role === ROLES.ADMIN ||
    String(challenge.postedBy) === String(user._id) ||
    (await canManageOrgChallenge(challenge.organization, user));
  if (!canReview) throw ApiError.forbidden('You can only review applications for challenges you manage.');
  if (application.status !== 'pending') throw ApiError.badRequest('This application has already been reviewed.');

  application.status = data.status;
  application.reviewedBy = user._id;
  application.reviewedAt = new Date();
  application.reviewNotes = data.reviewNotes || '';
  await application.save();

  if (data.status === 'accepted') {
    await IndustryChallenge.updateOne({ _id: challenge._id }, { $inc: { 'stats.approved': 1 } });
    notify([String(application.applicant)], {
      type: 'info',
      title: 'Challenge application accepted',
      body: `Your application to "${challenge.title}" has been accepted.`,
      link: `/challenges/${application.challenge._id || application.challenge}`,
    });
  } else {
    notify([String(application.applicant)], {
      type: 'info',
      title: 'Challenge application update',
      body: `Your application to "${challenge.title}" was not selected at this time.`,
    });
  }
  audit({ user }, 'challenge.review-application', { targetType: 'challenge-application', targetId: application._id });
  return application;
}

export async function withdrawApplication(challengeId, user) {
  const application = await ChallengeApplication.findOne({ challenge: challengeId, applicant: user._id });
  if (!application) throw ApiError.notFound('Application not found.');
  if (application.status !== 'pending') throw ApiError.badRequest('Only pending applications can be withdrawn.');
  application.status = 'withdrawn';
  await application.save();
  await IndustryChallenge.updateOne({ _id: challengeId }, { $inc: { 'stats.applications': -1 } });
  return application;
}

export async function myApplications(user) {
  const items = await ChallengeApplication.find({ applicant: user._id })
    .sort({ createdAt: -1 })
    .populate('challenge', 'title status domain difficulty classification organization applyBy')
    .populate('challenge.organization', 'name slug logo')
    .lean();
  return items;
}

export async function getChallengeStats(challengeId) {
  const [applications, accepted, teams, projects] = await Promise.all([
    ChallengeApplication.countDocuments({ challenge: challengeId }),
    ChallengeApplication.countDocuments({ challenge: challengeId, status: 'accepted' }),
    ProjectTeam.countDocuments({ challenge: challengeId }),
    Project.countDocuments({ challenge: challengeId }),
  ]);
  return { applications, accepted, teams, projects };
}

async function canManageOrgChallenge(organizationId, user) {
  if (user.role === ROLES.ADMIN) return true;
  const member = await OrganizationMember.findOne({ organization: organizationId, user: user._id, status: 'active' });
  return Boolean(member && (member.role === 'owner' || member.role === 'admin' || member.canPublishChallenges));
}
