import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest, NotFound } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

const STAGE_QTY_COL: Record<string, string> = {
  cutting: 'cut_qty',
  printing: 'printed_qty',
  sewing: 'sewn_qty',
  quality: 'qc_passed_qty',
  ironing: 'ironed_qty',
  packing: 'packed_qty',
  boxing: 'boxed_qty',
  shipped: 'shipped_qty'
};

async function bumpOrderItemStageQty(orderItemId: string, stage: string, qty: number) {
  const col = STAGE_QTY_COL[stage];
  if (!col) return;
  await pool.query(`UPDATE order_items SET ${col} = COALESCE(${col}, 0) + $1 WHERE id = $2`, [qty, orderItemId]);
}

router.get('/events', requirePermission('production.read'), async (req, res, next) => {
  try {
    const order_id = req.query.order_id as string | undefined;
    const params: unknown[] = [];
    let sql = `
      SELECT pe.*, w.full_name AS worker_name
      FROM production_events pe
      LEFT JOIN workers w ON w.id = pe.worker_id`;
    if (order_id) {
      params.push(order_id);
      sql += ` WHERE pe.order_id = $${params.length}`;
    }
    sql += ` ORDER BY pe.occurred_at DESC LIMIT 250`;
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/events', requirePermission('production.events.create'), async (req: AuthRequest, res, next) => {
  try {
    const {
      order_id,
      order_item_id,
      from_stage,
      to_stage,
      qty,
      worker_id,
      notes,
      client_event_uuid,
      device_id
    } = req.body || {};
    if (!to_stage) throw BadRequest('to_stage kerak');
    const q = Number(qty);
    if (!Number.isFinite(q) || q < 1) throw BadRequest('qty kerak');

    const stageOk = await pool.query(`SELECT 1 FROM production_stages WHERE id = $1 AND is_active`, [to_stage]);
    if (!stageOk.rows.length) throw BadRequest('Bosqich topilmadi');

    await pool.query('BEGIN');
    try {
      if (client_event_uuid) {
        const ex = await pool.query(`SELECT 1 FROM production_events WHERE client_event_uuid = $1`, [
          client_event_uuid
        ]);
        if (ex.rows.length) {
          await pool.query('COMMIT');
          res.json({ ok: true, duplicate: true });
          return;
        }
      }

      await pool.query(
        `
        INSERT INTO production_events (
          event_type, order_id, order_item_id, from_stage, to_stage, qty,
          worker_id, user_id, device_id, notes, client_event_uuid
        )
        VALUES ('stage_move', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `,
        [
          order_id || null,
          order_item_id || null,
          from_stage || null,
          to_stage,
          q,
          worker_id || null,
          req.user!.id,
          device_id || null,
          notes || null,
          client_event_uuid || null
        ]
      );

      if (order_item_id) await bumpOrderItemStageQty(order_item_id, to_stage, q);

      await pool.query('COMMIT');
      res.json({ ok: true });
    } catch (e) {
      await pool.query('ROLLBACK').catch(() => {});
      throw e;
    }
  } catch (e) { next(e); }
});

router.get('/stages', requirePermission('production.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, name_uz, sort_order FROM production_stages WHERE is_active ORDER BY sort_order`
    );
    res.json(rows);
  } catch (e) { next(e); }
});

export default router;
