import { Request, Response } from 'express';
import { Invoice } from '../models/Invoice.model';
import { Client } from '../models/Client.model';
import { Loan } from '../models/Loan.model';

function esAtrasado(fechaVencimiento: Date): boolean {
  const venc = new Date(fechaVencimiento);
  const hoy = new Date();
  const vencStr = `${venc.getFullYear()}-${String(venc.getMonth() + 1).padStart(2, '0')}-${String(venc.getDate()).padStart(2, '0')}`;
  const hoyStr = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  return vencStr < hoyStr;
}

export const getAlerts = async (req: Request, res: Response): Promise<void> => {
  try {
    const pendingInvoices = await Invoice.find({ estado: 'Pendiente' })
      .select('cliente_id fechaVencimiento')
      .lean();

    const countByCliente = pendingInvoices.reduce<Record<string, number>>((acc, inv) => {
      if (esAtrasado(inv.fechaVencimiento)) {
        acc[inv.cliente_id] = (acc[inv.cliente_id] || 0) + 1;
      }
      return acc;
    }, {});

    const clientesConAlerta = Object.entries(countByCliente).filter(([, count]) => count > 2);

    if (clientesConAlerta.length === 0) {
      res.json([]);
      return;
    }

    if (req.user!.role === 'Cliente') {
      const clienteId = req.user!.clienteId;
      if (!clienteId || !countByCliente[clienteId] || countByCliente[clienteId] <= 2) {
        res.json([]);
        return;
      }
      const meses = countByCliente[clienteId];
      res.json([
        {
          tipo: 'cliente',
          mensaje: `Tienes ${meses} cuotas pendientes de pago. Realiza el pago lo más inmediatamente posible.`,
          mesesPendientes: meses,
        },
      ]);
      return;
    }

    if (['Administrador', 'AnalistaRiesgo', 'AsesorComercial'].includes(req.user!.role)) {
      const clienteIds = clientesConAlerta.map(([id]) => id);
      const clients = await Client.find({ cliente_id: { $in: clienteIds } })
        .select('cliente_id nombre apellido')
        .lean();
      const clientMap = Object.fromEntries(
        clients.map((c) => [c.cliente_id, `${c.nombre} ${c.apellido}`])
      );

      const alerts = clientesConAlerta.map(([clienteId, meses]) => ({
        tipo: 'admin',
        clienteId,
        clienteNombre: clientMap[clienteId] || '—',
        mensaje: `El cliente "${clientMap[clienteId] || '—'}" tiene una deuda de ${meses} meses pendientes.`,
        mesesPendientes: meses,
      }));

      res.json(alerts);
      return;
    }

    res.json([]);
  } catch (error) {
    console.error('GetAlerts error:', error);
    res.status(500).json({ error: 'Error al obtener alertas' });
  }
};

export const getAlDiaCount = async (req: Request, res: Response): Promise<void> => {
  try {
    if (req.user!.role === 'Cliente') {
      res.json({ count: 0, clients: [] });
      return;
    }

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const invoices = await Invoice.find({
      fechaVencimiento: { $gte: twelveMonthsAgo, $lte: today },
    })
      .select('cliente_id fechaVencimiento')
      .lean();

    const lateByCliente: Record<string, number> = {};
    for (const inv of invoices) {
      const venc = new Date(inv.fechaVencimiento);
      if (venc < today) {
        lateByCliente[inv.cliente_id] = (lateByCliente[inv.cliente_id] || 0) + 1;
      }
    }

    const clientesConCronogramaActivo = await Loan.distinct('cliente_id', {
      'planPagos.0': { $exists: true },
    });
    const clienteIdsAlDia = clientesConCronogramaActivo.filter(
      (cid) => (lateByCliente[cid] || 0) === 0
    );

    if (clienteIdsAlDia.length === 0) {
      res.json({ count: 0, clients: [] });
      return;
    }

    const clients = await Client.find({ cliente_id: { $in: clienteIdsAlDia } })
      .select('cliente_id nombre apellido')
      .lean();
    const clientMap = Object.fromEntries(
      clients.map((c) => [c.cliente_id, `${c.nombre} ${c.apellido}`])
    );

    const loansByCliente = await Loan.find({ cliente_id: { $in: clienteIdsAlDia } })
      .sort({ createdAt: -1 })
      .select('cliente_id _id estado')
      .lean();

    const loanIdByCliente: Record<string, { loanId: string; estado: string }> = {};
    for (const loan of loansByCliente) {
      if (!loanIdByCliente[loan.cliente_id]) {
        loanIdByCliente[loan.cliente_id] = {
          loanId: loan._id.toString(),
          estado: loan.estado,
        };
      }
    }

    const clientsList = clienteIdsAlDia.map((cliente_id) => ({
      cliente_id,
      clienteNombre: clientMap[cliente_id] || '—',
      loanId: loanIdByCliente[cliente_id]?.loanId,
      estado: loanIdByCliente[cliente_id]?.estado,
    }));

    res.json({ count: clientsList.length, clients: clientsList });
  } catch (error) {
    console.error('GetAlDiaCount error:', error);
    res.status(500).json({ error: 'Error al obtener clientes al día' });
  }
};
