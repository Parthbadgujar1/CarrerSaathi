import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './career.controller.js';
import * as v from './career.validation.js';

const router = Router();
router.use(authenticate);

router.get('/roles', validate({ query: v.recommendSchema }), c.listRoles);
router.post('/roles', authorize(ROLES.ADMIN), validate({ body: v.roleBodySchema }), c.createRole);
router.post('/recommend', validate({ body: v.recommendSchema }), c.recommend);
router.get('/recommendations', validate({ query: v.recommendationQuery }), c.listRecommendations);
router.post('/skill-assess', validate({ body: v.skillAssessSchema }), c.assessSkill);
router.get('/skill-assessments', c.listSkillAssessments);

export default router;
