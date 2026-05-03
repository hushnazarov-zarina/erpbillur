import { Router } from 'express';
import { pool } from '../../shared/database/pool';
import { requireAuth, requirePermission } from '../../shared/middleware/auth';

const router = Router();
router.use(requireAuth);

router.get('/summary', requirePermission('reports.read'), async (req, res, next) => {
  try {
    const [
      orders,
      surplus,
      boxesOpen,
      printPending,
      scansToday,
      inventoryMovesWeek
    ] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'active')::int AS active,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
          COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
          COUNT(*)::int AS total
        FROM orders WHERE deleted_at IS NULL
      `),
      pool.query(`SELECT COUNT(*)::int AS c FROM surplus_items WHERE status = 'in_warehouse'`),
      pool.query(`SELECT COUNT(*)::int AS c FROM boxes WHERE status IN ('packed','warehouse','shipping')`),
      pool.query(`SELECT COUNT(*)::int AS c FROM print_jobs WHERE status = 'pending'`),
      pool.query(`
        SELECT COUNT(*)::int AS c FROM qr_scans WHERE scanned_at >= CURRENT_DATE
      `),
      pool.query(`
        SELECT COUNT(*)::int AS c FROM inventory_movements WHERE occurred_at >= NOW() - INTERVAL '7 days'
      `)
    ]);

    res.json({
      orders: orders.rows[0],
      surplus_in_warehouse: surplus.rows[0].c,
      boxes_active: boxesOpen.rows[0].c,
      print_pending: printPending.rows[0].c,
      qr_scans_today: scansToday.rows[0].c,
      inventory_moves_7d: inventoryMovesWeek.rows[0].c,
      generated_at: new Date().toISOString()
    });
  } catch (e) { next(e); }
});

export default router;
