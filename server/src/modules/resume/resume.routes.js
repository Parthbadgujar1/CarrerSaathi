import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ROLES } from '../../config/constants.js';
import * as c from './resume.controller.js';
import * as v from './resume.validation.js';

const router = Router();
router.use(authenticate);

router.post('/upload', authorize(ROLES.STUDENT), c.upload);
router.get('/documents', authorize(ROLES.STUDENT), c.listDocuments);
router.post('/analyze', validate({ body: v.analyzeSchema }), c.analyze);
router.get('/analyses', validate({ query: v.analysisQuery }), c.listAnalyses);
router.get('/analyses/:id', validate({ params: v.idParam }), c.getAnalysis);

export default router;
