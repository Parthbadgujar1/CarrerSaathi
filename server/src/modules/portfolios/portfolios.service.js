import {
  PortfolioProject,
  SkillEvidence,
  Project,
  User,
  ProjectTeam,
} from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { escapeRegex, getPagination, paginated } from '../../utils/helpers.js';
import { notify } from '../../services/notification.service.js';
import { audit } from '../../services/audit.service.js';
import { ROLES } from '../../config/constants.js';

export async function listPortfolios(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 20 });
  const filter = { isPublic: true };
  if (query.type) filter.type = query.type;
  if (query.verificationLevel) filter.verificationLevel = query.verificationLevel;
  if (query.domain) filter.domain = query.domain;
  if (query.user) filter.user = query.user;
  if (query.skill) filter.skills = query.skill;
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { domain: rx }, { skills: query.skill }];
  }

  // Students can see their own private portfolios too.
  if (user?.role === ROLES.STUDENT && query.forMe === 'true') {
    delete filter.isPublic;
    filter.user = user._id;
  }

  const [items, total] = await Promise.all([
    PortfolioProject.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name avatar headline skills education careerTracks')
      .populate('project', 'title domain status')
      .lean(),
    PortfolioProject.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function getPortfolio(id, user) {
  const portfolio = await PortfolioProject.findById(id)
    .populate('user', 'name avatar headline skills education careerLinks email phone')
    .populate('project', 'title domain status')
    .lean();
  if (!portfolio) throw ApiError.notFound('Portfolio entry not found.');
  if (!portfolio.isPublic && user?.role !== ROLES.ADMIN && String(portfolio.user._id) !== String(user?._id)) {
    throw ApiError.forbidden('This portfolio entry is private.');
  }
  return portfolio;
}

export async function createPortfolio(data, user) {
  // If linking to a CareerSaathi project, verify membership.
  if (data.project) {
    const project = await Project.findById(data.project);
    if (!project) throw ApiError.notFound('Linked project not found.');
    const team = await ProjectTeam.findById(project.team);
    const isMember = (team?.members || []).some((m) => String(m) === String(user._id)) || String(team?.leader) === String(user._id);
    if (!isMember) throw ApiError.forbidden('You can only link projects you are part of.');
  }

  const portfolio = await PortfolioProject.create({ ...data, user: user._id });
  audit({ user }, 'portfolio.create', { targetType: 'portfolio-project', targetId: portfolio._id });
  return portfolio;
}

export async function updatePortfolio(id, data, user) {
  const portfolio = await PortfolioProject.findById(id);
  if (!portfolio) throw ApiError.notFound('Portfolio entry not found.');
  if (String(portfolio.user) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only edit your own portfolio entries.');
  }
  Object.assign(portfolio, data);
  await portfolio.save();
  audit({ user }, 'portfolio.update', { targetType: 'portfolio-project', targetId: portfolio._id });
  return portfolio;
}

export async function removePortfolio(id, user) {
  const portfolio = await PortfolioProject.findById(id);
  if (!portfolio) throw ApiError.notFound('Portfolio entry not found.');
  if (String(portfolio.user) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete your own portfolio entries.');
  }
  await portfolio.deleteOne();
  audit({ user }, 'portfolio.delete', { targetType: 'portfolio-project', targetId: id, meta: { title: portfolio.title } });
}

export async function getMyPortfolio(user) {
  const items = await PortfolioProject.find({ user: user._id }).sort({ createdAt: -1 }).populate('project', 'title domain status verificationLevel').lean();
  return items;
}

export async function getPublicPortfolio(userId, viewer) {
  const items = await PortfolioProject.find({ user: userId, isPublic: true })
    .sort({ createdAt: -1 })
    .populate('project', 'title domain status verificationLevel')
    .lean();
  return items;
}

export async function listSkillEvidence(query, user) {
  const { page, limit, skip } = getPagination(query, { defaultLimit: 30 });
  const filter = {};
  if (query.source) filter.source = query.source;
  if (query.verified === 'true') filter.verified = true;
  if (query.skill) filter.skill = new RegExp(escapeRegex(query.skill), 'i');
  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: rx }, { skill: rx }, { description: rx }];
  }

  // Students see their own evidence; others see only verified public-relevant evidence.
  if (user?.role === ROLES.STUDENT && query.forMe === 'true') {
    filter.user = user._id;
  } else if (user) {
    filter.verified = true;
    filter.user = { $ne: user._id };
  } else {
    filter.verified = true;
  }

  const [items, total] = await Promise.all([
    SkillEvidence.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name avatar skills')
      .populate('tag', 'name slug category')
      .lean(),
    SkillEvidence.countDocuments(filter),
  ]);
  return paginated(items, total, { page, limit });
}

export async function createSkillEvidence(data, user) {
  const evidence = await SkillEvidence.create({ ...data, user: user._id });
  audit({ user }, 'skill-evidence.create', { targetType: 'skill-evidence', targetId: evidence._id });
  return evidence;
}

export async function updateSkillEvidence(id, data, user) {
  const evidence = await SkillEvidence.findById(id);
  if (!evidence) throw ApiError.notFound('Skill evidence not found.');
  if (String(evidence.user) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only edit your own skill evidence.');
  }
  Object.assign(evidence, data);
  await evidence.save();
  audit({ user }, 'skill-evidence.update', { targetType: 'skill-evidence', targetId: evidence._id });
  return evidence;
}

export async function removeSkillEvidence(id, user) {
  const evidence = await SkillEvidence.findById(id);
  if (!evidence) throw ApiError.notFound('Skill evidence not found.');
  if (String(evidence.user) !== String(user._id) && user.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('You can only delete your own skill evidence.');
  }
  await evidence.deleteOne();
  audit({ user }, 'skill-evidence.delete', { targetType: 'skill-evidence', targetId: id });
}

export async function verifySkillEvidence(id, data, user) {
  if (![ROLES.ADMIN, ROLES.MENTOR, ROLES.ORGANIZATION].includes(user.role)) {
    throw ApiError.forbidden('Only mentors, company reviewers and admins can verify skill evidence.');
  }
  const evidence = await SkillEvidence.findById(id);
  if (!evidence) throw ApiError.notFound('Skill evidence not found.');
  evidence.verified = data.verified !== false;
  evidence.verifiedBy = user._id;
  evidence.verifiedAt = new Date();
  evidence.verificationNotes = data.verificationNotes || '';
  await evidence.save();
  audit({ user }, 'skill-evidence.verify', { targetType: 'skill-evidence', targetId: evidence._id });
  return evidence;
}
