import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest, NotFound } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/checks', requirePermission('quality.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT qc.*, m.code AS model_code, cl.code AS color_code, s.code AS size_code
      FROM quality_checks qc
      LEFT JOIN order_items oi ON oi.id = qc.order_item_id
      LEFT JOIN models m ON m.id = oi.model_id
      LEFT JOIN colors cl ON cl.id = oi.color_id
      LEFT JOIN sizes s ON s.id = oi.size_id
      ORDER BY qc.created_at DESC
      LIMIT 200
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/checks', requirePermission('quality.create'), async (req: AuthRequest, res, next) => {
  try {
    const {
      order_item_id,
      stage,
      checked_qty,
      passed_qty,
      defect_1st_qty,
      defect_2nd_qty,
      rejected_qty,
      repair_qty,
      surplus_qty,
      worker_id,
      notes
    } = req.body || {};
    if (!order_item_id || !stage || checked_qty == null || passed_qty == null) {
      throw BadRequest('order_item_id, stage, checked_qty, passed_qty kerak');
    }

    const item = await pool.query(`SELECT 1 FROM order_items WHERE id = $1`, [order_item_id]);
    if (!item.rows.length) throw NotFound('Order item');

    const { rows } = await pool.query(
      `
      INSERT INTO quality_checks (
        order_item_id, stage, checked_qty, passed_qty,
        defect_1st_qty, defect_2nd_qty, rejected_qty, repair_qty, surplus_qty,
        worker_id, user_id, notes
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      RETURNING *
    `,
      [
        order_item_id,
        stage,
        checked_qty,
        passed_qty,
        defect_1st_qty ?? 0,
        defect_2nd_qty ?? 0,
        rejected_qty ?? 0,
        repair_qty ?? 0,
        surplus_qty ?? 0,
        worker_id || null,
        req.user!.id,
        notes || null
      ]
    );
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.patch('/checks/:id', requirePermission('quality.update'), async (req: AuthRequest, res, next) => {
  try {
    const { notes, passed_qty, rejected_qty } = req.body || {};
    const r = await pool.query(
      `
      UPDATE quality_checks SET
        notes = COALESCE($1, notes),
        passed_qty = COALESCE($2, passed_qty),
        rejected_qty = COALESCE($3, rejected_qty)
      WHERE id = $4
    `,
      [notes, passed_qty, rejected_qty, req.params.id]
    );
    if (!r.rowCount) throw NotFound();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
