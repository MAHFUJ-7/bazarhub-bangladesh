import { Router } from 'express';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// User profile routes
router.get('/profile', (req, res) => {
  res.json({ success: true, message: 'User profile endpoint' });
});

router.put('/profile', (req, res) => {
  res.json({ success: true, message: 'Update profile endpoint' });
});

export default router;
