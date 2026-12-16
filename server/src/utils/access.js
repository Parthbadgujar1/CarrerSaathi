import { Mentorship } from '../models/index.js';
import { ApiError } from './ApiError.js';
import { ROLES } from '../config/constants.js';

/**
 * Who may see a student's personal data (resume analyses, predictions, interview reports, learning data ...)?
 *   student → only themselves        mentor → students they actively mentor
 *   admin   → everyone               organization (and anyone else) → nobody
 * Centralised so no endpoint can accidentally trust a client-supplied `?student=` id.
 */
export async function menteeIds(mentorId) {
  return Mentorship.find({ mentor: mentorId, status: 'active' }).distinct('student');
}

/** Adds the right `student` condition to a Mongo filter (mutates and returns it). */
export async function scopeToStudents(filter, user, requestedStudent) {
  if (user.role === ROLES.ADMIN) {
    if (requestedStudent) filter.student = requestedStudent;
    return filter;
  }
  if (user.role === ROLES.STUDENT) {
    filter.student = user._id; // a client-supplied id is ignored, never trusted
    return filter;
  }
  if (user.role === ROLES.MENTOR) {
    const ids = (await menteeIds(user._id)).map(String);
    if (requestedStudent) filter.student = ids.includes(String(requestedStudent)) ? requestedStudent : { $in: [] };
    else filter.student = { $in: ids };
    return filter;
  }
  filter.student = { $in: [] };
  return filter;
}

/** Throws unless `user` may act on / read `studentId`'s personal data. */
export async function assertCanAccessStudent(user, studentId) {
  if (!studentId) throw ApiError.badRequest('Student id required.');
  if (user.role === ROLES.ADMIN) return;
  if (String(studentId) === String(user._id)) return;
  if (user.role === ROLES.MENTOR && (await Mentorship.exists({ mentor: user._id, student: studentId, status: 'active' }))) return;
  throw ApiError.forbidden('You do not have access to this student’s data.');
}
