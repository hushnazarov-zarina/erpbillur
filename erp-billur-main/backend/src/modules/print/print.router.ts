import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest, NotFound } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('print.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT pj.*, c.name AS client_name
      FROM print_jobs pj
      LEFT JOIN clients c ON c.id = pj.client_id
      ORDER BY pj.created_at DESC
      LIMIT 200
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', requirePermission('print.create'), async (req: AuthRequest, res, next) => {
  try {
    const { client_id, order_id, print_type, design_url, qty, unit_price_uzs, deadline, notes } =
      req.body || {};
    const q = Number(qty);
    if (!Number.isFinite(q) || q < 1) throw BadRequest('qty kerak');

    const { rows } = await pool.query(
      `
      INSERT INTO print_jobs (
        client_id, order_id, print_type, design_url, qty, unit_price_uzs, deadline, notes
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      RETURNING *
    `,
      [
        client_id || null,
        order_id || null,
        print_type || null,
        design_url || null,
        q,
        unit_price_uzs ?? null,
        deadline || null,
        notes || null
      ]
    );
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requirePermission('print.update'), async (req: AuthRequest, res, next) => {
  try {
    const { status, printed_qty, rejected_qty } = req.body || {};
    const r = await pool.query(
      `
      UPDATE print_jobs SET
        status = COALESCE($1, status),
        printed_qty = COALESCE($2, printed_qty),
        rejected_qty = COALESCE($3, rejected_qty)
      WHERE id = $4
    `,
      [status, printed_qty, rejected_qty, req.params.id]
    );
    if (!r.rowCount) throw NotFound();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
