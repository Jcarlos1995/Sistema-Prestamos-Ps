import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { Loan } from '../types';

export default function Loans() {
  const { user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    api.loans
      .getAll()
      .then(setLoans)
      .catch(() => setLoans([]))
      .finally(() => setLoading(false));
  }, []);

  const canCreate = ['AsesorComercial', 'AnalistaRiesgo', 'Administrador'].includes(user?.role || '');
  const canRequest = user?.role === 'Cliente' && user?.clienteId && loans.length === 0;
  const filtered = filter
    ? loans.filter(
        (l) =>
          l.estado.toLowerCase().includes(filter.toLowerCase()) ||
          (l.clienteNombre?.toLowerCase().includes(filter.toLowerCase()) ?? false)
      )
    : loans;

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Préstamos</h1>
        {canCreate && (
          <Link
            to="/loans/new"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Nuevo préstamo
          </Link>
        )}
      </div>

      {!user?.clienteId && (
        <div className="mb-4">
          <input
            type="text"
            placeholder="Filtrar por estado o cliente..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full sm:w-64 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}

      <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Cargando...</div>
        ) : canRequest ? (
          <div className="p-12 flex flex-col items-center justify-center min-h-[280px]">
            <p className="text-slate-600 mb-6 text-center">
              Aún no tienes préstamos. Solicita uno y un asesor revisará tu solicitud.
            </p>
            <Link
              to="/loans/request"
              className="px-8 py-4 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 font-semibold text-lg shadow-lg transition"
            >
              Requerir Préstamo
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No hay préstamos</div>
        ) : (
          <div className="overflow-x-auto overflow-y-auto max-h-[48rem]">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50 z-10">
                <tr className="bg-slate-50 text-left text-sm text-slate-600">
                  <th className="p-3">ID</th>
                  <th className="p-3 hidden sm:table-cell">Cliente</th>
                  <th className="p-3">Monto (PEN)</th>
                  <th className="p-3">Plazo</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((loan) => (
                  <tr key={loan._id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-3 font-mono text-sm text-slate-800">
                      {loan._id.slice(-8)}
                    </td>
                    <td className="p-3 hidden sm:table-cell text-slate-600">
                      {loan.clienteNombre ?? '—'}
                    </td>
                    <td className="p-3 text-slate-700">
                      S/ {loan.monto_principal.toFixed(2)}
                    </td>
                    <td className="p-3 text-slate-600">{loan.plazo_meses} meses</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          loan.estado === 'Pendiente'
                            ? 'bg-amber-100 text-amber-800'
                            : loan.estado === 'Activo'
                            ? 'bg-blue-100 text-blue-800'
                            : loan.estado === 'Pagado'
                            ? 'bg-green-100 text-green-800'
                            : loan.estado === 'Rechazado'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {loan.estado}
                      </span>
                    </td>
                    <td className="p-3">
                      <Link
                        to={`/loans/${loan._id}`}
                        className="text-blue-600 hover:underline text-sm"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
