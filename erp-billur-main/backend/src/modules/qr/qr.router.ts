import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { AuthRequest, BadRequest } from '../../shared/types';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/scans', requirePermission('qr.scan'), async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT qs.*, w.full_name AS worker_name
      FROM qr_scans qs
      LEFT JOIN workers w ON w.id = qs.worker_id
      ORDER BY qs.scanned_at DESC
      LIMIT 150
    `);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/scan', requirePermission('qr.scan'), async (req: AuthRequest, res, next) => {
  try {
    const { worker_id, order_item_id, qty, stage, scan_type, token, device_id } = req.body || {};
    const q = Number(qty);
    if (!Number.isFinite(q) || q < 1) throw BadRequest('qty kerak');
    await pool.query(`
      INSERT INTO qr_scans (worker_id, token, device_id, stage, order_item_id, qty, scan_type, ip_address)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    `, [
      worker_id || null,
      token || null,
      device_id || null,
      stage || null,
      order_item_id || null,
      q,
      scan_type || 'manual',
      req.ip || null
    ]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/approve/:scanId', requirePermission('qr.approve'), async (req: AuthRequest, res, next) => {
  try {
    await pool.query(`
      UPDATE qr_scans SET is_suspicious = false, approved_by = $2, suspicious_reason = NULL
      WHERE id = $1
    `, [req.params.scanId, req.user!.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
