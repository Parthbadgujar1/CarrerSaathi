import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './tags.controller.js';
import * as v from './tags.validation.js';

const router = Router();
router.use(authenticate);

// Public search + list
router.get('/', optionalAuth, validate({ query: v.tagQuery }), c.list);
router.get('/search', optionalAuth, c.search);
router.get('/:slug', optionalAuth, validate({ params: v.slugParam }), c.getOne);

// Admin tag management
router.post('/', authorize(ROLES.ADMIN), validate({ body: v.tagBodySchema }), c.create);
router.put('/:slug', authorize(ROLES.ADMIN), validate({ params: v.slugParam, body: v.tagUpdateSchema }), c.update);
router.delete('/:slug', authorize(ROLES.ADMIN), validate({ params: v.slugParam }), c.remove);
router.post('/:slug/merge', authorize(ROLES.ADMIN), validate({ params: v.slugParam, body: v.tagMergeSchema }), c.merge);

export default router;
