import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './industry-pulse.controller.js';
import * as v from './industry-pulse.validation.js';

const router = Router();
router.use(authenticate);

// Public (published) industry pulse
router.get('/', optionalAuth, validate({ query: v.pulseQuery }), c.list);
router.get('/featured', optionalAuth, c.featured);
router.get('/:slug', optionalAuth, validate({ params: v.slugParam }), c.getOne);

// Create (any authenticated user can submit; admin moderates)
router.post('/', validate({ body: v.pulseBodySchema }), c.create);

// Update / delete own
router.put('/:slug', validate({ params: v.slugParam, body: v.pulseUpdateSchema }), c.update);
router.delete('/:slug', validate({ params: v.slugParam }), c.remove);

// Moderation (admin only)
router.get('/moderation', authorize(ROLES.ADMIN), validate({ query: v.pulseQuery }), c.forModeration);
router.post('/:slug/moderate', authorize(ROLES.ADMIN), validate({ params: v.slugParam, body: v.pulseModerateSchema }), c.moderate);

export default router;
