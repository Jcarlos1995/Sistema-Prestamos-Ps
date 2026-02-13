import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { Client } from '../types';

export default function LoanForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState({
    cliente_id: '',
    monto_principal: '',
    tasa_interes_anual: '',
    plazo_meses: '',
    fecha_desembolso: new Date().toISOString().slice(0, 10),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.clients
      .getAll()
      .then(setClients)
      .catch(() => setClients([]));
  }, []);

  useEffect(() => {
    if (user?.role === 'Cliente' && user?.clienteId && clients.length === 1) {
      setForm((f) => ({ ...f, cliente_id: clients[0].cliente_id }));
    }
  }, [user, clients]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.loans.create({
        cliente_id: form.cliente_id,
        monto_principal: Number(form.monto_principal),
        tasa_interes_anual: Number(form.tasa_interes_anual),
        plazo_meses: Number(form.plazo_meses),
        fecha_desembolso: form.fecha_desembolso,
      });
      navigate('/loans');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear préstamo');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role === 'Cliente') {
    return (
      <Layout>
        <div className="p-4 bg-amber-50 text-amber-800 rounded-lg">
          Los clientes no pueden crear solicitudes de préstamo. Contacte a un asesor.
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Nueva solicitud de préstamo</h1>

      <form
        onSubmit={handleSubmit}
        className="max-w-xl bg-white rounded-xl shadow border border-slate-100 p-6 space-y-4"
      >
        {error && (
          <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Cliente</label>
          <select
            value={form.cliente_id}
            onChange={(e) => setForm((f) => ({ ...f, cliente_id: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="">Seleccionar cliente</option>
            {clients.map((c) => (
              <option key={c.cliente_id} value={c.cliente_id}>
                {c.nombre} {c.apellido} - {c.email}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Monto principal (PEN)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.monto_principal}
            onChange={(e) => setForm((f) => ({ ...f, monto_principal: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Tasa de interés anual (%)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.tasa_interes_anual}
            onChange={(e) => setForm((f) => ({ ...f, tasa_interes_anual: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Plazo (meses)</label>
          <input
            type="number"
            min="1"
            value={form.plazo_meses}
            onChange={(e) => setForm((f) => ({ ...f, plazo_meses: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Fecha de desembolso
          </label>
          <input
            type="date"
            value={form.fecha_desembolso}
            onChange={(e) => setForm((f) => ({ ...f, fecha_desembolso: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Creando...' : 'Crear préstamo'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/loans')}
            className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Layout>
  );
}
