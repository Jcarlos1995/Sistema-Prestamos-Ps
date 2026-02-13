import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { ClientRewardsProfile as ClientRewardsProfileType } from '../types';

export default function ClientRewardsProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = useState<ClientRewardsProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [popupOpen, setPopupOpen] = useState(false);
  const [offerForm, setOfferForm] = useState({ monto_principal: '', plazo_meses: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.clients
      .getRewardsProfile(id)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api.loanOffers.create({
        cliente_id: id!,
        monto_principal: Number(offerForm.monto_principal),
        plazo_meses: Number(offerForm.plazo_meses),
      });
      setPopupOpen(false);
      setOfferForm({ monto_principal: '', plazo_meses: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar oferta');
    } finally {
      setSending(false);
    }
  };

  if (user?.role !== 'AsesorComercial' && user?.role !== 'Administrador') {
    return (
      <Layout>
        <div className="p-4 bg-amber-50 text-amber-800 rounded-lg">
          Solo el asesor comercial puede ver el perfil de premios.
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

  const { client, totalLoans, cuotasAtrasadas, canSendOffer, canSendOfferReason, lastLoan } = data;

  const isAtrasado = (fechaVencimiento: string) => {
    const vencimiento = new Date(fechaVencimiento);
    const hoy = new Date();
    vencimiento.setHours(0, 0, 0, 0);
    hoy.setHours(0, 0, 0, 0);
    return vencimiento < hoy;
  };

  const getEstadoCuota = (estado: string, fechaVencimiento: string) => {
    if (estado === 'Pagado') return { label: 'Pagado', className: 'text-green-600' };
    if (isAtrasado(fechaVencimiento)) return { label: 'Atrasado', className: 'text-red-600 font-medium' };
    return { label: 'Pendiente', className: 'text-amber-600' };
  };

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
          Perfil de premios — {client.nombre} {client.apellido}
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
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Resumen para premios</h2>
          <dl className="space-y-3">
            <div className="flex justify-between items-center">
              <dt className="text-slate-500">Total de préstamos</dt>
              <dd className="text-xl font-bold text-slate-800">{totalLoans}</dd>
            </div>
            <div className="flex justify-between items-center">
              <dt className="text-slate-500">Cuotas atrasadas (últimos 12 meses)</dt>
              <dd className={`text-xl font-bold ${cuotasAtrasadas === 0 ? 'text-green-600' : 'text-amber-600'}`}>
                {cuotasAtrasadas}
              </dd>
            </div>
            {canSendOffer && (
              <div className="pt-4">
                <button
                  onClick={() => setPopupOpen(true)}
                  className="w-full px-4 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold"
                >
                  Enviar préstamo
                </button>
              </div>
            )}
          </dl>
        </div>
      </div>

      {!canSendOffer && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800">
          {canSendOfferReason === 'primerCuotaPendiente'
            ? 'Este cliente tiene un préstamo activo y aún no ha realizado su primer pago. No puede recibir ofertas hasta comenzar a pagar.'
            : 'Este cliente tiene cuotas atrasadas en los últimos 12 meses. No puede recibir ofertas de préstamo hasta estar al día.'}
        </div>
      )}

      {lastLoan && (
        <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-800">
              Historial del último préstamo
            </h2>
            <Link
              to={`/loans/${lastLoan._id}`}
              className="text-blue-600 hover:underline text-sm font-medium"
            >
              Ver detalle completo →
            </Link>
          </div>
          <div className="p-4">
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-sm">
              <div>
                <dt className="text-slate-500">Monto</dt>
                <dd className="font-medium">S/ {lastLoan.monto_principal.toFixed(2)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Plazo</dt>
                <dd className="font-medium">{lastLoan.plazo_meses} meses</dd>
              </div>
              <div>
                <dt className="text-slate-500">Desembolso</dt>
                <dd className="font-medium">{new Date(lastLoan.fecha_desembolso).toLocaleDateString('es-PE')}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Estado</dt>
                <dd>
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      lastLoan.estado === 'Pendiente'
                        ? 'bg-amber-100 text-amber-800'
                        : lastLoan.estado === 'Activo'
                        ? 'bg-blue-100 text-blue-800'
                        : lastLoan.estado === 'Pagado'
                        ? 'bg-green-100 text-green-800'
                        : lastLoan.estado === 'Rechazado'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {lastLoan.estado}
                  </span>
                </dd>
              </div>
            </dl>
            {lastLoan.planPagos && lastLoan.planPagos.length > 0 && (
              <div className="overflow-x-auto overflow-y-auto max-h-64">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-500 text-left">
                      <th className="p-2">#</th>
                      <th className="p-2">Vencimiento</th>
                      <th className="p-2">Cuota</th>
                      <th className="p-2">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lastLoan.planPagos.map((c) => (
                      <tr key={c.numeroCuota} className="border-t border-slate-100">
                        <td className="p-2">{c.numeroCuota}</td>
                        <td className="p-2">
                          {new Date(c.fechaVencimiento).toLocaleDateString('es-PE')}
                        </td>
                        <td className="p-2">S/ {c.cuotaTotal.toFixed(2)}</td>
                        <td className="p-2">
                          <span className={getEstadoCuota(c.estado, c.fechaVencimiento).className}>
                            {getEstadoCuota(c.estado, c.fechaVencimiento).label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {(!lastLoan.planPagos || lastLoan.planPagos.length === 0) && (
              <p className="text-slate-500 text-sm">
                Este préstamo aún no tiene plan de pagos generado (estado: {lastLoan.estado}).
              </p>
            )}
          </div>
        </div>
      )}

      {!lastLoan && totalLoans === 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-600">
          Este cliente aún no tiene préstamos.
        </div>
      )}

      {popupOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => !sending && setPopupOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Enviar préstamo a {client.nombre} {client.apellido}</h3>
            <p className="text-sm text-slate-600 mb-4">
              El cliente recibirá una notificación. Al aceptarla, se generará automáticamente la solicitud para el analista.
            </p>
            <form onSubmit={handleSendOffer} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Monto (S/)</label>
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={offerForm.monto_principal}
                  onChange={(e) => setOfferForm((f) => ({ ...f, monto_principal: e.target.value }))}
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
                  value={offerForm.plazo_meses}
                  onChange={(e) => setOfferForm((f) => ({ ...f, plazo_meses: e.target.value }))}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium disabled:opacity-50"
                >
                  {sending ? 'Enviando...' : 'Enviar'}
                </button>
                <button
                  type="button"
                  onClick={() => !sending && setPopupOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
