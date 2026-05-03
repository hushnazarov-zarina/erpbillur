import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface ProdEvent {
  id: number;
  order_id: string | null;
  order_item_id: string | null;
  to_stage: string | null;
  qty: number;
  worker_name: string | null;
  occurred_at: string;
  notes: string | null;
}

export default function ProductionPage() {
  const qc = useQueryClient();
  const [filterOrder, setFilterOrder] = useState('');
  const [order_id, setOid] = useState('');
  const [order_item_id, setOiid] = useState('');
  const [to_stage, setStage] = useState('');
  const [qty, setQty] = useState(1);
  const [worker_id, setWid] = useState('');
  const [notes, setNotes] = useState('');

  const qs = filterOrder.trim() ? `?order_id=${encodeURIComponent(filterOrder.trim())}` : '';

  const { data: events, isLoading } = useQuery<ProdEvent[]>({
    queryKey: ['production-events', filterOrder],
    queryFn: () => api.get(`/api/production/events${qs}`),
    refetchInterval: 15000
  });

  const { data: stages } = useQuery<{ id: string; name_uz: string }[]>({
    queryKey: ['production-stages'],
    queryFn: () => api.get('/api/production/stages')
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/production/events', {
        order_id: order_id.trim() || null,
        order_item_id: order_item_id.trim() || null,
        to_stage,
        qty,
        worker_id: worker_id.trim() || null,
        notes: notes.trim() || null
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['production-events'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setNotes('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">🏭 Production events</h1>

      <div className="card mb-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="label text-[10px]">Filtr: order UUID</label>
          <input className="input font-mono text-xs" value={filterOrder} onChange={e => setFilterOrder(e.target.value)} placeholder="Bo‘sh — hammasi" />
        </div>
      </div>

      <div className="card mb-6 space-y-3 border-green-100 border-2">
        <h2 className="text-sm font-bold text-green-800 uppercase">Yangi event</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="label text-[10px]">Order UUID</label>
            <input className="input font-mono text-xs" value={order_id} onChange={e => setOid(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Order item UUID *</label>
            <input className="input font-mono text-xs" value={order_item_id} onChange={e => setOiid(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Bosqich *</label>
            <select className="input" value={to_stage} onChange={e => setStage(e.target.value)}>
              <option value="">—</option>
              {(stages ?? []).map(s => (
                <option key={s.id} value={s.id}>
                  {s.name_uz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Miqdor *</label>
            <input type="number" min={1} className="input" value={qty} onChange={e => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))} />
          </div>
          <div>
            <label className="label text-[10px]">Worker UUID</label>
            <input className="input font-mono text-xs" value={worker_id} onChange={e => setWid(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label text-[10px]">Izoh</label>
            <input className="input text-sm" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary text-sm"
          disabled={mut.isPending || !order_item_id.trim() || !to_stage}
          onClick={() => mut.mutate()}
        >
          Qayd etish
        </button>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="text-xs font-bold text-slate-500 uppercase mb-3">Journal</h2>
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-left py-2 px-2">Ishchi</th>
                <th className="text-left py-2 px-2">Order item</th>
              </tr>
            </thead>
            <tbody>
              {(events ?? []).map(e => (
                <tr key={e.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs text-slate-500">{new Date(e.occurred_at).toLocaleString()}</td>
                  <td className="py-2 px-2 font-mono text-xs">{e.to_stage}</td>
                  <td className="py-2 px-2 text-right font-bold">{e.qty}</td>
                  <td className="py-2 px-2 text-xs">{e.worker_name || '—'}</td>
                  <td className="py-2 px-2 font-mono text-[10px]">{e.order_item_id?.slice(0, 10)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
