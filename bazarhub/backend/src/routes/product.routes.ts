import { Router } from 'express';

const router = Router();

// Product routes placeholder
router.get('/', (req, res) => {
  res.json({ success: true, message: 'Products endpoint' });
});

export default router;
