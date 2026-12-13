import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as c from './ai-agents.controller.js';
import * as v from './ai-agents.validation.js';

const router = Router();
router.use(authenticate);

router.get('/agents', c.list);
router.get('/agents/:agent', validate({ params: v.agentParam }), c.getInfo);
router.post('/run', validate({ body: v.runSchema }), c.run);
router.post('/run/parallel', validate({ body: v.parallelSchema }), c.runParallel);

export default router;
