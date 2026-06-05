import { Router } from 'express';
const router = Router();
router.get('/', (req, res) => res.json({ success: true, message: 'Orders endpoint' }));
export default router;
