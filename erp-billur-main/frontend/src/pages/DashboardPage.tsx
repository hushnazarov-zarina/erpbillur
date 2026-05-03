import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface Overview {
  orders: { active: number; problem: number; completed: number; total: number };
  clients: number;
  workers: number;
  open_discrepancies: number;
  today_events: { stage: string; qty: number }[];
}

interface RecentEvent {
  id: number;
  to_stage: string | null;
  qty: number;
  occurred_at: string;
  worker_name: string | null;
  model_code: string | null;
  color_code: string | null;
  size_code: string | null;
}

const POLL_MS = 8000;

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery<Overview>({
    queryKey: ['dashboard', 'overview'],
    queryFn: () => api.get('/api/dashboard/overview'),
    refetchInterval: POLL_MS
  });

  const { data: recent } = useQuery<RecentEvent[]>({
    queryKey: ['dashboard', 'recent-events'],
    queryFn: () => api.get('/api/dashboard/recent-events'),
    refetchInterval: POLL_MS
  });

  return (
    <div className="p-6">
      <div className="bg-gradient-to-br from-green-700 to-green-900 text-white rounded-2xl p-6 mb-5 shadow-lg">
        <h1 className="text-xl font-extrabold">Salom, {user?.full_name}!</h1>
        <p className="text-green-200 text-sm mt-1">AND BILLUR TEXTILE — Production ERP</p>
        <p className="text-green-300/90 text-[11px] mt-2 font-mono">Live polling · ~{POLL_MS / 1000}s</p>
      </div>

      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <Stat icon="📝" label="Aktiv zakazlar" value={data?.orders.active ?? 0} color="green" />
          <Stat icon="⚠️" label="Muammolar" value={data?.orders.problem ?? 0} color="amber" />
          <Stat icon="✅" label="Tugagan" value={data?.orders.completed ?? 0} color="blue" />
          <Stat icon="🏢" label="Klientlar" value={data?.clients ?? 0} color="indigo" />
          <Stat icon="👷" label="Ishchilar" value={data?.workers ?? 0} color="teal" />
          <Stat icon="🚨" label="Discrepancies" value={data?.open_discrepancies ?? 0} color="red" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h2 className="text-xs font-bold text-slate-500 uppercase mb-3">Bugungi production</h2>
          {(data?.today_events?.length ?? 0) === 0 ? (
            <p className="text-slate-400 text-sm">Bugun hali events yo‘q</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 uppercase">
                  <th className="text-left py-2">Bosqich</th>
                  <th className="text-right py-2">Soni</th>
                </tr>
              </thead>
              <tbody>
                {data?.today_events.map(e => (
                  <tr key={e.stage} className="border-t border-slate-100">
                    <td className="py-2 font-medium">{e.stage}</td>
                    <td className="py-2 text-right font-bold">{e.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card max-h-[320px] overflow-y-auto">
          <h2 className="text-xs font-bold text-slate-500 uppercase mb-3 sticky top-0 bg-white pb-2">So‘nggi production events</h2>
          {!recent?.length ? (
            <p className="text-slate-400 text-sm">Ma’lumot yo‘q</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-500 uppercase">
                  <th className="text-left py-2">Vaqt</th>
                  <th className="text-left py-2">Stage</th>
                  <th className="text-right py-2">Qty</th>
                  <th className="text-left py-2">Ishchi</th>
                </tr>
              </thead>
              <tbody>
                {recent.slice(0, 25).map(r => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="py-1.5 text-slate-500 whitespace-nowrap">{new Date(r.occurred_at).toLocaleTimeString()}</td>
                    <td className="py-1.5 font-mono">{r.to_stage}</td>
                    <td className="py-1.5 text-right font-bold">{r.qty}</td>
                    <td className="py-1.5 truncate max-w-[120px]">{r.worker_name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
  const colorMap: Record<string, string> = {
    green: 'border-green-500',
    amber: 'border-amber-500',
    blue: 'border-blue-500',
    indigo: 'border-indigo-500',
    teal: 'border-teal-500',
    red: 'border-red-500'
  };
  return (
    <div className={`card border-l-4 ${colorMap[color]}`}>
      <div className="text-2xl">{icon}</div>
      <div className="text-2xl font-extrabold mt-1">{value}</div>
      <div className="text-xs text-slate-500 uppercase font-semibold mt-0.5">{label}</div>
    </div>
  );
}
