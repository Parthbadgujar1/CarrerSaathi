import { Tag, IndustryUpdate } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listTags(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 50 });
  const filter = {};
  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { aliases: rx }];
  }
  const [items, total] = await Promise.all([
    Tag.find(filter).sort({ category: 1, usageCount: -1, name: 1 }).skip(skip).limit(limit).lean(),
    Tag.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getTag(slug, user) {
  const tag = await Tag.findOne({ slug }).lean();
  if (!tag) throw ApiError.notFound('Tag not found.');
  return tag;
}

export async function createTag(data, user) {
  if (user.role !== ROLES.ADMIN) throw ApiError.forbidden('Only administrators can create tags.');
  const exists = await Tag.exists({ slug: data.slug });
  if (exists) throw ApiError.conflict('A tag with this slug already exists.', 'DUPLICATE_SLUG');
  const nameExists = await Tag.exists({ name: data.name });
  if (nameExists) throw ApiError.conflict('A tag with this name already exists.', 'DUPLICATE_NAME');
  const tag = await Tag.create({ ...data, createdBy: user._id });
  audit({ user }, 'tag.create', { targetType: 'tag', targetId: tag._id });
  return tag;
}

export async function updateTag(slug, data, user) {
  if (user.role !== ROLES.ADMIN) throw ApiError.forbidden('Only administrators can update tags.');
  const tag = await Tag.findOne({ slug });
  if (!tag) throw ApiError.notFound('Tag not found.');
  if (data.slug && data.slug !== tag.slug) {
    const exists = await Tag.exists({ slug: data.slug, _id: { $ne: tag._id } });
    if (exists) throw ApiError.conflict('This slug is already taken.', 'DUPLICATE_SLUG');
  }
  Object.assign(tag, data);
  await tag.save();
  audit({ user }, 'tag.update', { targetType: 'tag', targetId: tag._id });
  return tag;
}

export async function removeTag(slug, user) {
  if (user.role !== ROLES.ADMIN) throw ApiError.forbidden('Only administrators can delete tags.');
  const tag = await Tag.findOne({ slug });
  if (!tag) throw ApiError.notFound('Tag not found.');
  // Check if tag is used anywhere before hard delete.
  const used = await IndustryUpdate.exists({ tags: tag._id });
  if (used) throw ApiError.badRequest('This tag is in use. Merge or deprecate it instead.', 'TAG_IN_USE');
  await tag.deleteOne();
  audit({ user }, 'tag.delete', { targetType: 'tag', targetId: slug, meta: { name: tag.name } });
}

export async function mergeTag(slug, data, actor) {
  if (actor.role !== ROLES.ADMIN) throw ApiError.forbidden('Only administrators can merge tags.');
  const tag = await Tag.findOne({ slug });
  if (!tag) throw ApiError.notFound('Tag not found.');
  const target = await Tag.findById(data.into);
  if (!target) throw ApiError.notFound('Target tag not found.');
  if (String(tag._id) === String(target._id)) throw ApiError.badRequest('Cannot merge a tag into itself.');

  // Move references from this tag to the target.
  await IndustryUpdate.updateMany({ tags: tag._id }, { $addToSet: { tags: target._id }, $pull: { tags: tag._id } });

  tag.status = 'merged';
  tag.mergedInto = target._id;
  await tag.save();

  audit({ user: actor }, 'tag.merge', { targetType: 'tag', targetId: tag._id, meta: { mergedInto: target._id } });
  return { source: tag, target };
}

export async function searchTags(q, limit = 20) {
  if (!q) return [];
  const rx = new RegExp(escapeRegex(q), 'i');
  return Tag.find({ status: 'active', $or: [{ name: rx }, { aliases: rx }] })
    .select('name slug category aliases usageCount')
    .sort({ usageCount: -1, name: 1 })
    .limit(limit)
    .lean();
}
