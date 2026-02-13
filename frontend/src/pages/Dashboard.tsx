import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { Loan, Alert, LoanOffer } from '../types';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [alDiaData, setAlDiaData] = useState<{ count: number; clients: { cliente_id: string; clienteNombre: string; loanId?: string; estado?: string }[] }>({ count: 0, clients: [] });
  const [offers, setOffers] = useState<LoanOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState<'pendientes' | 'morosos' | 'alDia' | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  useEffect(() => {
    api.loans
      .getAll()
      .then(setLoans)
      .catch(() => setLoans([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.alerts
      .getAll()
      .then((data) => setAlerts(data.sort((a, b) => b.mesesPendientes - a.mesesPendientes)))
      .catch(() => setAlerts([]));
  }, []);

  useEffect(() => {
    if (!user?.clienteId) {
      api.alerts
        .getAlDiaCount()
        .then((data) => setAlDiaData({ count: data.count, clients: data.clients || [] }))
        .catch(() => setAlDiaData({ count: 0, clients: [] }));
    }
  }, [user?.clienteId]);

  useEffect(() => {
    if (user?.role === 'Cliente' && user?.clienteId) {
      api.loanOffers
        .getMine()
        .then(setOffers)
        .catch(() => setOffers([]));
    }
  }, [user?.role, user?.clienteId]);

  const stats = {
    total: loans.length,
    pendientes: loans.filter((l) => l.estado === 'Pendiente').length,
    mora: alerts.length,
    activos: loans.filter((l) => l.estado === 'Activo').length,
    pagados: loans.filter((l) => l.estado === 'Pagado').length,
  };

  const pendientesClientes = (() => {
    const pendientes = loans.filter((l) => l.estado === 'Pendiente');
    const byCliente = pendientes.reduce<
      Record<string, { clienteNombre: string; count: number; loanId: string }>
    >((acc, l) => {
      const id = l.cliente_id;
      if (!acc[id]) acc[id] = { clienteNombre: l.clienteNombre ?? '—', count: 0, loanId: l._id };
      acc[id].count += 1;
      return acc;
    }, {});
    return Object.entries(byCliente).map(([cliente_id, data]) => ({ cliente_id, ...data }));
  })();

  const handleAcceptOffer = async (offerId: string) => {
    setAcceptingId(offerId);
    try {
      await api.loanOffers.accept(offerId);
      setOffers((prev) => prev.filter((o) => o._id !== offerId));
      navigate('/loans');
    } catch {
      setAcceptingId(null);
    } finally {
      setAcceptingId(null);
    }
  };

  const getLoanIdForAlert = (alert: Alert) => {
    const clienteId = alert.clienteId ?? user?.clienteId;
    if (!clienteId) return undefined;
    const activo = loans.find((l) => l.cliente_id === clienteId && l.estado === 'Activo');
    return (activo ?? loans.find((l) => l.cliente_id === clienteId))?._id;
  };

  return (
    <Layout>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">
        Bienvenido, {user?.nombre}
      </h1>

      {user?.role === 'Cliente' && offers.length > 0 && (
        <div className="mb-8 bg-white rounded-xl shadow border border-emerald-200 overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-emerald-50">
            <h2 className="text-lg font-semibold text-emerald-900 flex items-center gap-2">
              <span aria-hidden>🎁</span>
              Préstamos ofrecidos por tu asesor
            </h2>
            <p className="text-sm text-emerald-700 mt-1">
              Haz clic para aceptar y generar la solicitud al analista de riesgo
            </p>
          </div>
          <div className="p-4 space-y-3">
            {offers.map((offer) => (
              <button
                key={offer._id}
                type="button"
                onClick={() => handleAcceptOffer(offer._id)}
                disabled={acceptingId !== null}
                className="w-full p-4 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-left transition disabled:opacity-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-emerald-900">
                      S/ {offer.monto_principal.toFixed(2)} a {offer.plazo_meses} meses
                    </p>
                    <p className="text-sm text-emerald-700">
                      {acceptingId === offer._id ? 'Procesando...' : 'Clic para aceptar y enviar solicitud'}
                    </p>
                  </div>
                  <span className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-medium">
                    Aceptar
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="mb-8 bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-amber-50">
            <h2 className="text-lg font-semibold text-amber-900 flex items-center gap-2">
              <span aria-hidden>⚠️</span>
              Alertas de mora
              {alerts.length > 4 && (
                <span className="text-sm font-normal text-amber-700">
                  ({alerts.length} en total)
                </span>
              )}
            </h2>
          </div>
          <div className="overflow-x-auto overflow-y-auto max-h-64">
            {alerts.length === 1 && alerts[0].tipo === 'cliente' ? (
              <div className="p-4 text-amber-800">
                <p className="font-medium">{alerts[0].mensaje}</p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="sticky top-0 bg-slate-50 z-10">
                  <tr className="text-left text-sm text-slate-600">
                    <th className="p-3">Cliente</th>
                    <th className="p-3">Meses pendientes</th>
                    <th className="p-3">Mensaje</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((alert, i) => (
                    <tr key={i} className="border-t border-slate-100 hover:bg-amber-50/50">
                      <td className="p-3 font-medium text-slate-800">
                        {alert.clienteNombre ?? '—'}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-sm font-medium">
                          {alert.mesesPendientes}
                        </span>
                      </td>
                      <td className="p-3 text-slate-600">{alert.mensaje}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-4 border border-slate-100">
          <p className="text-slate-500 text-sm">Total Préstamos</p>
          <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen('pendientes')}
          className="bg-white rounded-xl shadow p-4 border border-slate-100 text-left hover:border-amber-300 hover:shadow-md transition cursor-pointer"
        >
          <p className="text-slate-500 text-sm">Pendientes</p>
          <p className="text-2xl font-bold text-amber-600">{stats.pendientes}</p>
        </button>
        <button
          type="button"
          onClick={() => setModalOpen('morosos')}
          className="bg-white rounded-xl shadow p-4 border border-slate-100 text-left hover:border-red-300 hover:shadow-md transition cursor-pointer"
        >
          <p className="text-slate-500 text-sm">Morosos</p>
          <p className="text-2xl font-bold text-red-600">{stats.mora}</p>
        </button>
        <button
          type="button"
          onClick={() => setModalOpen('alDia')}
          className="bg-white rounded-xl shadow p-4 border border-slate-100 text-left hover:border-green-300 hover:shadow-md transition cursor-pointer"
          title="Clientes con 0 cuotas atrasadas en los últimos 12 meses"
        >
          <p className="text-slate-500 text-sm">Al día</p>
          <p className="text-2xl font-bold text-green-600">{alDiaData.count}</p>
        </button>
        <div className="bg-white rounded-xl shadow p-4 border border-slate-100">
          <p className="text-slate-500 text-sm">Activos</p>
          <p className="text-2xl font-bold text-blue-600">{stats.activos}</p>
        </div>
        <div className="bg-white rounded-xl shadow p-4 border border-slate-100">
          <p className="text-slate-500 text-sm">Pagados</p>
          <p className="text-2xl font-bold text-green-600">{stats.pagados}</p>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={() => setModalOpen(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-xs sm:max-w-sm max-h-[85vh] overflow-hidden flex flex-col my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 min-w-0">
              <h3 className="text-lg font-semibold text-slate-800 truncate">
                {modalOpen === 'pendientes'
                  ? 'Préstamos pendientes'
                  : modalOpen === 'morosos'
                  ? 'Clientes morosos'
                  : 'Clientes al día'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto flex-1 p-4">
              {modalOpen === 'pendientes' ? (
                pendientesClientes.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No hay clientes con préstamos pendientes</p>
                ) : (
                  <ul className="space-y-2">
                    {pendientesClientes.map((item) => (
                      <li
                        key={item.cliente_id}
                        className="flex items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 min-w-0"
                      >
                        <Link
                          to={`/loans/${item.loanId}`}
                          onClick={() => setModalOpen(null)}
                          className="font-medium text-slate-800 truncate hover:text-blue-600 hover:underline"
                        >
                          {item.clienteNombre}
                        </Link>
                        <span className="text-sm text-slate-500 shrink-0">{item.count} préstamo(s)</span>
                      </li>
                    ))}
                  </ul>
                )
              ) : modalOpen === 'morosos' ? (
                alerts.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No hay clientes morosos</p>
                ) : (
                  <ul className="space-y-2">
                    {alerts.map((alert, i) => {
                      const loanId = getLoanIdForAlert(alert);
                      const nombre = alert.clienteNombre ?? user?.nombre ?? '—';
                      return (
                        <li
                          key={i}
                          className="flex items-center justify-between gap-2 p-3 rounded-lg bg-red-50 hover:bg-red-100 min-w-0"
                        >
                          {loanId ? (
                            <Link
                              to={`/loans/${loanId}`}
                              onClick={() => setModalOpen(null)}
                              className="font-medium text-slate-800 truncate hover:text-blue-600 hover:underline"
                            >
                              {nombre}
                            </Link>
                          ) : (
                            <span className="font-medium text-slate-800 truncate">{nombre}</span>
                          )}
                          <span className="px-2 py-1 rounded bg-red-100 text-red-800 text-sm font-medium shrink-0">
                            {alert.mesesPendientes} meses
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )
              ) : modalOpen === 'alDia' ? (
                alDiaData.clients.length === 0 ? (
                  <p className="text-slate-500 text-center py-8">No hay clientes al día</p>
                ) : (
                  <ul className="space-y-2">
                    {alDiaData.clients.map((item) => {
                      const isAsesor = ['AsesorComercial'].includes(user?.role || '');
                      const isAnalista = ['AnalistaRiesgo'].includes(user?.role || '');
                      const isAdmin = user?.role === 'Administrador';
                      const to = isAsesor
                        ? `/clients/${item.cliente_id}/rewards`
                        : isAnalista
                        ? `/clients/${item.cliente_id}/risk`
                        : isAdmin && item.loanId
                        ? `/loans/${item.loanId}`
                        : null;
                      return (
                        <li
                          key={item.cliente_id}
                          className="flex items-center justify-between gap-2 p-3 rounded-lg bg-green-50 hover:bg-green-100 min-w-0"
                        >
                          {to ? (
                            <Link
                              to={to}
                              onClick={() => setModalOpen(null)}
                              className="font-medium text-slate-800 truncate hover:text-emerald-600 hover:underline"
                            >
                              {item.clienteNombre}
                            </Link>
                          ) : (
                            <span className="font-medium text-slate-800 truncate">{item.clienteNombre}</span>
                          )}
                          {isAdmin && item.estado && (
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium shrink-0 ${
                                item.estado === 'Pendiente'
                                  ? 'bg-amber-100 text-amber-800'
                                  : item.estado === 'Activo'
                                  ? 'bg-blue-100 text-blue-800'
                                  : item.estado === 'Pagado'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {item.estado}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )
              ) : null}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-800">Préstamos recientes</h2>
          {['AsesorComercial', 'AnalistaRiesgo', 'Administrador'].includes(user?.role || '') && (
            <Link
              to="/loans/new"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              Nuevo préstamo
            </Link>
          )}
        </div>
        {loading ? (
          <div className="p-8 text-center text-slate-500">Cargando...</div>
        ) : loans.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No hay préstamos</div>
        ) : (
          <div className="overflow-x-auto overflow-y-auto max-h-64">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50 z-10">
                <tr className="text-left text-sm text-slate-600">
                  <th className="p-3">ID</th>
                  <th className="p-3">Cliente</th>
                  <th className="p-3">Monto (PEN)</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => (
                  <tr key={loan._id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-3 text-slate-800 font-mono text-sm">
                      {loan._id.slice(-8)}
                    </td>
                    <td className="p-3 text-slate-700">{loan.clienteNombre ?? '—'}</td>
                    <td className="p-3 text-slate-700">
                      S/ {loan.monto_principal.toFixed(2)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          loan.estado === 'Pendiente'
                            ? 'bg-amber-100 text-amber-800'
                            : loan.estado === 'Activo'
                            ? 'bg-blue-100 text-blue-800'
                            : loan.estado === 'Pagado'
                            ? 'bg-green-100 text-green-800'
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
