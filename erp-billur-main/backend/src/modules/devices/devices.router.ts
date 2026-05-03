import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('audit.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT d.*, ps.name_uz AS assigned_stage_name
      FROM devices d
      LEFT JOIN production_stages ps ON ps.id = d.assigned_stage
      ORDER BY d.created_at DESC
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.patch('/:id', requirePermission('audit.read'), async (req: AuthRequest, res, next) => {
  try {
    const { is_approved } = req.body || {};
    await pool.query(
      `
      UPDATE devices SET is_approved = COALESCE($1, is_approved), approved_by = $2
      WHERE id = $3
    `,
      [is_approved, req.user!.id, req.params.id]
    );
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
