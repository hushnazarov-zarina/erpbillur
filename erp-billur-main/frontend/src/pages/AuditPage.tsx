import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface AuditRow {
  id: number;
  event_type: string;
  username: string | null;
  resource_type: string | null;
  resource_id: string | null;
  action: string | null;
  at: string;
}

export default function AuditPage() {
  const { data, isLoading } = useQuery<AuditRow[]>({
    queryKey: ['audit-logs'],
    queryFn: () => api.get('/api/audit/logs'),
    refetchInterval: 30000
  });

  return (
    <div className="p-6 max-w-6xl">
      <h1 className="text-xl font-extrabold mb-4">📜 Audit log</h1>

      <div className="card overflow-x-auto max-h-[70vh] overflow-y-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-xs min-w-[800px]">
            <thead className="sticky top-0 bg-white shadow-sm">
              <tr className="text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Event</th>
                <th className="text-left py-2 px-2">User</th>
                <th className="text-left py-2 px-2">Resource</th>
                <th className="text-left py-2 px-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map(row => (
                <tr key={row.id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="py-1.5 px-2 whitespace-nowrap text-slate-500">{new Date(row.at).toLocaleString()}</td>
                  <td className="py-1.5 px-2 font-mono">{row.event_type}</td>
                  <td className="py-1.5 px-2">{row.username || '—'}</td>
                  <td className="py-1.5 px-2 font-mono">
                    {row.resource_type || ''} {row.resource_id?.slice(0, 8) || ''}
                  </td>
                  <td className="py-1.5 px-2">{row.action || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
