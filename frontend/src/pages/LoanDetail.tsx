import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { Loan, Invoice } from '../types';

export default function LoanDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.loans
      .getById(id)
      .then((l) => {
        setLoan(l);
        if (l.estado === 'Activo' || l.estado === 'Pagado') {
          return api.loans.getInvoices(id).then(setInvoices);
        }
      })
      .catch(() => setLoan(null))
      .finally(() => setLoading(false));
  }, [id]);

  const canApprove = ['Administrador', 'AnalistaRiesgo'].includes(user?.role || '');
  const handleApprove = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await api.loans.approve(id);
      const updated = await api.loans.getById(id);
      setLoan(updated);
      const inv = await api.loans.getInvoices(id);
      setInvoices(inv);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      await api.loans.reject(id);
      const updated = await api.loans.getById(id);
      setLoan(updated);
    } finally {
      setActionLoading(false);
    }
  };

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

  const downloadInvoice = (inv: Invoice) => {
    const content = `
FACTURA: ${inv.numeroFactura}
Préstamo: ${inv.loan_id}
Cliente: ${inv.cliente_id}
Cuota: ${inv.numeroCuota}
Monto: S/ ${inv.monto.toFixed(2)}
Fecha emisión: ${new Date(inv.fechaEmision).toLocaleDateString('es-PE')}
Fecha vencimiento: ${new Date(inv.fechaVencimiento).toLocaleDateString('es-PE')}
Estado: ${inv.estado}
    `.trim();
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `factura-${inv.numeroFactura}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !loan) {
    return (
      <Layout>
        <div className="p-8 text-center text-slate-500">
          {loading ? 'Cargando...' : 'Préstamo no encontrado'}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <button
          onClick={() => navigate('/loans')}
          className="text-slate-600 hover:text-slate-800"
        >
          ← Volver
        </button>
        <h1 className="text-2xl font-bold text-slate-800">Préstamo #{loan._id.slice(-8)}</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Detalles</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Cliente</dt>
              <dd>{loan.clienteNombre ?? '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Monto principal</dt>
              <dd>S/ {loan.monto_principal.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tasa anual</dt>
              <dd>{loan.tasa_interes_anual}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Plazo</dt>
              <dd>{loan.plazo_meses} meses</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Fecha desembolso</dt>
              <dd>{new Date(loan.fecha_desembolso).toLocaleDateString('es-PE')}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Estado</dt>
              <dd>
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
              </dd>
            </div>
          </dl>
          {canApprove && loan.estado === 'Pendiente' && (
            <div className="mt-4 flex gap-2">
              <button
                onClick={handleApprove}
                disabled={actionLoading}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                Aprobar
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                Rechazar
              </button>
            </div>
          )}
        </div>

        {loan.planPagos && loan.planPagos.length > 0 && (
          <div className="bg-white rounded-xl shadow border border-slate-100 p-6">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Plan de pagos</h2>
            <div className="overflow-x-auto overflow-y-auto max-h-64">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white z-10">
                  <tr className="text-slate-500 text-left">
                    <th className="p-2">#</th>
                    <th className="p-2">Vencimiento</th>
                    <th className="p-2">Cuota</th>
                    <th className="p-2">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {loan.planPagos.map((c) => (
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
          </div>
        )}
      </div>

      {invoices.length > 0 && (
        <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
          <h2 className="text-lg font-semibold text-slate-800 p-4 border-b border-slate-100">
            Facturas
          </h2>
          <div className="overflow-x-auto overflow-y-auto max-h-64">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50 z-10">
                <tr className="bg-slate-50 text-left text-sm text-slate-600">
                  <th className="p-3">Nº Factura</th>
                  <th className="p-3">Cuota</th>
                  <th className="p-3">Monto</th>
                  <th className="p-3">Vencimiento</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Acción</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv._id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-3 font-mono text-sm">{inv.numeroFactura}</td>
                    <td className="p-3">{inv.numeroCuota}</td>
                    <td className="p-3">S/ {inv.monto.toFixed(2)}</td>
                    <td className="p-3">
                      {new Date(inv.fechaVencimiento).toLocaleDateString('es-PE')}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          inv.estado === 'Pagado'
                            ? 'bg-green-100 text-green-800'
                            : isAtrasado(inv.fechaVencimiento)
                            ? 'bg-red-100 text-red-800 font-medium'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.estado === 'Pagado' ? 'Pagado' : isAtrasado(inv.fechaVencimiento) ? 'Atrasado' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => downloadInvoice(inv)}
                        className="text-blue-600 hover:underline text-sm"
                      >
                        Descargar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
