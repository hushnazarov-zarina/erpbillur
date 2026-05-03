import crypto from 'crypto';
import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest, NotFound, Conflict } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';
import { auditLog, clientIp } from '../../shared/middleware/security';

const router = Router();
router.use(requireAuth);

router.get('/', requirePermission('workers.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT w.*, ps.name_uz AS default_stage_name
      FROM workers w
      LEFT JOIN production_stages ps ON ps.id = w.default_stage
      WHERE w.deleted_at IS NULL
      ORDER BY w.employee_code
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', requirePermission('workers.create'), async (req: AuthRequest, res, next) => {
  try {
    const { employee_code, full_name, phone, position, default_stage, hire_date, notes } = req.body || {};
    if (!employee_code || !full_name || !position) throw BadRequest('employee_code, full_name, position kerak');
    const dup = await pool.query(
      `SELECT 1 FROM workers WHERE employee_code = $1 AND deleted_at IS NULL`,
      [employee_code]
    );
    if (dup.rows.length) throw Conflict('Bu ishchi kodi band');

    const { rows } = await pool.query(`
      INSERT INTO workers (employee_code, full_name, phone, position, default_stage, hire_date, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
    `, [employee_code, full_name, phone || null, position, default_stage || null, hire_date || null, notes || null]);

    await auditLog({
      event_type: 'worker.create',
      user_id: req.user!.id,
      username: req.user!.username,
      resource_type: 'worker',
      resource_id: rows[0].id,
      action: 'create',
      after_value: rows[0],
      ip_address: clientIp(req)
    });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.post('/:id/qr-token', requirePermission('qr.generate'), async (req: AuthRequest, res, next) => {
  try {
    const exists = await pool.query(`SELECT 1 FROM workers WHERE id = $1 AND deleted_at IS NULL`, [req.params.id]);
    if (!exists.rows.length) throw NotFound();
    const token = crypto.randomBytes(24).toString('hex');
    await pool.query(`
      INSERT INTO worker_qr_tokens (worker_id, token, expires_at, is_active)
      VALUES ($1, $2, NOW() + INTERVAL '400 days', true)
    `, [req.params.id, token]);
    await auditLog({
      event_type: 'worker.qr_token',
      user_id: req.user!.id,
      username: req.user!.username,
      resource_type: 'worker',
      resource_id: req.params.id,
      action: 'qr_token',
      metadata: { token_prefix: token.slice(0, 8) },
      ip_address: clientIp(req)
    });
    res.json({ token });
  } catch (e) { next(e); }
});

router.get('/:id', requirePermission('workers.read'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT * FROM workers WHERE id = $1 AND deleted_at IS NULL`, [req.params.id]);
    if (!rows.length) throw NotFound();
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.put('/:id', requirePermission('workers.update'), async (req: AuthRequest, res, next) => {
  try {
    const { full_name, phone, position, default_stage, hire_date, is_active, notes } = req.body || {};
    const r = await pool.query(`
      UPDATE workers SET
        full_name = COALESCE($1, full_name),
        phone = COALESCE($2, phone),
        position = COALESCE($3, position),
        default_stage = COALESCE($4, default_stage),
        hire_date = COALESCE($5, hire_date),
        is_active = COALESCE($6, is_active),
        notes = COALESCE($7, notes)
      WHERE id = $8 AND deleted_at IS NULL
    `, [full_name, phone, position, default_stage, hire_date, is_active, notes, req.params.id]);
    if (!r.rowCount) throw NotFound();
    await auditLog({
      event_type: 'worker.update',
      user_id: req.user!.id,
      username: req.user!.username,
      resource_type: 'worker',
      resource_id: req.params.id,
      action: 'update',
      after_value: req.body,
      ip_address: clientIp(req)
    });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:id', requirePermission('workers.delete'), async (req: AuthRequest, res, next) => {
  try {
    const r = await pool.query(
      `UPDATE workers SET deleted_at = NOW(), is_active = false WHERE id = $1 AND deleted_at IS NULL`,
      [req.params.id]
    );
    if (!r.rowCount) throw NotFound();
    await auditLog({
      event_type: 'worker.delete',
      user_id: req.user!.id,
      username: req.user!.username,
      resource_type: 'worker',
      resource_id: req.params.id,
      ip_address: clientIp(req)
    });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
