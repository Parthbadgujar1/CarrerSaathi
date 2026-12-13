import {
  IndustryUpdate,
  Tag,
  Roadmap,
  IndustryChallenge,
  User,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listIndustryUpdates(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = { status: 'published' };
  if (query.category) filter.category = query.category;
  if (query.domain) filter.domain = query.domain;
  if (query.featured === 'true') filter.isFeatured = true;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { summary: rx }, { domain: rx }, { whyItMatters: rx }];
  }

  const [items, total] = await Promise.all([
    IndustryUpdate.find(filter)
      .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('tags', 'name slug category')
      .populate('relatedRoadmaps', 'title slug category')
      .populate('relatedChallenges', 'title domain status')
      .lean(),
    IndustryUpdate.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getIndustryUpdate(slug, user) {
  const update = await IndustryUpdate.findOne({ slug })
    .populate('tags', 'name slug category')
    .populate('relatedRoadmaps', 'title slug category')
    .populate('relatedChallenges', 'title domain status')
    .populate('submittedBy', 'name role')
    .lean();
  if (!update) throw ApiError.notFound('Industry update not found.');
  if (update.status !== 'published' && user?.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('This industry update is not published.');
  }
  // Increment view count (best-effort).
  IndustryUpdate.updateOne({ _id: update._id }, { $inc: { 'stats.views': 1 } }).catch(() => {});
  return update;
}

export async function createIndustryUpdate(data, user) {
  const slugExists = await IndustryUpdate.exists({ slug: data.slug });
  if (slugExists) throw ApiError.conflict('An industry update with this slug already exists.', 'DUPLICATE_SLUG');

  const update = await IndustryUpdate.create({ ...data, submittedBy: user._id });
  audit({ user }, 'industry-update.create', { targetType: 'industry-update', targetId: update._id });
  return update;
}

export async function updateIndustryUpdate(slug, data, user) {
  const update = await IndustryUpdate.findOne({ slug });
  if (!update) throw ApiError.notFound('Industry update not found.');
  if (String(update.submittedBy) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only edit industry updates you submitted.');
  }
  if (data.slug && data.slug !== update.slug) {
    const exists = await IndustryUpdate.exists({ slug: data.slug, _id: { $ne: update._id } });
    if (exists) throw ApiError.conflict('This slug is already taken.', 'DUPLICATE_SLUG');
  }
  Object.assign(update, data);
  await update.save();
  audit({ user }, 'industry-update.update', { targetType: 'industry-update', targetId: update._id });
  return update;
}

export async function removeIndustryUpdate(slug, user) {
  const update = await IndustryUpdate.findOne({ slug });
  if (!update) throw ApiError.notFound('Industry update not found.');
  if (String(update.submittedBy) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete industry updates you submitted.');
  }
  await update.deleteOne();
  audit({ user }, 'industry-update.delete', { targetType: 'industry-update', targetId: slug, meta: { title: update.title } });
}

export async function moderateIndustryUpdate(slug, data, actor) {
  if (actor.role !== ROLES.ADMIN) throw ApiError.forbidden('Admin access required.');
  const update = await IndustryUpdate.findOne({ slug });
  if (!update) throw ApiError.notFound('Industry update not found.');
  update.status = data.status;
  update.moderationNotes = data.moderationNotes || '';
  update.reviewedBy = actor._id;
  update.reviewedAt = new Date();
  await update.save();

  if (data.status === 'published') {
    notify([String(update.submittedBy)], {
      type: 'info',
      title: 'Industry update published',
      body: `Your industry insight "${update.title}" is now live on CareerSaathi.`,
      link: `/industry-pulse/${update.slug}`,
    });
  }
  audit({ user: actor }, 'industry-update.moderate', { targetType: 'industry-update', targetId: update._id });
  return update;
}

export async function listForModeration(query, actor) {
  if (actor.role !== ROLES.ADMIN) throw ApiError.forbidden('Admin access required.');
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { summary: rx }];
  }
  const [items, total] = await Promise.all([
    IndustryUpdate.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('submittedBy', 'name email')
      .lean(),
    IndustryUpdate.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function featuredIndustryUpdates(limit = 6) {
  return IndustryUpdate.find({ status: 'published', isFeatured: true })
    .sort({ publishedAt: -1 })
    .limit(limit)
    .select('title slug summary category domain publishedAt isFeatured stats')
    .lean();
}

export async function updateTagUsage(tagId) {
  await Tag.updateOne({ _id: tagId }, { $inc: { usageCount: 1 } }).catch(() => {});
}
