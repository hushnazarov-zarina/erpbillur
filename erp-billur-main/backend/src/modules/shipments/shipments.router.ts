import crypto from 'crypto';
import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('box.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT * FROM shipments ORDER BY created_at DESC LIMIT 150
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', requirePermission('box.create'), async (req: AuthRequest, res, next) => {
  try {
    const { truck_info, note, client_id, box_uids } = req.body || {};
    const id = `SHIP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const { rows } = await pool.query(
      `
      INSERT INTO shipments (id, truck_info, note, status, box_uids, client_id, created_by, created_by_name)
      VALUES ($1,$2,$3,'open',$4,$5,$6,$7)
      RETURNING *
    `,
      [
        id,
        truck_info || null,
        note || null,
        Array.isArray(box_uids) ? box_uids : [],
        client_id || null,
        req.user!.id,
        req.user!.full_name || req.user!.username
      ]
    );
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.post('/:id/close', requirePermission('box.update'), async (req: AuthRequest, res, next) => {
  try {
    await pool.query(
      `
      UPDATE shipments SET status = 'closed', closed_at = NOW(), closed_by = $2
      WHERE id = $1 AND status = 'open'
    `,
      [req.params.id, req.user!.id]
    );
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
