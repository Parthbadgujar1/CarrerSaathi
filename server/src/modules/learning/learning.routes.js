import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './learning.controller.js';
import * as v from './learning.validation.js';

const router = Router();
router.use(authenticate);

router.post('/generate', validate({ body: v.generateSchema }), c.generate);
router.get('/', validate({ query: v.listQuery }), c.list);
router.get('/resources', validate({ query: v.resourceQuery }), c.listResources);
router.get('/activities', validate({ query: v.activityQuery }), c.listActivities);
router.get('/:id', validate({ params: v.idParam }), c.getOne);
router.post('/resources', authorize(ROLES.ADMIN), validate({ body: v.resourceBodySchema }), c.createResource);
router.post('/activities', validate({ body: v.activityBodySchema }), c.logActivity);

export default router;
