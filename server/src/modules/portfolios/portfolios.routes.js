import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './portfolios.controller.js';
import * as v from './portfolios.validation.js';

const router = Router();
router.use(authenticate);

// Portfolio entries
router.get('/', optionalAuth, validate({ query: v.portfolioQuery }), c.list);
router.post('/', validate({ body: v.portfolioBodySchema }), c.create);
router.get('/mine', c.mine);
router.get('/user/:userId', optionalAuth, validate({ params: v.idParam }), c.publicForUser);

router.get('/skill-evidence', validate({ query: v.skillEvidenceQuery }), c.listSkillEvidence);
router.get('/:id', optionalAuth, validate({ params: v.idParam }), c.getOne);
router.put('/:id', validate({ params: v.idParam, body: v.portfolioUpdateSchema }), c.update);
router.delete('/:id', validate({ params: v.idParam }), c.remove);

// Skill evidence
router.post('/skill-evidence', validate({ body: v.skillEvidenceBodySchema }), c.createSkillEvidence);
router.put('/skill-evidence/:id', validate({ params: v.idParam, body: v.skillEvidenceBodySchema }), c.updateSkillEvidence);
router.delete('/skill-evidence/:id', validate({ params: v.idParam }), c.removeSkillEvidence);
// Verify skill evidence (mentor/company/admin)
router.post('/skill-evidence/:id/verify', authorize(ROLES.ADMIN, ROLES.MENTOR, ROLES.ORGANIZATION), validate({ params: v.idParam }), c.verifySkillEvidence);

export default router;
