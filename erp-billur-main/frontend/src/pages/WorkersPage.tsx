import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface WorkerRow {
  id: string;
  employee_code: string;
  full_name: string;
  phone: string | null;
  position: string;
  default_stage: string | null;
  default_stage_name: string | null;
  is_active: boolean;
}

export default function WorkersPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);

  const { data, isLoading } = useQuery<WorkerRow[]>({
    queryKey: ['workers'],
    queryFn: () => api.get('/api/workers')
  });

  const qrMut = useMutation({
    mutationFn: (id: string) => api.post<{ token: string }>(`/api/workers/${id}/qr-token`),
    onSuccess: r => {
      window.alert(`QR token (maxfiylik uchun faqat bir marta):\n${r.token}`);
    },
    onError: (e: Error) => window.alert(e.message)
  });

  const delMut = useMutation({
    mutationFn: (id: string) => api.del(`/api/workers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workers'] }),
    onError: (e: Error) => window.alert(e.message)
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">👷 Ishchilar</h1>
        {hasPermission('workers.create') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowAdd(true)}>
            + Ishchi
          </button>
        )}
      </div>

      <div className="card overflow-x-auto">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-slate-400 text-center py-10">Ishchi yo‘q</div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Kod</th>
                <th className="text-left py-2 px-2">Ism</th>
                <th className="text-left py-2 px-2">Lavozim</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-center py-2 px-2">Holat</th>
                <th className="text-right py-2 px-2">Harakatlar</th>
              </tr>
            </thead>
            <tbody>
              {data.map(w => (
                <tr key={w.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 font-mono text-xs">{w.employee_code}</td>
                  <td className="py-2 px-2 font-semibold">{w.full_name}</td>
                  <td className="py-2 px-2">{w.position}</td>
                  <td className="py-2 px-2 text-xs text-slate-600">{w.default_stage_name || w.default_stage || '—'}</td>
                  <td className="py-2 px-2 text-center">
                    <span className={`badge ${w.is_active ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-500'}`}>
                      {w.is_active ? 'faol' : 'nofaol'}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right space-x-2 whitespace-nowrap">
                    {hasPermission('qr.generate') && (
                      <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => qrMut.mutate(w.id)}>
                        QR token
                      </button>
                    )}
                    {hasPermission('workers.delete') && (
                      <button
                        type="button"
                        className="text-xs font-semibold text-red-600 hover:underline"
                        onClick={() => {
                          if (window.confirm(`${w.full_name} — o‘chirilsinmi?`)) delMut.mutate(w.id);
                        }}
                      >
                        O‘chirish
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <AddWorkerModal onClose={() => setShowAdd(false)} onSaved={() => qc.invalidateQueries({ queryKey: ['workers'] })} />
      )}
    </div>
  );
}

function AddWorkerModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    employee_code: '',
    full_name: '',
    phone: '',
    position: '',
    default_stage: '',
    hire_date: '',
    notes: ''
  });
  const [error, setError] = useState('');
  const [stages, setStages] = useState<{ id: string; name_uz: string }[]>([]);

  useEffect(() => {
    api.get<{ id: string; name_uz: string }[]>('/api/production/stages').then(setStages).catch(() => {});
  }, []);

  const mut = useMutation({
    mutationFn: () =>
      api.post('/api/workers', {
        ...form,
        phone: form.phone || null,
        default_stage: form.default_stage || null,
        hire_date: form.hire_date || null,
        notes: form.notes || null
      }),
    onSuccess: () => {
      onSaved();
      onClose();
    },
    onError: (e: Error) => setError(e.message)
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-4">Yangi ishchi</h2>
        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
        <div className="space-y-3">
          <div>
            <label className="label">Kod *</label>
            <input className="input font-mono" value={form.employee_code} onChange={e => setForm({ ...form, employee_code: e.target.value })} />
          </div>
          <div>
            <label className="label">To‘liq ism *</label>
            <input className="input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div>
            <label className="label">Lavozim *</label>
            <input className="input" value={form.position} onChange={e => setForm({ ...form, position: e.target.value })} placeholder="Tikuvchi" />
          </div>
          <div>
            <label className="label">Telefon</label>
            <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">Standart bosqich</label>
            <select className="input" value={form.default_stage} onChange={e => setForm({ ...form, default_stage: e.target.value })}>
              <option value="">—</option>
              {stages.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name_uz}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Ishga kirgan sana</label>
            <input className="input" type="date" value={form.hire_date} onChange={e => setForm({ ...form, hire_date: e.target.value })} />
          </div>
          <div>
            <label className="label">Izoh</label>
            <textarea className="input min-h-[60px]" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              className="btn btn-primary flex-1"
              disabled={!form.employee_code || !form.full_name || !form.position || mut.isPending}
              onClick={() => mut.mutate()}
            >
              Saqlash
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Bekor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
