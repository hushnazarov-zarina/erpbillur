import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface Summary {
  orders: { active: number; completed: number; cancelled: number; total: number };
  surplus_in_warehouse: number;
  boxes_active: number;
  print_pending: number;
  qr_scans_today: number;
  inventory_moves_7d: number;
  generated_at: string;
}

export default function ReportsPage() {
  const { data, isLoading } = useQuery<Summary>({
    queryKey: ['reports-summary'],
    queryFn: () => api.get('/api/reports/summary'),
    refetchInterval: 60000
  });

  return (
    <div className="p-6 max-w-4xl">
      <h1 className="text-xl font-extrabold mb-2">📊 Hisobotlar (summary)</h1>
      <p className="text-xs text-slate-500 mb-6">
        Yangilanadi ~60s. Vaqt: {data?.generated_at ? new Date(data.generated_at).toLocaleString() : '—'}
      </p>

      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Tile label="Aktiv zakazlar" value={data?.orders.active ?? 0} />
          <Tile label="Tugagan zakazlar" value={data?.orders.completed ?? 0} />
          <Tile label="Bekor zakazlar" value={data?.orders.cancelled ?? 0} />
          <Tile label="Izlishka (omborda)" value={data?.surplus_in_warehouse ?? 0} />
          <Tile label="Faol boxlar" value={data?.boxes_active ?? 0} />
          <Tile label="Print kutilmoqda" value={data?.print_pending ?? 0} />
          <Tile label="QR scan (bugun)" value={data?.qr_scans_today ?? 0} />
          <Tile label="Ombor harakatlari (7 kun)" value={data?.inventory_moves_7d ?? 0} />
          <Tile label="Jami zakazlar" value={data?.orders.total ?? 0} />
        </div>
      )}
    </div>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="card border-l-4 border-primary">
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-[11px] text-slate-500 uppercase font-bold mt-1">{label}</div>
    </div>
  );
}
