import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './performance.controller.js';
import * as v from './performance.validation.js';

const router = Router();
router.use(authenticate);

router.post('/predict', validate({ body: v.predictSchema }), c.predict);
router.get('/', validate({ query: v.predictionQuery }), c.list);
router.get('/my-latest', c.myLatest);

export default router;
