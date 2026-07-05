import { Router } from 'express';
import authRoutes from './authRoutes';
import documentRoutes from './documentRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/documents', documentRoutes);

router.get('/health', (_req, res) => {
  res.status(200).json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

export default router;
