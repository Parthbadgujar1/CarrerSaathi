import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './reviews.controller.js';
import * as v from './reviews.validation.js';

const router = Router();
router.use(authenticate);

// Review list (filtered by role in service)
router.get('/', validate({ query: v.reviewQuery }), c.list);
// Reviews relevant to me (student: my projects; mentor/org: I wrote)
router.get('/mine', c.mine);

router.get('/:id', validate({ params: v.idParam }), c.getOne);
// Mentor / company / admin create reviews
router.post('/', authorize(ROLES.ADMIN, ROLES.MENTOR, ROLES.ORGANIZATION), validate({ body: v.reviewBodySchema }), c.create);
router.put('/:id', validate({ params: v.idParam, body: v.reviewUpdateSchema }), c.update);
router.delete('/:id', validate({ params: v.idParam }), c.remove);

export default router;
