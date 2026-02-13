import { Router } from 'express';
import { getAlerts, getAlDiaCount } from '../controllers/alert.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);
router.get('/', getAlerts);
router.get('/al-dia', getAlDiaCount);

export default router;
