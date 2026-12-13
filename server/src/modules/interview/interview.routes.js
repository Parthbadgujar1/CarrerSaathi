import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './interview.controller.js';
import * as v from './interview.validation.js';

const router = Router();
router.use(authenticate);

router.post('/session', validate({ body: v.sessionBodySchema }), c.createSession);
router.post('/questions', validate({ body: v.questionGenSchema }), c.generateQuestions);
router.get('/sessions', validate({ query: v.sessionQuery }), c.listSessions);
router.get('/sessions/:id', validate({ params: v.idParam }), c.getSession);
router.post('/response', validate({ body: v.responseBodySchema }), c.submitResponse);
router.post('/sessions/:id/complete', validate({ params: v.idParam }), c.completeSession);
router.get('/reports', validate({ query: v.sessionQuery }), c.listReports);

export default router;
