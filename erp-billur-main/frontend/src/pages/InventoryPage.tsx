import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface MovementRow {
  id: string;
  warehouse_id: string;
  warehouse_name: string | null;
  movement_type: string;
  qty: number;
  occurred_at: string;
  model_code: string | null;
  notes: string | null;
}

export default function InventoryPage() {
  const qc = useQueryClient();
  const [warehouse_id, setWh] = useState('');
  const [movement_type, setMt] = useState('IN');
  const [qty, setQty] = useState(1);
  const [model_id, setModel] = useState('');
  const [color_id, setColor] = useState('');
  const [size_id, setSize] = useState('');
  const [notes, setNotes] = useState('');

  const { data: movements, isLoading } = useQuery<MovementRow[]>({
    queryKey: ['inventory-movements'],
    queryFn: () => api.get('/api/inventory/movements'),
    refetchInterval: 20000
  });

  const { data: warehouses } = useQuery<{ id: string; name_uz: string }[]>({
    queryKey: ['warehouses'],
    queryFn: () => api.get('/api/master/warehouses')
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

  useEffect(() => {
    if (warehouses?.length && warehouse_id === '') setWh(warehouses[0].id);
  }, [warehouses, warehouse_id]);

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/inventory/movements', {
        warehouse_id,
        movement_type,
        qty,
        model_id: model_id || null,
        color_id: color_id || null,
        size_id: size_id || null,
        notes: notes.trim() || null
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory-movements'] });
      setNotes('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">📦 Ombor harakatlari</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold uppercase text-slate-600">Yangi harakat</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="label text-[10px]">Ombor</label>
            <select className="input" value={warehouse_id} onChange={e => setWh(e.target.value)}>
              <option value="">—</option>
              {(warehouses ?? []).map(w => (
                <option key={w.id} value={w.id}>
                  {w.name_uz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Tur (IN/OUT/ADJ)</label>
            <input className="input font-mono" value={movement_type} onChange={e => setMt(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Miqdor (+/-)</label>
            <input type="number" className="input" value={qty} onChange={e => setQty(parseInt(e.target.value, 10) || 0)} />
          </div>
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
          <div className="sm:col-span-2">
            <label className="label text-[10px]">Izoh</label>
            <input className="input" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={!warehouse_id || mut.isPending} onClick={() => mut.mutate()}>
          Qayd etish
        </button>
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Ombor</th>
                <th className="text-left py-2 px-2">Tur</th>
                <th className="text-right py-2 px-2">Qty</th>
                <th className="text-left py-2 px-2">Model</th>
              </tr>
            </thead>
            <tbody>
              {(movements ?? []).map(m => (
                <tr key={m.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs">{new Date(m.occurred_at).toLocaleString()}</td>
                  <td className="py-2 px-2">{m.warehouse_name || m.warehouse_id}</td>
                  <td className="py-2 px-2 font-mono text-xs">{m.movement_type}</td>
                  <td className="py-2 px-2 text-right font-bold">{m.qty}</td>
                  <td className="py-2 px-2 font-mono text-xs">{m.model_code || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
