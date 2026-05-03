import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest, NotFound } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('surplus.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT si.*, m.code AS model_code, cl.code AS color_code, s.code AS size_code,
             c.name AS client_name
      FROM surplus_items si
      LEFT JOIN models m ON m.id = si.model_id
      LEFT JOIN colors cl ON cl.id = si.color_id
      LEFT JOIN sizes s ON s.id = si.size_id
      LEFT JOIN clients c ON c.id = si.client_id
      ORDER BY si.created_at DESC
      LIMIT 250
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', requirePermission('surplus.update'), async (req: AuthRequest, res, next) => {
  try {
    const {
      client_id,
      model_id,
      color_id,
      size_id,
      qty,
      reason,
      source_order_id,
      source_item_id,
      notes,
      has_top,
      has_bottom
    } = req.body || {};
    if (!model_id || !color_id || !size_id || qty == null) {
      throw BadRequest('model_id, color_id, size_id, qty kerak');
    }
    const q = Number(qty);
    if (!Number.isFinite(q) || q < 1) throw BadRequest('qty ≥ 1');

    const { rows } = await pool.query(
      `
      INSERT INTO surplus_items (
        client_id, model_id, color_id, size_id, qty, reason,
        source_order_id, source_item_id, notes, has_top, has_bottom
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *
    `,
      [
        client_id || null,
        model_id,
        color_id,
        size_id,
        q,
        reason || null,
        source_order_id || null,
        source_item_id || null,
        notes || null,
        has_top ?? null,
        has_bottom ?? null
      ]
    );
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.patch('/:id', requirePermission('surplus.update'), async (req: AuthRequest, res, next) => {
  try {
    const { status, notes, qty } = req.body || {};
    const r = await pool.query(
      `
      UPDATE surplus_items SET
        status = COALESCE($1, status),
        notes = COALESCE($2, notes),
        qty = COALESCE($3, qty)
      WHERE id = $4
    `,
      [status, notes, qty, req.params.id]
    );
    if (!r.rowCount) throw NotFound();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
