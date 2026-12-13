import { z } from 'zod';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './projects.controller.js';
import * as v from './projects.validation.js';

const router = Router();
router.use(authenticate);

// Challenge-scoped project creation: POST /challenges/:challengeId/projects
router.post('/challenges/:challengeId', authorize(ROLES.STUDENT), validate({ params: v.idParam, body: v.projectBodySchema }), c.create);

// Project list and detail
router.get('/', validate({ query: v.projectQuery }), c.list);
router.get('/:id', validate({ params: v.idParam }), c.getOne);
router.put('/:id', validate({ params: v.idParam, body: v.projectUpdateSchema }), c.update);
router.delete('/:id', validate({ params: v.idParam }), c.remove);

// Milestones
router.post('/:id/milestones', validate({ params: v.idParam, body: v.milestoneBodySchema }), c.createMilestone);
router.get('/:id/milestones', validate({ params: v.idParam }), c.listMilestones);
router.put('/milestones/:milestoneId', validate({ params: z.object({ milestoneId: v.idParam.shape.id }), body: v.milestoneUpdateSchema }), c.updateMilestone);

// Stats
router.get('/:id/stats', validate({ params: v.idParam }), c.stats);

export default router;
