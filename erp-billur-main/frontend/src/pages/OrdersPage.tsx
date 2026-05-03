import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface Order {
  id: string;
  order_type: string;
  external_code: string;
  client_name: string;
  client_code: string;
  status: string;
  deadline: string;
  total_pieces: number;
  items_count: number;
  created_at: string;
}

interface ClientRow {
  id: string;
  code: string;
  name: string;
}

interface MasterModel {
  id: string;
  code: string;
  name: string;
  client_id: string | null;
}

interface MasterColor {
  id: string;
  code: string;
  name_uz: string;
}

interface MasterSize {
  id: string;
  code: string;
  category: string | null;
}

interface DraftLine {
  model_id: string;
  color_id: string;
  size_id: string;
  ordered_qty: number;
  unit_price_uzs: string;
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-200 text-slate-700',
  active: 'bg-green-100 text-green-800',
  problem: 'bg-red-100 text-red-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-slate-100 text-slate-500',
  paused: 'bg-amber-100 text-amber-800'
};

const emptyLine = (): DraftLine => ({
  model_id: '',
  color_id: '',
  size_id: '',
  ordered_qty: 1,
  unit_price_uzs: ''
});

export default function OrdersPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [filterClient, setFilterClient] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');

  const qs =
    [filterClient && `client_id=${encodeURIComponent(filterClient)}`, filterStatus && `status=${encodeURIComponent(filterStatus)}`, filterType && `type=${encodeURIComponent(filterType)}`]
      .filter(Boolean)
      .join('&') || '';

  const { data: clientsList } = useQuery<ClientRow[]>({
    queryKey: ['clients'],
    queryFn: () => api.get('/api/clients')
  });

  const { data, isLoading } = useQuery<Order[]>({
    queryKey: ['orders', filterClient, filterStatus, filterType],
    queryFn: () => api.get(qs ? `/api/orders?${qs}` : '/api/orders')
  });

  const hasFilters = !!(filterClient || filterStatus || filterType);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">📝 Zakazlar</h1>
        {hasPermission('orders.create') && (
          <button type="button" onClick={() => setShowNew(true)} className="btn btn-primary">
            + Yangi zakaz
          </button>
        )}
      </div>

      <div className="card mb-4">
        <div className="text-xs font-bold text-slate-500 uppercase mb-2">Filtr</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="label text-[10px]">Klient</label>
            <select className="input py-2 text-sm" value={filterClient} onChange={e => setFilterClient(e.target.value)}>
              <option value="">Hammasi</option>
              {(clientsList ?? []).map(c => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Status</label>
            <select className="input py-2 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
              <option value="">Hammasi</option>
              {['draft', 'active', 'problem', 'paused', 'completed', 'cancelled'].map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-[10px]">Tur</label>
            <select className="input py-2 text-sm" value={filterType} onChange={e => setFilterType(e.target.value)}>
              <option value="">Hammasi</option>
              <option value="speka">speka</option>
              <option value="set">set</option>
              <option value="standard">standard</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              className="btn btn-ghost text-sm w-full"
              disabled={!hasFilters}
              onClick={() => {
                setFilterClient('');
                setFilterStatus('');
                setFilterType('');
              }}
            >
              Filtrni tozalash
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">{hasFilters ? 'Filtr bo‘yicha zakaz yo‘q' : 'Zakaz yo‘q'}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Tur</th>
                <th className="text-left py-2 px-2">Kod</th>
                <th className="text-left py-2 px-2">Klient</th>
                <th className="text-center py-2 px-2">Status</th>
                <th className="text-center py-2 px-2">Mahsulot</th>
                <th className="text-left py-2 px-2">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {data.map(o => (
                <tr key={o.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-2">
                    <span className="badge bg-slate-100 text-slate-700 uppercase">{o.order_type}</span>
                  </td>
                  <td className="py-3 px-2 font-mono text-xs font-semibold">
                    <Link to={`/orders/${o.id}`} className="text-primary hover:underline">
                      {o.external_code || o.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="py-3 px-2">{o.client_name || '—'}</td>
                  <td className="py-3 px-2 text-center">
                    <span className={`badge ${STATUS_COLORS[o.status] || 'bg-slate-100'}`}>{o.status}</span>
                  </td>
                  <td className="py-3 px-2 text-center">{o.total_pieces} ({o.items_count} item)</td>
                  <td className="py-3 px-2 text-slate-600 text-xs">{o.deadline || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showNew && (
        <NewOrderModal
          onClose={() => setShowNew(false)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ['orders'] });
          }}
        />
      )}
    </div>
  );
}

function NewOrderModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [orderType, setOrderType] = useState<'speka' | 'set' | 'standard'>('speka');
  const [clientId, setClientId] = useState('');
  const [externalCode, setExternalCode] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([emptyLine()]);

  const { data: clients } = useQuery<ClientRow[]>({
    queryKey: ['clients'],
    queryFn: () => api.get('/api/clients')
  });

  const { data: models } = useQuery<MasterModel[]>({
    queryKey: ['master-models'],
    queryFn: () => api.get('/api/master/models')
  });

  const { data: colors } = useQuery<MasterColor[]>({
    queryKey: ['master-colors'],
    queryFn: () => api.get('/api/master/colors')
  });

  const { data: sizes } = useQuery<MasterSize[]>({
    queryKey: ['master-sizes'],
    queryFn: () => api.get('/api/master/sizes')
  });

  const filteredModels =
    models?.filter(m => !m.client_id || m.client_id === clientId) ?? [];

  const mut = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post('/api/orders', body),
    onSuccess: (created: { id: string }) => {
      onSaved();
      onClose();
      navigate(`/orders/${created.id}`);
    },
    onError: (e: Error) => setError(e.message)
  });

  function updateLine(i: number, patch: Partial<DraftLine>) {
    setLines(prev => prev.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  }

  function submit() {
    setError('');
    if (!clientId) {
      setError('Klient tanlang');
      return;
    }
    const items = lines
      .filter(l => l.model_id && l.color_id && l.size_id && l.ordered_qty > 0)
      .map(l => ({
        model_id: l.model_id,
        color_id: l.color_id,
        size_id: l.size_id,
        ordered_qty: l.ordered_qty,
        unit_price_uzs: l.unit_price_uzs.trim() === '' ? undefined : Number(l.unit_price_uzs)
      }));
    if (!items.length) {
      setError('Kamida bitta to‘liq qator (model, rang, o‘lcham, miqdor)');
      return;
    }
    mut.mutate({
      order_type: orderType,
      client_id: clientId,
      external_code: externalCode.trim() || null,
      deadline: deadline || null,
      notes: notes.trim() || null,
      items
    });
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-2xl p-6 w-full max-w-3xl my-8 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold mb-1">Yangi zakaz</h2>
        <p className="text-xs text-slate-500 mb-4">Phase 1: Speka — klient va qatorlarni tanlang</p>

        {error && <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Tur</label>
            <select className="input" value={orderType} onChange={e => setOrderType(e.target.value as typeof orderType)}>
              <option value="speka">Speka</option>
              <option value="set">SET</option>
              <option value="standard">Standard</option>
            </select>
          </div>
          <div>
            <label className="label">Klient *</label>
            <select className="input" value={clientId} onChange={e => setClientId(e.target.value)}>
              <option value="">— tanlang —</option>
              {(clients ?? []).map(c => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Tashqi kod (speka №)</label>
            <input
              className="input font-mono"
              value={externalCode}
              onChange={e => setExternalCode(e.target.value)}
              placeholder="Masalan SPK-2026-001"
            />
          </div>
          <div>
            <label className="label">Deadline</label>
            <input className="input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
        </div>

        <div className="mb-4">
          <label className="label">Izoh</label>
          <textarea className="input min-h-[72px]" value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
        </div>

        <div className="border border-slate-200 rounded-xl p-3 mb-4 bg-slate-50/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-600 uppercase">Mahsulot qatorlari</span>
            <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => setLines([...lines, emptyLine()])}>
              + Qator
            </button>
          </div>

          {!filteredModels.length && clientId && (
            <p className="text-xs text-amber-700 mb-2">
              Bu klient uchun model yo‘q. Master datada model yarating yoki umumiy model qo‘shing.
            </p>
          )}
          {!colors?.length && (
            <p className="text-xs text-amber-700 mb-2">Ranglar ro‘yxati bo‘sh — API orqali /api/master/colors ga qo‘shing.</p>
          )}
          {!sizes?.length && (
            <p className="text-xs text-amber-700 mb-2">O‘lchamlar yo‘q — migratsiya seedni tekshiring.</p>
          )}

          <div className="space-y-2 overflow-x-auto">
            {lines.map((line, i) => (
              <div key={i} className="flex flex-wrap gap-2 items-end bg-white border border-slate-100 rounded-lg p-2">
                <div className="min-w-[140px] flex-1">
                  <label className="label text-[10px]">Model</label>
                  <select
                    className="input py-1.5 text-xs"
                    value={line.model_id}
                    onChange={e => updateLine(i, { model_id: e.target.value })}
                  >
                    <option value="">—</option>
                    {filteredModels.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.code} · {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-[120px] flex-1">
                  <label className="label text-[10px]">Rang</label>
                  <select
                    className="input py-1.5 text-xs"
                    value={line.color_id}
                    onChange={e => updateLine(i, { color_id: e.target.value })}
                  >
                    <option value="">—</option>
                    {(colors ?? []).map(c => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.name_uz}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-[88px] w-24">
                  <label className="label text-[10px]">O‘lcham</label>
                  <select
                    className="input py-1.5 text-xs"
                    value={line.size_id}
                    onChange={e => updateLine(i, { size_id: e.target.value })}
                  >
                    <option value="">—</option>
                    {(sizes ?? []).map(s => (
                      <option key={s.id} value={s.id}>
                        {s.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-24">
                  <label className="label text-[10px]">Miqdor</label>
                  <input
                    type="number"
                    min={1}
                    className="input py-1.5 text-xs"
                    value={line.ordered_qty}
                    onChange={e => updateLine(i, { ordered_qty: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                  />
                </div>
                <div className="w-28">
                  <label className="label text-[10px]">Narx UZS</label>
                  <input
                    type="number"
                    min={0}
                    className="input py-1.5 text-xs"
                    placeholder="—"
                    value={line.unit_price_uzs}
                    onChange={e => updateLine(i, { unit_price_uzs: e.target.value })}
                  />
                </div>
                {lines.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-ghost text-xs px-2 py-1 mb-0.5 border-red-200 text-red-600"
                    onClick={() => setLines(lines.filter((_, j) => j !== i))}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={submit} disabled={mut.isPending} className="btn btn-primary flex-1">
            {mut.isPending ? 'Saqlanmoqda…' : '✓ Zakaz yaratish'}
          </button>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Bekor
          </button>
        </div>
      </div>
    </div>
  );
}
