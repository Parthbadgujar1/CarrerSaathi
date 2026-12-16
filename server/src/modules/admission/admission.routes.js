import { z } from 'zod';
import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './admission.controller.js';
import * as v from './admission.validation.js';

const router = Router();
router.use(authenticate);

// Public-ish browsing (students)
router.get('/institutions', optionalAuth, validate({ query: v.programmeQuery }), c.listInstitutions);
router.get('/institutions/:id', optionalAuth, validate({ params: v.idParam }), c.getInstitution);
router.get('/programmes', optionalAuth, validate({ query: v.programmeQuery }), c.listProgrammes);

// Admin content management
router.post('/institutions', authorize(ROLES.ADMIN), validate({ body: v.institutionBodySchema }), c.createInstitution);
router.post('/programmes', authorize(ROLES.ADMIN), validate({ body: v.programmeBodySchema }), c.createProgramme);
router.post('/knowledge', authorize(ROLES.ADMIN), validate({ body: v.knowledgeBodySchema }), c.submitKnowledge);
router.get('/knowledge', authorize(ROLES.ADMIN), validate({ query: v.programmeQuery }), c.listKnowledge);
router.post('/knowledge/:id/approve', authorize(ROLES.ADMIN), validate({ params: v.idParam }), c.approveKnowledge);

// Admission chat (AI)
router.post('/chat', validate({ body: v.admissionChatSchema }), c.admissionChat);

// Applications
router.post('/apply', authorize(ROLES.STUDENT), validate({ body: v.applicationBodySchema }), c.apply);
router.get('/my-applications', authorize(ROLES.STUDENT), c.myApplications);
router.post('/applications/:id/review', authorize(ROLES.ADMIN), validate({ params: v.idParam, body: v.applicationStatusSchema }), c.reviewApplication);

export default router;
