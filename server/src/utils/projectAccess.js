import { Project, ProjectTeam, OrganizationMember } from '../models/index.js';
import { ApiError } from './ApiError.js';
import { ROLES } from '../config/constants.js';

const same = (a, b) => a != null && b != null && String(a) === String(b);

/** Loads a project with everything needed to decide who may see or change it. Compares ids as strings (ObjectId.includes() never matches). */
export async function loadProjectAccess(projectId, user) {
  const project = await Project.findById(projectId).lean();
  if (!project) throw ApiError.notFound('Project not found.');
  const team = project.team ? await ProjectTeam.findById(project.team).lean() : null;
  const isAdmin = user.role === ROLES.ADMIN;
  const isLeader = same(team?.leader, user._id);
  const isMember = isLeader || (team?.members || []).some((m) => same(m, user._id));
  const isMentor = same(team?.mentor, user._id) || same(team?.companyReviewer, user._id);
  const isOrgMember =
    user.role === ROLES.ORGANIZATION && project.organization
      ? Boolean(await OrganizationMember.exists({ organization: project.organization, user: user._id, status: 'active' }))
      : false;
  const isPublic = project.verified && project.status === 'completed';
  const canView = isAdmin || isMember || isMentor || isOrgMember || (user.role === ROLES.STUDENT && isPublic);
  return { project, team, isAdmin, isLeader, isMember, isMentor, isOrgMember, isPublic, canView };
}

/** Project ids the user may see (null = unrestricted, i.e. admin). Used to scope list endpoints. */
export async function visibleProjectIds(user) {
  if (user.role === ROLES.ADMIN) return null;
  if (user.role === ROLES.ORGANIZATION) {
    const orgs = await OrganizationMember.find({ user: user._id, status: 'active' }).distinct('organization');
    return Project.find({ organization: { $in: orgs } }).distinct('_id');
  }
  const teamFilter =
    user.role === ROLES.MENTOR
      ? { $or: [{ mentor: user._id }, { companyReviewer: user._id }] }
      : { members: user._id };
  const teams = await ProjectTeam.find(teamFilter).distinct('_id');
  return Project.find({ team: { $in: teams } }).distinct('_id');
}

export function intersectProject(filter, visible, requested) {
  if (visible === null) {
    if (requested) filter.project = requested;
    return filter;
  }
  filter.project = { $in: requested ? visible.filter((id) => same(id, requested)) : visible };
  return filter;
}
