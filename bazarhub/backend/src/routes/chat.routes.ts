import { Router } from 'express';
const router = Router();
router.get('/', (req, res) => res.json({ success: true, message: 'Chat endpoint' }));
export default router;
