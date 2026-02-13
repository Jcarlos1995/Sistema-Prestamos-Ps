import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';

export default function LoanRequestForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState({
    monto_principal: '',
    plazo_meses: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.loans.request({
        monto_principal: Number(form.monto_principal),
        plazo_meses: Number(form.plazo_meses),
      });
      navigate('/loans');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al solicitar préstamo');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'Cliente') {
    return (
      <Layout>
        <div className="p-4 bg-amber-50 text-amber-800 rounded-lg">
          Solo los clientes pueden solicitar préstamos desde aquí.
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Solicitar préstamo</h1>

      <form
        onSubmit={handleSubmit}
        className="max-w-xl bg-white rounded-xl shadow border border-slate-100 p-6 space-y-4"
      >
        <p className="text-slate-600 text-sm mb-4">
          Completa los datos. Un asesor revisará tu solicitud y la enviará al analista de riesgo para su aprobación.
        </p>
        {error && (
          <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Monto solicitado (S/)</label>
          <input
            type="number"
            min="100"
            step="100"
            value={form.monto_principal}
            onChange={(e) => setForm((f) => ({ ...f, monto_principal: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Plazo (meses)</label>
          <input
            type="number"
            min="1"
            max="60"
            value={form.plazo_meses}
            onChange={(e) => setForm((f) => ({ ...f, plazo_meses: e.target.value }))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
            required
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium disabled:opacity-50"
          >
            {loading ? 'Enviando...' : 'Enviar solicitud'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/loans')}
            className="px-6 py-2.5 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancelar
          </button>
        </div>
      </form>
    </Layout>
  );
}
