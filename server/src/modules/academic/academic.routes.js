import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './academic.controller.js';
import * as v from './academic.validation.js';

const router = Router();
router.use(authenticate);

const staff = authorize(ROLES.ADMIN, ROLES.MENTOR);

// Department / term / subject (institution staff)
router.get('/departments', validate({ query: v.paginationQuery }), c.listDepartments);
router.post('/departments', staff, validate({ body: v.deptBodySchema }), c.createDepartment);
router.get('/terms', validate({ query: v.paginationQuery }), c.listTerms);
router.post('/terms', staff, validate({ body: v.termBodySchema }), c.createTerm);
router.get('/subjects', validate({ query: v.paginationQuery }), c.listSubjects);
router.post('/subjects', staff, validate({ body: v.subjectBodySchema }), c.createSubject);

// Student academic profile
router.get('/profile/me', c.getAcademicProfile);
router.post('/profile/me', authorize(ROLES.STUDENT), validate({ body: v.academicProfileSchema }), c.upsertAcademicProfile);

// Records (faculty/admin)
router.post('/records', staff, validate({ body: v.recordBodySchema }), c.createAcademicRecord);
router.post('/attendance', staff, validate({ body: v.attendanceBodySchema }), c.createAttendance);

// Smart student management (AI query)
router.post('/manage/query', staff, validate({ body: v.querySchema }), c.studentManagement);
router.get('/manage/students', staff, validate({ query: v.paginationQuery }), c.listStudentsForFaculty);
router.get('/me/summary', authorize(ROLES.STUDENT), c.mySummary);
router.get('/manage/stats', staff, c.getDashboardStats);

export default router;
