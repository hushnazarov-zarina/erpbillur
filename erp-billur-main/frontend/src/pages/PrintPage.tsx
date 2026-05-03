import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface PrintRow {
  id: string;
  client_id: string | null;
  client_name: string | null;
  qty: number;
  printed_qty: number;
  status: string;
  deadline: string | null;
  created_at: string;
}

export default function PrintPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [qty, setQty] = useState(100);
  const [client_id, setClient] = useState('');
  const [print_type, setPt] = useState('transfer');
  const [deadline, setDl] = useState('');
  const [notes, setNotes] = useState('');

  const { data: rows, isLoading } = useQuery<PrintRow[]>({
    queryKey: ['print-jobs'],
    queryFn: () => api.get('/api/print'),
    refetchInterval: 20000
  });

  const { data: clients } = useQuery<{ id: string; code: string; name: string }[]>({
    queryKey: ['clients'],
    queryFn: () => api.get('/api/clients'),
    enabled: hasPermission('clients.read')
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/print', {
        qty,
        client_id: client_id || null,
        print_type,
        deadline: deadline || null,
        notes: notes.trim() || null
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['print-jobs'] });
      setNotes('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  const patchMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/api/print/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['print-jobs'] }),
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">🖨️ Print ishlari</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold uppercase text-slate-600">Yangi ish</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label text-[10px]">Klient</label>
            <select className="input text-xs" value={client_id} onChange={e => setClient(e.target.value)}>
              <option value="">—</option>
              {(clients ?? []).map(c => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Tur</label>
            <input className="input text-xs" value={print_type} onChange={e => setPt(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Qty</label>
            <input type="number" min={1} className="input" value={qty} onChange={e => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))} />
          </div>
          <div>
            <label className="label text-[10px]">Deadline</label>
            <input type="date" className="input" value={deadline} onChange={e => setDl(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label text-[10px]">Izoh</label>
            <input className="input" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={mut.isPending} onClick={() => mut.mutate()}>
          Qo‘shish
        </button>
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Klient</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-right py-2 px-2">Chop etildi</th>
                <th className="text-left py-2 px-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs">{r.client_name || '—'}</td>
                  <td className="py-2 px-2 text-right font-bold">{r.qty}</td>
                  <td className="py-2 px-2 text-right">{r.printed_qty}</td>
                  <td className="py-2 px-2">
                    <select className="input py-1 text-xs w-36" value={r.status} onChange={e => patchMut.mutate({ id: r.id, status: e.target.value })}>
                      {['pending', 'in_progress', 'done', 'cancelled'].map(s => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
