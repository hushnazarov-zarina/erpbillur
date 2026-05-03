import crypto from 'crypto';
import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest, Conflict } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('box.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT * FROM boxes ORDER BY created_at DESC LIMIT 200
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', requirePermission('box.create'), async (req: AuthRequest, res, next) => {
  try {
    const { zakaz, box_num, order_id, type, kg, model, color, sizes, items } = req.body || {};
    if (!zakaz || !box_num) throw BadRequest('zakaz va box_num kerak');
    const uid = crypto.randomUUID();
    const boxType = type === 'mix' ? 'mix' : 'simple';

    try {
      const { rows } = await pool.query(
        `
        INSERT INTO boxes (
          uid, box_num, zakaz, order_id, type, kg, status,
          model, color, sizes, items,
          created_by, created_by_name, created_date
        )
        VALUES ($1,$2,$3,$4,$5,$6,'packed',$7,$8,$9,$10,$11,$12,CURRENT_DATE)
        RETURNING *
      `,
        [
          uid,
          box_num,
          zakaz,
          order_id || null,
          boxType,
          kg ?? 0,
          model || null,
          color || null,
          sizes ? JSON.stringify(sizes) : null,
          items ? JSON.stringify(items) : null,
          req.user!.id,
          req.user!.full_name || req.user!.username
        ]
      );
      res.json(rows[0]);
    } catch (e: any) {
      if (e.code === '23505') throw Conflict('Bu zakaz/box kombinatsiyasi band');
      throw e;
    }
  } catch (e) { next(e); }
});

router.patch('/:uid', requirePermission('box.update'), async (req: AuthRequest, res, next) => {
  try {
    const { status, kg } = req.body || {};
    await pool.query(
      `
      UPDATE boxes SET
        status = COALESCE($1, status),
        kg = COALESCE($2, kg),
        updated_at = NOW()
      WHERE uid = $3
    `,
      [status, kg, req.params.uid]
    );
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
