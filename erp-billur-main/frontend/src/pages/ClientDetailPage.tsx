import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface ClientFull {
  id: string;
  code: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  pricing_type: string | null;
  is_active: boolean;
  balance_uzs: string | number;
}

interface ClientOrderRow {
  id: string;
  order_type: string;
  external_code: string | null;
  status: string;
  deadline: string | null;
  total_pieces: number;
  created_at: string;
}

interface ClientTx {
  id: string;
  type: string;
  amount_uzs: string | number;
  description: string | null;
  created_at: string;
}

type Tab = 'info' | 'orders' | 'balance';

export default function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<Tab>('info');

  const { data: client, isLoading, error } = useQuery<ClientFull>({
    queryKey: ['client', id],
    queryFn: () => api.get(`/api/clients/${id}`),
    enabled: !!id
  });

  const { data: orders } = useQuery<ClientOrderRow[]>({
    queryKey: ['client-orders', id],
    queryFn: () => api.get(`/api/clients/${id}/orders`),
    enabled: !!id && tab === 'orders'
  });

  const { data: txs } = useQuery<ClientTx[]>({
    queryKey: ['client-txs', id],
    queryFn: () => api.get(`/api/clients/${id}/transactions`),
    enabled: !!id && tab === 'balance'
  });

  const delMut = useMutation({
    mutationFn: () => api.del(`/api/clients/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['clients'] });
      nav('/clients');
    }
  });

  if (!id) return null;

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-slate-400">Yuklanmoqda...</div>
      </div>
    );
  }

  if (error || !client) {
    return (
      <div className="p-6">
        <Link to="/clients" className="text-primary font-semibold text-sm mb-4 inline-block">← Klientlar</Link>
        <div className="card text-red-600">Klient topilmadi.</div>
      </div>
    );
  }

  const canEdit = hasPermission('clients.update');
  const canDelete = hasPermission('clients.delete');

  return (
    <div className="p-6 max-w-4xl">
      <button type="button" onClick={() => nav(-1)} className="text-primary font-semibold text-sm mb-4 hover:underline">
        ← Orqaga
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-extrabold font-mono">{client.code}</h1>
          <div className="text-lg font-semibold text-slate-800">{client.name}</div>
          <div className="text-sm text-slate-500 mt-1">
            Balans:{' '}
            <span className="font-mono font-bold text-slate-700">
              {Number(client.balance_uzs).toLocaleString('en')} UZS
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canDelete && (
            <button
              type="button"
              className="btn btn-danger text-xs"
              disabled={delMut.isPending}
              onClick={() => {
                if (window.confirm('Klientni o‘chirish? Aktiv zakaz bo‘lmasligi kerak.')) delMut.mutate();
              }}
            >
              O‘chirish
            </button>
          )}
          {delMut.isError && <span className="text-xs text-red-600 self-center">{(delMut.error as Error).message}</span>}
        </div>
      </div>

      <div className="flex gap-2 mb-4 border-b border-slate-200 pb-2">
        {(['info', 'orders', 'balance'] as Tab[]).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
              tab === t ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t === 'info' ? 'Ma’lumot' : t === 'orders' ? 'Zakazlar' : 'Balans'}
          </button>
        ))}
      </div>

      {tab === 'info' && (
        <ClientInfoForm client={client} canEdit={canEdit} onSaved={() => qc.invalidateQueries({ queryKey: ['client', id] })} />
      )}

      {tab === 'orders' && (
        <div className="card overflow-x-auto">
          {!orders?.length ? (
            <div className="text-slate-400 text-center py-8">Zakaz yo‘q</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                  <th className="text-left py-2 px-2">Tur</th>
                  <th className="text-left py-2 px-2">Kod</th>
                  <th className="text-center py-2 px-2">Status</th>
                  <th className="text-right py-2 px-2">Dona</th>
                  <th className="text-left py-2 px-2">Deadline</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} className="border-b border-slate-100">
                    <td className="py-2 px-2 uppercase text-xs font-bold">{o.order_type}</td>
                    <td className="py-2 px-2 font-mono text-xs">
                      <Link to={`/orders/${o.id}`} className="text-primary hover:underline">
                        {o.external_code || o.id.slice(0, 8)}
                      </Link>
                    </td>
                    <td className="py-2 px-2 text-center">{o.status}</td>
                    <td className="py-2 px-2 text-right">{o.total_pieces}</td>
                    <td className="py-2 px-2 text-slate-600 text-xs">{o.deadline || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'balance' && (
        <div className="space-y-4">
          {canEdit && (
            <AddTxForm
              clientId={id!}
              onDone={() => {
                qc.invalidateQueries({ queryKey: ['client-txs', id] });
                qc.invalidateQueries({ queryKey: ['client', id] });
              }}
            />
          )}
          <div className="card overflow-x-auto">
            {!txs?.length ? (
              <div className="text-slate-400 text-center py-8">Harakat yo‘q</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                    <th className="text-left py-2 px-2">Vaqt</th>
                    <th className="text-left py-2 px-2">Tur</th>
                    <th className="text-right py-2 px-2">Summa</th>
                    <th className="text-left py-2 px-2">Izoh</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map(tx => (
                    <tr key={tx.id} className="border-b border-slate-100">
                      <td className="py-2 px-2 text-xs text-slate-500">{new Date(tx.created_at).toLocaleString()}</td>
                      <td className="py-2 px-2 font-mono text-xs">{tx.type}</td>
                      <td className={`py-2 px-2 text-right font-mono text-xs ${Number(tx.amount_uzs) < 0 ? 'text-red-600' : 'text-green-700'}`}>
                        {Number(tx.amount_uzs).toLocaleString('en')}
                      </td>
                      <td className="py-2 px-2 text-slate-600">{tx.description || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ClientInfoForm({
  client,
  canEdit,
  onSaved
}: {
  client: ClientFull;
  canEdit: boolean;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: client.name,
    contact_person: client.contact_person || '',
    phone: client.phone || '',
    email: client.email || '',
    address: client.address || '',
    notes: client.notes || '',
    is_active: client.is_active
  });
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({
      name: client.name,
      contact_person: client.contact_person || '',
      phone: client.phone || '',
      email: client.email || '',
      address: client.address || '',
      notes: client.notes || '',
      is_active: client.is_active
    });
  }, [client]);

  const mut = useMutation({
    mutationFn: () =>
      api.put(`/api/clients/${client.id}`, {
        name: form.name || client.name,
        contact_person: form.contact_person || null,
        phone: form.phone || null,
        email: form.email || null,
        address: form.address || null,
        notes: form.notes || null,
        is_active: form.is_active
      }),
    onSuccess: () => {
      setError('');
      onSaved();
    },
    onError: (e: Error) => setError(e.message)
  });

  if (!canEdit) {
    return (
      <div className="card space-y-2 text-sm">
        <Row label="Nom" value={client.name} />
        <Row label="Kontakt" value={client.contact_person || '—'} />
        <Row label="Telefon" value={client.phone || '—'} />
        <Row label="Email" value={client.email || '—'} />
        <Row label="Manzil" value={client.address || '—'} />
        <Row label="Izoh" value={client.notes || '—'} />
        <Row label="Holat" value={client.is_active ? 'Faol' : 'Nofaol'} />
      </div>
    );
  }

  return (
    <div className="card space-y-3">
      <h2 className="text-sm font-bold text-slate-700 uppercase">Tahrirlash</h2>
      {error && <div className="p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
      <div>
        <label className="label">Firma nomi *</label>
        <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Kontakt</label>
          <input className="input" value={form.contact_person} onChange={e => setForm({ ...form, contact_person: e.target.value })} />
        </div>
        <div>
          <label className="label">Telefon</label>
          <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
        </div>
      </div>
      <div>
        <label className="label">Email</label>
        <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
      </div>
      <div>
        <label className="label">Manzil</label>
        <input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
      </div>
      <div>
        <label className="label">Izoh</label>
        <textarea className="input min-h-[72px]" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} />
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
        <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
        Faol klient
      </label>
      <button type="button" className="btn btn-primary" disabled={!form.name || mut.isPending} onClick={() => mut.mutate()}>
        {mut.isPending ? 'Saqlanmoqda…' : 'Saqlash'}
      </button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-2">
      <span className="text-xs font-bold text-slate-500 uppercase w-28 shrink-0">{label}</span>
      <span className="text-slate-800">{value}</span>
    </div>
  );
}

function AddTxForm({ clientId, onDone }: { clientId: string; onDone: () => void }) {
  const [type, setType] = useState('payment');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [error, setError] = useState('');

  const mut = useMutation({
    mutationFn: () =>
      api.post(`/api/clients/${clientId}/transactions`, {
        type,
        amount_uzs: Number(amount),
        description: desc.trim() || null
      }),
    onSuccess: () => {
      setAmount('');
      setDesc('');
      setError('');
      onDone();
    },
    onError: (e: Error) => setError(e.message)
  });

  return (
    <div className="card space-y-3">
      <h3 className="text-sm font-bold text-slate-700 uppercase">Balans harakati</h3>
      {error && <div className="p-2 bg-red-50 text-red-700 text-sm rounded">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="label">Tur</label>
          <select className="input" value={type} onChange={e => setType(e.target.value)}>
            <option value="payment">To‘lov (+)</option>
            <option value="invoice">Hisob-faktura (+)</option>
            <option value="adjustment">Tuzatish</option>
            <option value="debit">Debit (-)</option>
          </select>
        </div>
        <div>
          <label className="label">Summa (UZS)</label>
          <input className="input font-mono" type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="- yoki +" />
        </div>
        <div>
          <label className="label">Izoh</label>
          <input className="input" value={desc} onChange={e => setDesc(e.target.value)} />
        </div>
      </div>
      <button
        type="button"
        className="btn btn-primary text-sm"
        disabled={mut.isPending || amount === '' || Number.isNaN(Number(amount))}
        onClick={() => mut.mutate()}
      >
        Qo‘shish
      </button>
    </div>
  );
}
