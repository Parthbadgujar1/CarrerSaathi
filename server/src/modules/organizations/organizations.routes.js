import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './organizations.controller.js';
import * as v from './organizations.validation.js';

const router = Router();
router.use(authenticate);

const staffOrOrg = authorize(ROLES.ADMIN, ROLES.ORGANIZATION);

// Public directory (read-only)
router.get('/', optionalAuth, validate({ query: v.orgQuery }), c.list);
router.get('/search', optionalAuth, validate({ query: v.orgQuery }), c.search);

// Organization detail
router.get('/verification-requests', authorize(ROLES.ADMIN), validate({ query: v.verificationQuery }), c.listVerificationRequests);
router.post('/verification-requests/:id/review', authorize(ROLES.ADMIN), validate({ params: v.idParam, body: v.verificationReviewSchema }), c.reviewVerification);
router.get('/:id', optionalAuth, validate({ params: v.idParam }), c.getOne);

// ---- Organization management (owner / admin / organization role) ----
router.post('/', staffOrOrg, validate({ body: v.orgBodySchema }), c.create);
router.put('/:id', staffOrOrg, validate({ params: v.idParam, body: v.orgBodySchema }), c.update);
router.delete('/:id', staffOrOrg, validate({ params: v.idParam }), c.remove);

// Members
router.get('/:id/members', staffOrOrg, validate({ params: v.idParam, query: v.orgQuery }), c.listMembers);
router.post('/:id/members', staffOrOrg, validate({ params: v.idParam, body: v.memberBodySchema }), c.addMember);
router.put('/:id/members/:userId', staffOrOrg, validate({ params: v.idParam, body: v.memberBodySchema }), c.updateMember);
router.delete('/:id/members/:userId', staffOrOrg, validate({ params: v.idParam }), c.removeMember);

// Verification
router.post('/:id/verification', staffOrOrg, validate({ params: v.idParam, body: v.verificationBodySchema }), c.submitVerification);

// Stats
router.get('/:id/stats', optionalAuth, validate({ params: v.idParam }), c.getStats);

export default router;
