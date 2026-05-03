import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface QcRow {
  id: string;
  stage: string;
  checked_qty: number;
  passed_qty: number;
  rejected_qty: number;
  created_at: string;
  model_code: string | null;
  color_code: string | null;
  size_code: string | null;
}

export default function QualityPage() {
  const qc = useQueryClient();
  const [order_item_id, setItem] = useState('');
  const [stage, setStage] = useState('quality');
  const [checked_qty, setChecked] = useState(1);
  const [passed_qty, setPassed] = useState(1);

  const { data: rows, isLoading } = useQuery<QcRow[]>({
    queryKey: ['quality-checks'],
    queryFn: () => api.get('/api/quality/checks'),
    refetchInterval: 20000
  });

  const { data: stages } = useQuery<{ id: string; name_uz: string }[]>({
    queryKey: ['production-stages'],
    queryFn: () => api.get('/api/production/stages')
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/quality/checks', {
        order_item_id,
        stage,
        checked_qty,
        passed_qty,
        rejected_qty: Math.max(0, checked_qty - passed_qty)
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quality-checks'] });
      setItem('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">✅ Quality checks</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold uppercase text-slate-600">Yangi QC</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="label text-[10px]">Order item UUID</label>
            <input className="input font-mono text-xs" value={order_item_id} onChange={e => setItem(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Bosqich</label>
            <select className="input" value={stage} onChange={e => setStage(e.target.value)}>
              {(stages ?? []).map(s => (
                <option key={s.id} value={s.id}>
                  {s.name_uz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Tekshirildi</label>
            <input type="number" min={1} className="input" value={checked_qty} onChange={e => setChecked(Math.max(1, parseInt(e.target.value, 10) || 1))} />
          </div>
          <div>
            <label className="label text-[10px]">O‘tdi</label>
            <input type="number" min={0} className="input" value={passed_qty} onChange={e => setPassed(Math.max(0, parseInt(e.target.value, 10) || 0))} />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={!order_item_id.trim() || mut.isPending} onClick={() => mut.mutate()}>
          Saqlash
        </button>
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Model</th>
                <th className="text-left py-2 px-2">Stage</th>
                <th className="text-right py-2 px-2">Teksh.</th>
                <th className="text-right py-2 px-2">O‘tdi</th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="py-2 px-2 font-mono text-xs">
                    {r.model_code}-{r.color_code}-{r.size_code}
                  </td>
                  <td className="py-2 px-2">{r.stage}</td>
                  <td className="py-2 px-2 text-right">{r.checked_qty}</td>
                  <td className="py-2 px-2 text-right font-semibold">{r.passed_qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
