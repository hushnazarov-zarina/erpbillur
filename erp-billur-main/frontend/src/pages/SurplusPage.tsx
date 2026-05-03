import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface SurplusRow {
  id: string;
  qty: number;
  status: string;
  model_code: string | null;
  color_code: string | null;
  size_code: string | null;
  client_name: string | null;
  created_at: string;
}

export default function SurplusPage() {
  const qc = useQueryClient();
  const [model_id, setModel] = useState('');
  const [color_id, setColor] = useState('');
  const [size_id, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState('');
  const [client_id, setClient] = useState('');

  const { data: rows, isLoading } = useQuery<SurplusRow[]>({
    queryKey: ['surplus'],
    queryFn: () => api.get('/api/surplus'),
    refetchInterval: 25000
  });

  const { data: models } = useQuery<{ id: string; code: string }[]>({
    queryKey: ['master-models'],
    queryFn: () => api.get('/api/master/models')
  });

  const { data: colors } = useQuery<{ id: string; code: string }[]>({
    queryKey: ['master-colors'],
    queryFn: () => api.get('/api/master/colors')
  });

  const { data: sizes } = useQuery<{ id: string; code: string }[]>({
    queryKey: ['master-sizes'],
    queryFn: () => api.get('/api/master/sizes')
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/surplus', {
        model_id,
        color_id,
        size_id,
        qty,
        reason: reason.trim() || null,
        client_id: client_id.trim() || null
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['surplus'] });
      setReason('');
      setClient('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  const patchMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/api/surplus/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['surplus'] }),
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">🎁 Izlishka</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold uppercase text-slate-600">Yangi yozuv</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label text-[10px]">Model</label>
            <select className="input text-xs" value={model_id} onChange={e => setModel(e.target.value)}>
              <option value="">—</option>
              {(models ?? []).map(m => (
                <option key={m.id} value={m.id}>
                  {m.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Rang</label>
            <select className="input text-xs" value={color_id} onChange={e => setColor(e.target.value)}>
              <option value="">—</option>
              {(colors ?? []).map(c => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">O‘lcham</label>
            <select className="input text-xs" value={size_id} onChange={e => setSize(e.target.value)}>
              <option value="">—</option>
              {(sizes ?? []).map(s => (
                <option key={s.id} value={s.id}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Miqdor</label>
            <input type="number" min={1} className="input" value={qty} onChange={e => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))} />
          </div>
          <div className="sm:col-span-2">
            <label className="label text-[10px]">Klient UUID (ixtiyoriy)</label>
            <input className="input font-mono text-xs" value={client_id} onChange={e => setClient(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label text-[10px]">Sabab</label>
            <input className="input" value={reason} onChange={e => setReason(e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={!model_id || !color_id || !size_id || mut.isPending} onClick={() => mut.mutate()}>
          Qo‘shish
        </button>
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">SKU</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-left py-2 px-2">Status</th>
                <th className="text-left py-2 px-2">Klient</th>
                <th className="text-right py-2 px-2">Harakat</th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 font-mono text-xs">
                    {r.model_code}-{r.color_code}-{r.size_code}
                  </td>
                  <td className="py-2 px-2 text-right font-bold">{r.qty}</td>
                  <td className="py-2 px-2">{r.status}</td>
                  <td className="py-2 px-2 text-xs">{r.client_name || '—'}</td>
                  <td className="py-2 px-2 text-right">
                    <select
                      className="input py-1 text-xs inline-block w-36"
                      value={r.status}
                      onChange={e => patchMut.mutate({ id: r.id, status: e.target.value })}
                    >
                      {['in_warehouse', 'reserved', 'sold', 'written_off'].map(s => (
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
