import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { ClientRiskProfile as ClientRiskProfileType } from '../types';

export default function ClientRiskProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<ClientRiskProfileType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.clients
      .getRiskProfile(id)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (user?.role !== 'AnalistaRiesgo' && user?.role !== 'Administrador') {
    return (
      <Layout>
        <div className="p-4 bg-amber-50 text-amber-800 rounded-lg">
          Solo el analista de riesgo puede ver el perfil de riesgo.
        </div>
      </Layout>
    );
  }

  if (loading || !data) {
    return (
      <Layout>
        <div className="p-8 text-center text-slate-500">
          {loading ? 'Cargando...' : 'Cliente no encontrado'}
        </div>
      </Layout>
    );
  }

  const { client, totalLoans, lateMonthsHistory } = data;
  const totalAtrasados = lateMonthsHistory.reduce((sum, m) => sum + m.atrasados, 0);

  return (
    <Layout>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <button
          onClick={() => navigate('/clients')}
          className="text-slate-600 hover:text-slate-800"
        >
          ← Volver
        </button>
        <h1 className="text-2xl font-bold text-slate-800">
          Perfil de riesgo — {client.nombre} {client.apellido}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Datos del cliente</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Nombre</dt>
              <dd className="font-medium">{client.nombre} {client.apellido}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Email</dt>
              <dd>{client.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Teléfono</dt>
              <dd>{client.telefono}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-white rounded-xl shadow border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Resumen crediticio</h2>
          <dl className="space-y-3">
            <div className="flex justify-between items-center">
              <dt className="text-slate-500">Total de préstamos</dt>
              <dd className="text-xl font-bold text-slate-800">{totalLoans}</dd>
            </div>
            <div className="flex justify-between items-center">
              <dt className="text-slate-500">Cuotas atrasadas (últimos 12 meses)</dt>
              <dd className={`text-xl font-bold ${totalAtrasados > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {totalAtrasados}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800">
            Historial de meses atrasados (últimos 12 meses)
          </h2>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-96">
          <table className="w-full">
            <thead className="sticky top-0 bg-slate-50 z-10">
              <tr className="text-left text-sm text-slate-600">
                <th className="p-3">Mes</th>
                <th className="p-3">Cuotas atrasadas</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {lateMonthsHistory.map((row) => (
                <tr key={row.month} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-3 font-medium text-slate-800">{row.mesLabel}</td>
                  <td className="p-3">{row.atrasados}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        row.atrasados > 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {row.atrasados > 0 ? 'Con atrasos' : 'Al día'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
