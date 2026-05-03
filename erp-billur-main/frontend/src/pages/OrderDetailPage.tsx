import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface OrderItem {
  id: string;
  model_id: string;
  color_id: string;
  size_id: string;
  ordered_qty: number;
  unit_price_uzs: number | null;
  model_code: string;
  model_name: string;
  color_code: string;
  color_name: string;
  size_code: string;
}

interface OrderDetail {
  id: string;
  order_type: string;
  external_code: string | null;
  client_id: string;
  client_name: string;
  client_code: string;
  status: string;
  deadline: string | null;
  notes: string | null;
  total_pieces: number;
  priority: number;
  created_at: string;
  items: OrderItem[];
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
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-200 text-slate-700',
  active: 'bg-green-100 text-green-800',
  problem: 'bg-red-100 text-red-800',
  completed: 'bg-blue-100 text-blue-800',
  cancelled: 'bg-slate-100 text-slate-500',
  paused: 'bg-amber-100 text-amber-800'
};

const ORDER_STATUSES = ['draft', 'active', 'problem', 'paused', 'completed', 'cancelled'] as const;
const ITEM_EDIT_STATUSES = ['draft', 'active', 'problem', 'paused'];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { hasPermission } = useAuth();

  const q = useQuery<OrderDetail>({
    queryKey: ['order', id],
    queryFn: () => api.get(`/api/orders/${id}`),
    enabled: !!id
  });

  const refetchOrder = () => {
    qc.invalidateQueries({ queryKey: ['order', id] });
    qc.invalidateQueries({ queryKey: ['orders'] });
  };

  const cancelMut = useMutation({
    mutationFn: () => api.post(`/api/orders/${id}/cancel`),
    onSuccess: refetchOrder
  });

  const deleteMut = useMutation({
    mutationFn: () => api.del(`/api/orders/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      nav('/orders');
    }
  });

  if (!id) return null;

  if (q.isLoading) {
    return (
      <div className="p-6">
        <div className="text-slate-400">Yuklanmoqda...</div>
      </div>
    );
  }

  if (q.error || !q.data) {
    return (
      <div className="p-6">
        <Link to="/orders" className="text-primary font-semibold text-sm mb-4 inline-block">← Zakazlar</Link>
        <div className="card text-red-600">Zakaz topilmadi yoki xatolik.</div>
      </div>
    );
  }

  const data = q.data;
  const canUpdate = hasPermission('orders.update');
  const canCancel =
    hasPermission('orders.cancel') && ITEM_EDIT_STATUSES.includes(data.status);
  const canDelete = hasPermission('orders.delete');
  const canEditItems = canUpdate && ITEM_EDIT_STATUSES.includes(data.status);

  return (
    <div className="p-6 max-w-5xl">
      <button type="button" onClick={() => nav(-1)} className="text-primary font-semibold text-sm mb-4 hover:underline">
        ← Orqaga
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-extrabold flex flex-wrap items-center gap-2">
            <span className="badge bg-slate-100 text-slate-700 uppercase">{data.order_type}</span>
            <span className="font-mono text-base">{data.external_code || data.id.slice(0, 8)}</span>
          </h1>
          <div className="text-slate-600 mt-1">
            <Link to={`/clients/${data.client_id}`} className="font-semibold text-primary hover:underline">
              {data.client_name}
            </Link>
            {data.client_code && <span className="text-slate-400 font-mono text-sm ml-2">({data.client_code})</span>}
          </div>
          <div className="flex flex-wrap gap-3 mt-2 text-sm text-slate-500">
            <span>
              Jami dona: <strong className="text-slate-700">{data.total_pieces}</strong>
            </span>
            <span>
              Ustuvorlik: <strong className="text-slate-700">{data.priority}</strong>
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`badge ${STATUS_COLORS[data.status] || 'bg-slate-100'}`}>{data.status}</span>
          <div className="flex flex-wrap gap-2 justify-end">
            {canCancel && (
              <button
                type="button"
                className="btn btn-danger text-xs"
                disabled={cancelMut.isPending}
                onClick={() => {
                  if (window.confirm('Zakazni bekor qilishni tasdiqlaysizmi?')) cancelMut.mutate();
                }}
              >
                Bekor qilish
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                className="btn btn-ghost text-xs border-red-200 text-red-700"
                disabled={deleteMut.isPending}
                onClick={() => {
                  if (window.confirm('Zakazni o‘chirish (soft)?')) deleteMut.mutate();
                }}
              >
                O‘chirish
              </button>
            )}
          </div>
          {(cancelMut.isError || deleteMut.isError) && (
            <span className="text-xs text-red-600 max-w-[240px] text-right">
              {((cancelMut.error || deleteMut.error) as Error).message}
            </span>
          )}
        </div>
      </div>

      {canUpdate && (
        <OrderMetaForm order={data} orderId={id} onSaved={refetchOrder} />
      )}

      {!canUpdate && data.notes && (
        <p className="mb-4 text-sm text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-3">{data.notes}</p>
      )}

      <div className="card overflow-x-auto mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold text-slate-700 uppercase">Qatorlar</h2>
          {!canEditItems && (
            <span className="text-[11px] text-slate-500">Tahrir: faqat {ITEM_EDIT_STATUSES.join(', ')}</span>
          )}
        </div>
        {!data.items?.length ? (
          <div className="text-slate-400 text-center py-8">Mahsulot qatori yo‘q</div>
        ) : (
          <div className="space-y-3">
            {data.items.map(row => (
              <OrderItemEditor
                key={row.id}
                orderId={id}
                item={row}
                disabled={!canEditItems}
                onChanged={refetchOrder}
              />
            ))}
          </div>
        )}
      </div>

      {canEditItems && (
        <AddOrderItemBlock orderId={id} clientId={data.client_id} onAdded={refetchOrder} />
      )}
    </div>
  );
}

function OrderMetaForm({
  order,
  orderId,
  onSaved
}: {
  order: OrderDetail;
  orderId: string;
  onSaved: () => void;
}) {
  const [external_code, setExternal] = useState(order.external_code || '');
  const [deadline, setDeadline] = useState(order.deadline?.slice(0, 10) || '');
  const [notes, setNotes] = useState(order.notes || '');
  const [priority, setPriority] = useState(String(order.priority ?? 0));
  const [status, setStatus] = useState(order.status);
  const [error, setError] = useState('');

  useEffect(() => {
    setExternal(order.external_code || '');
    setDeadline(order.deadline?.slice(0, 10) || '');
    setNotes(order.notes || '');
    setPriority(String(order.priority ?? 0));
    setStatus(order.status);
  }, [order]);

  const mut = useMutation({
    mutationFn: () =>
      api.put(`/api/orders/${orderId}`, {
        external_code: external_code.trim() || null,
        deadline: deadline || null,
        notes: notes.trim() || null,
        priority: Number.isFinite(Number(priority)) ? Number(priority) : 0,
        status
      }),
    onSuccess: () => {
      setError('');
      onSaved();
    },
    onError: (e: Error) => setError(e.message)
  });

  return (
    <div className="card mb-6 space-y-3">
      <h2 className="text-sm font-bold text-slate-700 uppercase">Zakaz ma’lumotlari</h2>
      {error && <div className="p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="label">Tashqi kod</label>
          <input className="input font-mono text-sm" value={external_code} onChange={e => setExternal(e.target.value)} />
        </div>
        <div>
          <label className="label">Deadline</label>
          <input className="input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={status} onChange={e => setStatus(e.target.value)}>
            {ORDER_STATUSES.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Ustuvorlik</label>
          <input className="input" type="number" value={priority} onChange={e => setPriority(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Izoh</label>
        <textarea className="input min-h-[80px]" value={notes} onChange={e => setNotes(e.target.value)} rows={3} />
      </div>
      <button type="button" className="btn btn-primary text-sm" disabled={mut.isPending} onClick={() => mut.mutate()}>
        {mut.isPending ? 'Saqlanmoqda…' : 'Saqlash'}
      </button>
    </div>
  );
}

function OrderItemEditor({
  orderId,
  item,
  disabled,
  onChanged
}: {
  orderId: string;
  item: OrderItem;
  disabled: boolean;
  onChanged: () => void;
}) {
  const [qty, setQty] = useState(item.ordered_qty);
  const [price, setPrice] = useState(item.unit_price_uzs != null ? String(item.unit_price_uzs) : '');

  useEffect(() => {
    setQty(item.ordered_qty);
    setPrice(item.unit_price_uzs != null ? String(item.unit_price_uzs) : '');
  }, [item]);

  const patchMut = useMutation({
    mutationFn: () => {
      const p = price.trim() === '' ? null : Number(price);
      if (p !== null && Number.isNaN(p)) throw new Error('Narx raqam bo‘lishi kerak');
      return api.patch(`/api/orders/${orderId}/items/${item.id}`, {
        ordered_qty: qty,
        unit_price_uzs: p
      });
    },
    onSuccess: onChanged,
    onError: (e: Error) => window.alert(e.message)
  });

  const delMut = useMutation({
    mutationFn: () => api.del(`/api/orders/${orderId}/items/${item.id}`),
    onSuccess: onChanged,
    onError: (e: Error) => alert(e.message)
  });

  return (
    <div className="flex flex-wrap gap-3 items-end bg-slate-50 border border-slate-100 rounded-xl p-3">
      <div className="flex-1 min-w-[200px]">
        <div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Model / rang / o‘lcham</div>
        <div className="text-sm font-semibold">
          <span className="font-mono text-xs">{item.model_code}</span> · {item.color_code} ·{' '}
          <span className="font-mono">{item.size_code}</span>
        </div>
        <div className="text-xs text-slate-500">{item.model_name} · {item.color_name}</div>
      </div>
      <div className="w-24">
        <label className="label text-[10px]">Miqdor</label>
        <input
          type="number"
          min={1}
          className="input py-1.5 text-xs"
          disabled={disabled}
          value={qty}
          onChange={e => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
        />
      </div>
      <div className="w-28">
        <label className="label text-[10px]">Narx UZS</label>
        <input
          type="number"
          min={0}
          className="input py-1.5 text-xs"
          disabled={disabled}
          placeholder="—"
          value={price}
          onChange={e => setPrice(e.target.value)}
        />
      </div>
      {!disabled && (
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary text-xs px-3 py-1.5" disabled={patchMut.isPending} onClick={() => patchMut.mutate()}>
            Saqlash
          </button>
          <button type="button" className="btn btn-ghost text-xs px-3 py-1.5 border-red-200 text-red-600" disabled={delMut.isPending} onClick={() => {
            if (window.confirm('Qatorni o‘chirish?')) delMut.mutate();
          }}>
            O‘chirish
          </button>
        </div>
      )}
    </div>
  );
}

function AddOrderItemBlock({
  orderId,
  clientId,
  onAdded
}: {
  orderId: string;
  clientId: string;
  onAdded: () => void;
}) {
  const [model_id, setModel] = useState('');
  const [color_id, setColor] = useState('');
  const [size_id, setSize] = useState('');
  const [ordered_qty, setQty] = useState(1);
  const [unit_price_uzs, setPrice] = useState('');
  const [error, setError] = useState('');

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

  const filteredModels = models?.filter(m => !m.client_id || m.client_id === clientId) ?? [];

  const mut = useMutation({
    mutationFn: () =>
      api.post(`/api/orders/${orderId}/items`, {
        model_id,
        color_id,
        size_id,
        ordered_qty,
        unit_price_uzs: unit_price_uzs.trim() === '' ? null : Number(unit_price_uzs)
      }),
    onSuccess: () => {
      setError('');
      setModel('');
      setColor('');
      setSize('');
      setQty(1);
      setPrice('');
      onAdded();
    },
    onError: (e: Error) => setError(e.message)
  });

  function submit() {
    setError('');
    if (!model_id || !color_id || !size_id) {
      setError('Model, rang va o‘lcham tanlang');
      return;
    }
    mut.mutate();
  }

  return (
    <div className="card border-dashed border-2 border-slate-200 bg-white">
      <h3 className="text-sm font-bold text-slate-700 uppercase mb-3">Yangi qator</h3>
      {error && <div className="mb-2 p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
      <div className="flex flex-wrap gap-2 items-end">
        <div className="min-w-[160px] flex-1">
          <label className="label text-[10px]">Model</label>
          <select className="input py-1.5 text-xs" value={model_id} onChange={e => setModel(e.target.value)}>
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
          <select className="input py-1.5 text-xs" value={color_id} onChange={e => setColor(e.target.value)}>
            <option value="">—</option>
            {(colors ?? []).map(c => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name_uz}
              </option>
            ))}
          </select>
        </div>
        <div className="w-24">
          <label className="label text-[10px]">O‘lcham</label>
          <select className="input py-1.5 text-xs" value={size_id} onChange={e => setSize(e.target.value)}>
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
            value={ordered_qty}
            onChange={e => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
          />
        </div>
        <div className="w-28">
          <label className="label text-[10px]">Narx</label>
          <input type="number" min={0} className="input py-1.5 text-xs" placeholder="—" value={unit_price_uzs} onChange={e => setPrice(e.target.value)} />
        </div>
        <button type="button" className="btn btn-primary text-xs px-4 py-2" disabled={mut.isPending} onClick={submit}>
          Qo‘shish
        </button>
      </div>
    </div>
  );
}
