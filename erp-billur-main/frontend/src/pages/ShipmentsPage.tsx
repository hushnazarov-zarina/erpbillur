import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface ShipRow {
  id: string;
  truck_info: string | null;
  note: string | null;
  status: string;
  created_at: string;
}

export default function ShipmentsPage() {
  const qc = useQueryClient();
  const [truck_info, setTruck] = useState('');
  const [note, setNote] = useState('');

  const { data: rows, isLoading } = useQuery<ShipRow[]>({
    queryKey: ['shipments'],
    queryFn: () => api.get('/api/shipments'),
    refetchInterval: 20000
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/shipments', {
        truck_info: truck_info.trim() || null,
        note: note.trim() || null,
        box_uids: []
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shipments'] });
      setTruck('');
      setNote('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  const closeMut = useMutation({
    mutationFn: (id: string) => api.post(`/api/shipments/${id}/close`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipments'] }),
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">🚛 Shipmentlar</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold uppercase text-slate-600">Yangi shipment</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label text-[10px]">Transport</label>
            <input className="input" value={truck_info} onChange={e => setTruck(e.target.value)} placeholder="DAF / 01 A 777 AA" />
          </div>
          <div>
            <label className="label text-[10px]">Izoh</label>
            <input className="input" value={note} onChange={e => setNote(e.target.value)} />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={mut.isPending} onClick={() => mut.mutate()}>
          Ochish
        </button>
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">ID</th>
                <th className="text-left py-2 px-2">Transport</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-right py-2 px-2">Harakat</th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map(s => (
                <tr key={s.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 font-mono text-xs">{s.id}</td>
                  <td className="py-2 px-2">{s.truck_info || '—'}</td>
                  <td className="py-2 px-2 text-center">
                    <span className={`badge ${s.status === 'open' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>{s.status}</span>
                  </td>
                  <td className="py-2 px-2 text-right">
                    {s.status === 'open' && (
                      <button type="button" className="btn btn-ghost text-xs py-1 px-2" onClick={() => closeMut.mutate(s.id)}>
                        Yopish
                      </button>
                    )}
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
