import {
  Organization,
  OrganizationMember,
  OrganizationVerification,
  User,
  IndustryChallenge,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listOrganizations(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = { status: 'active' };
  if (query.type) filter.type = query.type;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { industry: rx }, { description: rx }];
  }
  // Everyone sees public, verified organizations; people also always see the organisations they own or belong to.
  if (!user || user.role !== ROLES.ADMIN) {
    const mineIds = user
      ? [
          ...(await OrganizationMember.find({ user: user._id, status: 'active' }).distinct('organization')),
          ...(await Organization.find({ createdBy: user._id }).distinct('_id')),
        ]
      : [];
    if (query.mine) {
      filter._id = { $in: mineIds };
    } else {
      const visible = { $or: [{ isPublicProfile: true, verificationStatus: 'verified' }, { _id: { $in: mineIds } }] };
      filter.$and = [...(filter.$and || []), visible];
      delete filter.verificationStatus; // a typed filter must not widen visibility
      if (query.verificationStatus) filter.$and.push({ verificationStatus: query.verificationStatus });
    }
  } else if (query.mine) {
    filter.createdBy = user._id;
  }
  const [items, total] = await Promise.all([
    Organization.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Organization.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getOrganization(id, user) {
  const org = await Organization.findById(id).lean();
  if (!org) throw ApiError.notFound('Organization not found.');
  if (!org.isPublicProfile && org.verificationStatus !== 'verified') {
    const isMember = await OrganizationMember.exists({ organization: id, user: user?._id, status: 'active' });
    if (!isMember && user?.role !== ROLES.ADMIN && String(org.createdBy) !== String(user?._id)) {
      throw ApiError.forbidden('This organization profile is not public.');
    }
  }
  return org;
}

export async function createOrganization(data, user) {
  const exists = await Organization.exists({ slug: data.slug });
  if (exists) throw ApiError.conflict('An organization with this slug already exists.', 'DUPLICATE_SLUG');
  const emailExists = data.contactEmail ? await Organization.exists({ contactEmail: data.contactEmail }) : false;
  if (emailExists) throw ApiError.conflict('An organization with this contact email already exists.', 'DUPLICATE_EMAIL');

  const org = await Organization.create({ ...data, createdBy: user._id, owner: user._id });

  // Creator becomes the owner member.
  await OrganizationMember.create({
    organization: org._id,
    user: user._id,
    role: 'owner',
    canPublishChallenges: true,
    canReviewApplications: true,
    canReviewSubmissions: true,
  });

  // (The creator already has the organization or admin role — never rewrite roles here: that used to demote admins.)

  audit({ user, id: 'system' }, 'organization.create', { targetType: 'organization', targetId: org._id });
  return org;
}

export async function updateOrganization(id, data, user) {
  const org = await Organization.findById(id);
  if (!org) throw ApiError.notFound('Organization not found.');
  const isOwner = String(org.createdBy) === String(user._id);
  const member = await OrganizationMember.findOne({ organization: id, user: user._id, status: 'active' });
  const canEdit = isOwner || (member && (member.role === 'owner' || member.role === 'admin'));
  if (user.role !== ROLES.ADMIN && !canEdit) throw ApiError.forbidden('You can only edit organizations you own or admin.');
  if (data.slug && data.slug !== org.slug) {
    const slugExists = await Organization.exists({ slug: data.slug, _id: { $ne: id } });
    if (slugExists) throw ApiError.conflict('This slug is already taken.', 'DUPLICATE_SLUG');
  }
  Object.assign(org, data);
  await org.save();
  audit({ user, id: 'system' }, 'organization.update', { targetType: 'organization', targetId: org._id });
  return org;
}

export async function removeOrganization(id, user) {
  const org = await Organization.findById(id);
  if (!org) throw ApiError.notFound('Organization not found.');
  if (user.role !== ROLES.ADMIN && String(org.createdBy) !== String(user._id)) {
    throw ApiError.forbidden('You can only delete organizations you created.');
  }
  const activeChallenges = await IndustryChallenge.countDocuments({ organization: id, status: { $in: ['open', 'reviewing'] } });
  if (activeChallenges) throw ApiError.badRequest('Close or archive all active challenges before deleting the organization.');
  await org.deleteOne();
  await OrganizationMember.deleteMany({ organization: id });
  audit({ user, id: 'system' }, 'organization.delete', { targetType: 'organization', targetId: id, meta: { name: org.name } });
}

export async function listMembers(organizationId, query) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = { organization: organizationId, status: 'active' };
  const [items, total] = await Promise.all([
    OrganizationMember.find(filter).sort({ role: 1, joinedAt: -1 }).skip(skip).limit(limit).populate('user', 'name email role avatar').lean(),
    OrganizationMember.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function addMember(organizationId, data, actor) {
  const org = await Organization.findById(organizationId);
  if (!org) throw ApiError.notFound('Organization not found.');
  const isOwner = String(org.createdBy) === String(actor._id);
  const member = await OrganizationMember.findOne({ organization: organizationId, user: actor._id, status: 'active' });
  const canManage = actor.role === ROLES.ADMIN || isOwner || (member && (member.role === 'owner' || member.role === 'admin'));
  if (!canManage) throw ApiError.forbidden('You cannot add members to this organization.');
  const user = await User.findById(data.user);
  if (!user) throw ApiError.notFound('User not found.');
  const existing = await OrganizationMember.findOne({ organization: organizationId, user: data.user });
  if (existing) {
    if (existing.status === 'removed') {
      existing.status = 'active';
      existing.role = data.role;
      existing.department = data.department || '';
      existing.canPublishChallenges = data.canPublishChallenges;
      existing.canReviewApplications = data.canReviewApplications;
      existing.canReviewSubmissions = data.canReviewSubmissions;
      await existing.save();
      return existing;
    }
    throw ApiError.conflict('User is already a member of this organization.', 'DUPLICATE_MEMBER');
  }
  const doc = await OrganizationMember.create({
    organization: organizationId,
    user: data.user,
    role: data.role,
    department: data.department,
    canPublishChallenges: data.canPublishChallenges,
    canReviewApplications: data.canReviewApplications,
    canReviewSubmissions: data.canReviewSubmissions,
    invitedBy: actor._id,
  });
  await doc.populate('user', 'name email role avatar');
  notify([data.user], { type: 'info', title: `Joined ${org.name}`, body: `You are now a member of ${org.name}.`, link: `/organizations/${org._id}` });
  audit({ user: actor, id: 'system' }, 'organization.add-member', { targetType: 'organization-member', targetId: doc._id });
  return doc;
}

export async function updateMember(organizationId, userId, data, actor) {
  const member = await OrganizationMember.findOne({ organization: organizationId, user: userId, status: 'active' });
  if (!member) throw ApiError.notFound('Membership not found.');
  const isOwner = String((await Organization.findById(organizationId)).createdBy) === String(actor._id);
  const actorMember = await OrganizationMember.findOne({ organization: organizationId, user: actor._id, status: 'active' });
  const canManage = actor.role === ROLES.ADMIN || isOwner || (actorMember && (actorMember.role === 'owner' || actorMember.role === 'admin'));
  if (!canManage) throw ApiError.forbidden('You cannot manage members of this organization.');
  if (data.role !== undefined) member.role = data.role;
  if (data.department !== undefined) member.department = data.department;
  if (data.canPublishChallenges !== undefined) member.canPublishChallenges = data.canPublishChallenges;
  if (data.canReviewApplications !== undefined) member.canReviewApplications = data.canReviewApplications;
  if (data.canReviewSubmissions !== undefined) member.canReviewSubmissions = data.canReviewSubmissions;
  await member.save();
  await member.populate('user', 'name email role avatar');
  audit({ user: actor, id: 'system' }, 'organization.update-member', { targetType: 'organization-member', targetId: member._id });
  return member;
}

export async function removeMember(organizationId, userId, actor) {
  const member = await OrganizationMember.findOne({ organization: organizationId, user: userId, status: 'active' });
  if (!member) throw ApiError.notFound('Membership not found.');
  const org = await Organization.findById(organizationId);
  const isOwner = String(org.createdBy) === String(actor._id);
  const actorMember = await OrganizationMember.findOne({ organization: organizationId, user: actor._id, status: 'active' });
  const canManage = actor.role === ROLES.ADMIN || isOwner || (actorMember && (actorMember.role === 'owner' || actorMember.role === 'admin'));
  if (!canManage) throw ApiError.forbidden('You cannot remove members from this organization.');
  if (String(userId) === String(org.createdBy) && actor.role !== ROLES.ADMIN) throw ApiError.forbidden('The organization owner cannot be removed by a member.');
  member.status = 'removed';
  await member.save();
  audit({ user: actor, id: 'system' }, 'organization.remove-member', { targetType: 'organization-member', targetId: member._id });
}

export async function submitVerification(organizationId, data, user) {
  const org = await Organization.findById(organizationId);
  if (!org) throw ApiError.notFound('Organization not found.');
  if (String(org.createdBy) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('Only the organization creator can submit verification documents.');
  }
  const existing = await OrganizationVerification.findOne({ organization: organizationId, status: 'pending' });
  if (existing) throw ApiError.conflict('A verification request is already pending.', 'DUPLICATE_VERIFICATION');
  const doc = await OrganizationVerification.create({
    organization: organizationId,
    submittedBy: user._id,
    documentType: data.documentType,
    documentUrl: data.documentUrl,
    status: 'pending',
  });
  audit({ user, id: 'system' }, 'organization.verify-submit', { targetType: 'organization-verification', targetId: doc._id });
  return doc;
}

export async function listVerificationRequests(query, actor) {
  if (actor.role !== ROLES.ADMIN) throw ApiError.forbidden('Admin access required.');
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = {};
  if (query.status) filter.status = query.status;
  const [items, total] = await Promise.all([
    OrganizationVerification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('organization', 'name slug type').populate('submittedBy', 'name email').lean(),
    OrganizationVerification.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function reviewVerification(verificationId, data, actor) {
  if (actor.role !== ROLES.ADMIN) throw ApiError.forbidden('Admin access required.');
  const doc = await OrganizationVerification.findById(verificationId);
  if (!doc) throw ApiError.notFound('Verification request not found.');
  if (doc.status !== 'pending') throw ApiError.badRequest('This verification request has already been processed.');
  doc.status = data.status;
  doc.adminNotes = data.adminNotes;
  doc.reviewedBy = actor._id;
  doc.reviewedAt = new Date();
  await doc.save();

  const org = await Organization.findById(doc.organization);
  if (data.status === 'verified') {
    org.verificationStatus = 'verified';
    org.verifiedAt = new Date();
    org.verifiedBy = actor._id;
    await org.save();
    notify([String(org.createdBy)], { type: 'info', title: 'Organization verified', body: `${org.name} is now a verified organization on CareerSaathi.`, link: `/organizations/${org._id}` });
  } else {
    org.verificationStatus = 'rejected';
    await org.save();
    notify([String(org.createdBy)], { type: 'warn', title: 'Verification not approved', body: `Verification for ${org.name} was not approved. ${data.adminNotes || ''}`, link: `/organizations/${org._id}` });
  }
  audit({ user: actor, id: 'system' }, 'organization.verify-review', { targetType: 'organization-verification', targetId: doc._id });
  return { verification: doc, organization: org };
}

export async function getOrganizationStats(organizationId) {
  const [challenges, members, projects] = await Promise.all([
    IndustryChallenge.countDocuments({ organization: organizationId }),
    OrganizationMember.countDocuments({ organization: organizationId, status: 'active' }),
    // count projects via challenges
    IndustryChallenge.aggregate([
      { $match: { organization: organizationId } },
      { $group: { _id: null, total: { $sum: '$stats.projects' }, completed: { $sum: '$stats.completed' } } },
    ]),
  ]);
  return {
    challenges,
    members,
    projects: projects[0]?.total || 0,
    completed: projects[0]?.completed || 0,
  };
}

export async function searchOrganizations(q, limit = 10) {
  if (!q) return [];
  const rx = new RegExp(escapeRegex(q), 'i');
  return Organization.find({ status: 'active', verificationStatus: 'verified', isPublicProfile: true, $or: [{ name: rx }, { industry: rx }] })
    .select('name slug type industry logo')
    .limit(limit)
    .lean();
}
