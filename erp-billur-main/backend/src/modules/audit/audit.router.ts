import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/logs', requirePermission('audit.read'), async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit || '200'), 10) || 200, 500);
    const { rows } = await pool.query(
      `
      SELECT *
      FROM audit_logs
      ORDER BY at DESC
      LIMIT $1
    `,
      [limit]
    );
    res.json(rows);
  } catch (e) { next(e); }
});

export default router;
