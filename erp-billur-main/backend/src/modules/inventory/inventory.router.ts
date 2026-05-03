import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/movements', requirePermission('inventory.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT im.*, wh.name_uz AS warehouse_name,
             m.code AS model_code, cl.code AS color_code, s.code AS size_code
      FROM inventory_movements im
      LEFT JOIN warehouses wh ON wh.id = im.warehouse_id
      LEFT JOIN models m ON m.id = im.model_id
      LEFT JOIN colors cl ON cl.id = im.color_id
      LEFT JOIN sizes s ON s.id = im.size_id
      ORDER BY im.occurred_at DESC
      LIMIT 250
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/movements', requirePermission('inventory.move'), async (req: AuthRequest, res, next) => {
  try {
    const {
      warehouse_id,
      movement_type,
      qty,
      model_id,
      color_id,
      size_id,
      raw_material_id,
      notes,
      reference_type,
      reference_id,
      worker_id,
      from_warehouse,
      to_warehouse
    } = req.body || {};
    if (!warehouse_id || !movement_type) throw BadRequest('warehouse_id va movement_type kerak');
    const q = Number(qty);
    if (!Number.isFinite(q) || q === 0) throw BadRequest('qty kerak');

    const wh = await pool.query(`SELECT 1 FROM warehouses WHERE id = $1 AND is_active`, [warehouse_id]);
    if (!wh.rows.length) throw BadRequest('Ombor topilmadi');

    const { rows } = await pool.query(
      `
      INSERT INTO inventory_movements (
        warehouse_id, movement_type, qty, model_id, color_id, size_id,
        raw_material_id, user_id, worker_id, notes, reference_type, reference_id,
        from_warehouse, to_warehouse
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
      RETURNING *
    `,
      [
        warehouse_id,
        movement_type,
        q,
        model_id || null,
        color_id || null,
        size_id || null,
        raw_material_id || null,
        req.user!.id,
        worker_id || null,
        notes || null,
        reference_type || null,
        reference_id || null,
        from_warehouse || null,
        to_warehouse || null
      ]
    );
    res.json(rows[0]);
  } catch (e) { next(e); }
});

export default router;
