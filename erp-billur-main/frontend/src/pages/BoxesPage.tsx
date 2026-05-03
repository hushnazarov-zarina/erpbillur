import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';

interface BoxRow {
  uid: string;
  zakaz: string;
  box_num: string;
  status: string;
  kg: number;
  type: string;
  created_at: string;
}

export default function BoxesPage() {
  const qc = useQueryClient();
  const [zakaz, setZakaz] = useState('');
  const [box_num, setBoxNum] = useState('');
  const [kg, setKg] = useState('');
  const [type, setType] = useState<'simple' | 'mix'>('simple');

  const { data: rows, isLoading } = useQuery<BoxRow[]>({
    queryKey: ['boxes'],
    queryFn: () => api.get('/api/boxes'),
    refetchInterval: 20000
  });

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/boxes', {
        zakaz,
        box_num,
        type,
        kg: kg === '' ? 0 : Number(kg)
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['boxes'] });
      setBoxNum('');
    },
    onError: (e: Error) => window.alert(e.message)
  });

  const patchMut = useMutation({
    mutationFn: ({ uid, status }: { uid: string; status: string }) => api.patch(`/api/boxes/${uid}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['boxes'] }),
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl font-extrabold mb-4">📦 BoxApp</h1>

      <div className="card mb-6 space-y-3">
        <h2 className="text-sm font-bold uppercase text-slate-600">Yangi box</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="label text-[10px]">Zakaz</label>
            <input className="input font-mono" value={zakaz} onChange={e => setZakaz(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Box №</label>
            <input className="input font-mono" value={box_num} onChange={e => setBoxNum(e.target.value)} />
          </div>
          <div>
            <label className="label text-[10px]">Tur</label>
            <select className="input" value={type} onChange={e => setType(e.target.value as 'simple' | 'mix')}>
              <option value="simple">simple</option>
              <option value="mix">mix</option>
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Kg</label>
            <input className="input" type="number" min={0} value={kg} onChange={e => setKg(e.target.value)} placeholder="0" />
          </div>
        </div>
        <button type="button" className="btn btn-primary text-sm" disabled={!zakaz.trim() || !box_num.trim() || mut.isPending} onClick={() => mut.mutate()}>
          Yaratish
        </button>
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">UID</th>
                <th className="text-left py-2 px-2">Zakaz</th>
                <th className="text-left py-2 px-2">Box</th>
                <th className="text-left py-2 px-2">Status</th>
                <th className="text-right py-2 px-2">Kg</th>
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map(b => (
                <tr key={b.uid} className="border-b border-slate-100">
                  <td className="py-2 px-2 font-mono text-[10px]">{b.uid.slice(0, 13)}…</td>
                  <td className="py-2 px-2 font-mono">{b.zakaz}</td>
                  <td className="py-2 px-2">{b.box_num}</td>
                  <td className="py-2 px-2">
                    <select className="input py-1 text-xs w-36" value={b.status} onChange={e => patchMut.mutate({ uid: b.uid, status: e.target.value })}>
                      {['packed', 'warehouse', 'shipping', 'shipped'].map(s => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-2 text-right">{Number(b.kg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
