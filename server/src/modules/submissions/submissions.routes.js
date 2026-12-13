import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './submissions.controller.js';
import * as v from './submissions.validation.js';

const router = Router();
router.use(authenticate);

// Project-scoped submissions
router.post('/', validate({ body: v.submissionBodySchema }), c.create);
router.get('/', validate({ query: v.submissionQuery }), c.list);
router.get('/mine', c.mine);

router.get('/:id', validate({ params: v.idParam }), c.getOne);
router.put('/:id', validate({ params: v.idParam, body: v.submissionUpdateSchema }), c.update);
router.delete('/:id', validate({ params: v.idParam }), c.remove);

// Review - org members and admins
router.post('/:id/review', authorize(ROLES.ADMIN, ROLES.ORGANIZATION), validate({ params: v.idParam, body: v.reviewSubmissionSchema }), c.review);

export default router;
