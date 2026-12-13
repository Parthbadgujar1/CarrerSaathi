import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './challenges.controller.js';
import * as v from './challenges.validation.js';

const router = Router();
router.use(authenticate);

const staff = authorize(ROLES.ADMIN, ROLES.ORGANIZATION);

// Public challenge browsing
router.get('/', optionalAuth, validate({ query: v.challengeQuery }), c.list);
router.get('/my-applications', authorize(ROLES.STUDENT), c.myApplications);
router.get('/:id', optionalAuth, validate({ params: v.idParam }), c.getOne);

// ---- Organization / admin management ----
router.post('/', staff, validate({ body: v.challengeBodySchema }), c.create);
router.put('/:id', staff, validate({ params: v.idParam, body: v.challengeBodySchema }), c.update);
router.delete('/:id', staff, validate({ params: v.idParam }), c.remove);

// Applications
router.post('/:id/apply', authorize(ROLES.STUDENT), validate({ params: v.idParam, body: v.applicationBodySchema }), c.apply);
router.get('/:id/applications', staff, validate({ params: v.idParam, query: v.challengeQuery }), c.listApplications);
router.post('/:id/applications/:applicationId/review', staff, validate({ params: v.idParam, body: v.reviewApplicationSchema }), c.reviewApplication);
router.delete('/:id/apply', authorize(ROLES.STUDENT), validate({ params: v.idParam }), c.withdraw);

// Stats
router.get('/:id/stats', optionalAuth, validate({ params: v.idParam }), c.stats);

export default router;
