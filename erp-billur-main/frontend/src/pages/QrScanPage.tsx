import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface ScanRow {
  id: string;
  worker_id: string | null;
  worker_name: string | null;
  stage: string | null;
  order_item_id: string | null;
  qty: number | null;
  scan_type: string | null;
  scanned_at: string;
}

export default function QrScanPage() {
  const qc = useQueryClient();
  const [worker_id, setWorker] = useState('');
  const [order_item_id, setItem] = useState('');
  const [qty, setQty] = useState(1);
  const [stage, setStage] = useState('');
  const [scan_type, setScanType] = useState('manual');

  const { data: scans, isLoading } = useQuery<ScanRow[]>({
    queryKey: ['qr-scans'],
    queryFn: () => api.get('/api/qr/scans'),
    refetchInterval: 12000
  });

  const { data: stages } = useQuery<{ id: string; name_uz: string }[]>({
    queryKey: ['production-stages'],
    queryFn: () => api.get('/api/production/stages')
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/qr/scan', {
        worker_id: worker_id.trim() || null,
        order_item_id: order_item_id.trim() || null,
        qty,
        stage: stage || null,
        scan_type
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['qr-scans'] });
      setItem('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-4xl">
      <h1 className="text-xl font-extrabold mb-4">📲 QR / Scan journal</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold text-slate-600 uppercase">Qo‘lda yozuv</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label text-[10px]">Worker UUID (ixtiyoriy)</label>
            <input className="input font-mono text-xs" value={worker_id} onChange={e => setWorker(e.target.value)} placeholder="uuid" />
          </div>
          <div>
            <label className="label text-[10px]">Order item UUID</label>
            <input className="input font-mono text-xs" value={order_item_id} onChange={e => setItem(e.target.value)} placeholder="uuid" />
          </div>
          <div>
            <label className="label text-[10px]">Bosqich</label>
            <select className="input" value={stage} onChange={e => setStage(e.target.value)}>
              <option value="">—</option>
              {(stages ?? []).map(s => (
                <option key={s.id} value={s.id}>
                  {s.name_uz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Miqdor</label>
            <input type="number" min={1} className="input" value={qty} onChange={e => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))} />
          </div>
          <div>
            <label className="label text-[10px]">Tur</label>
            <input className="input" value={scan_type} onChange={e => setScanType(e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={mut.isPending} onClick={() => mut.mutate()}>
          Yozish
        </button>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="text-xs font-bold text-slate-500 uppercase mb-3">So‘nggi scanlar</h2>
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Ishchi</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-right py-2 px-2">Qty</th>
              </tr>
            </thead>
            <tbody>
              {(scans ?? []).map(s => (
                <tr key={s.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs text-slate-500">{new Date(s.scanned_at).toLocaleString()}</td>
                  <td className="py-2 px-2 text-xs">{s.worker_name || s.worker_id?.slice(0, 8) || '—'}</td>
                  <td className="py-2 px-2 font-mono text-xs">{s.stage || '—'}</td>
                  <td className="py-2 px-2 text-right font-bold">{s.qty ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
