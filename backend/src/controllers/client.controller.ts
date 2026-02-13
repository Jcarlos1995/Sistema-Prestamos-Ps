import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Client } from '../models/Client.model';
import { Loan } from '../models/Loan.model';
import { Invoice } from '../models/Invoice.model';
import { UserRole } from '../types';

export const getAllClients = async (req: Request, res: Response): Promise<void> => {
  try {
    if (req.user!.role === 'Cliente') {
      const client = await Client.findOne({ cliente_id: req.user!.clienteId });
      if (!client) {
        res.json([]);
        return;
      }
      res.json([client]);
      return;
    }

    const clients = await Client.find().sort({ createdAt: -1 });
    res.json(clients);
  } catch (error) {
    console.error('GetAllClients error:', error);
    res.status(500).json({ error: 'Error al obtener clientes' });
  }
};

export const getClientRewardsProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await Client.findOne({ cliente_id: id }).lean();

    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    const totalLoans = await Loan.countDocuments({ cliente_id: id });

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const invoices = await Invoice.find({
      cliente_id: id,
      fechaVencimiento: { $gte: twelveMonthsAgo, $lte: today },
    }).lean();

    let cuotasAtrasadas = 0;
    for (const inv of invoices) {
      const venc = new Date(inv.fechaVencimiento);
      if (venc < today) cuotasAtrasadas++;
    }

    const lastLoan = await Loan.findOne({ cliente_id: id })
      .sort({ createdAt: -1 })
      .lean();

    let canSendOffer = cuotasAtrasadas === 0;
    let canSendOfferReason: 'cuotasAtrasadas' | 'primerCuotaPendiente' | null = null;
    if (!canSendOffer) {
      canSendOfferReason = 'cuotasAtrasadas';
    } else if (lastLoan?.planPagos?.length) {
      const firstCuota = [...(lastLoan.planPagos || [])].sort(
        (a, b) => a.numeroCuota - b.numeroCuota
      )[0];
      if (firstCuota?.estado === 'Pendiente') {
        canSendOffer = false;
        canSendOfferReason = 'primerCuotaPendiente';
      }
    }

    res.json({
      client: {
        cliente_id: client.cliente_id,
        nombre: client.nombre,
        apellido: client.apellido,
        email: client.email,
        telefono: client.telefono,
      },
      totalLoans,
      cuotasAtrasadas,
      canSendOffer,
      canSendOfferReason,
      lastLoan: lastLoan
        ? {
            _id: lastLoan._id.toString(),
            monto_principal: lastLoan.monto_principal,
            plazo_meses: lastLoan.plazo_meses,
            estado: lastLoan.estado,
            fecha_desembolso: lastLoan.fecha_desembolso,
            planPagos: lastLoan.planPagos || [],
          }
        : null,
    });
  } catch (error) {
    console.error('GetClientRewardsProfile error:', error);
    res.status(500).json({ error: 'Error al obtener perfil de premios' });
  }
};

export const getClientRiskProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await Client.findOne({ cliente_id: id }).lean();

    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    const totalLoans = await Loan.countDocuments({ cliente_id: id });

    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const invoices = await Invoice.find({
      cliente_id: id,
      fechaVencimiento: { $gte: twelveMonthsAgo, $lte: today },
    }).lean();

    const lateByMonth: Record<string, number> = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - (11 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      lateByMonth[key] = 0;
    }

    const monthNames = [
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
    ];

    for (const inv of invoices) {
      const venc = new Date(inv.fechaVencimiento);
      if (venc < today) {
        const key = `${venc.getFullYear()}-${String(venc.getMonth() + 1).padStart(2, '0')}`;
        if (lateByMonth[key] !== undefined) {
          lateByMonth[key]++;
        }
      }
    }

    const lateMonthsHistory = Object.entries(lateByMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, count]) => {
        const [y, m] = month.split('-').map(Number);
        return {
          month,
          mesLabel: `${monthNames[m - 1]} ${y}`,
          atrasados: count,
        };
      });

    res.json({
      client: {
        cliente_id: client.cliente_id,
        nombre: client.nombre,
        apellido: client.apellido,
        email: client.email,
        telefono: client.telefono,
      },
      totalLoans,
      lateMonthsHistory,
    });
  } catch (error) {
    console.error('GetClientRiskProfile error:', error);
    res.status(500).json({ error: 'Error al obtener perfil de riesgo' });
  }
};

export const getClientById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await Client.findOne({ cliente_id: id });

    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    if (req.user!.role === 'Cliente' && client.cliente_id !== req.user!.clienteId) {
      res.status(403).json({ error: 'Acceso denegado' });
      return;
    }

    res.json(client);
  } catch (error) {
    console.error('GetClientById error:', error);
    res.status(500).json({ error: 'Error al obtener cliente' });
  }
};

export const createClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const { nombre, apellido, email, telefono, direccion } = req.body;

    if (!nombre || !apellido || !email || !telefono || !direccion) {
      res.status(400).json({ error: 'Todos los campos son requeridos' });
      return;
    }

    const cliente_id = uuidv4();
    const client = new Client({
      cliente_id,
      nombre,
      apellido,
      email,
      telefono,
      direccion,
    });

    await client.save();
    res.status(201).json(client);
  } catch (error) {
    console.error('CreateClient error:', error);
    res.status(500).json({ error: 'Error al crear cliente' });
  }
};

export const updateClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { nombre, apellido, email, telefono, direccion } = req.body;

    const client = await Client.findOne({ cliente_id: id });
    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    if (req.user!.role === 'Cliente') {
      res.status(403).json({ error: 'Los clientes no pueden modificar datos' });
      return;
    }

    if (nombre !== undefined) client.nombre = nombre;
    if (apellido !== undefined) client.apellido = apellido;
    if (email !== undefined) client.email = email;
    if (telefono !== undefined) client.telefono = telefono;
    if (direccion !== undefined) client.direccion = direccion;

    await client.save();
    res.json(client);
  } catch (error) {
    console.error('UpdateClient error:', error);
    res.status(500).json({ error: 'Error al actualizar cliente' });
  }
};

export const deleteClient = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await Client.findOneAndDelete({ cliente_id: id });

    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    res.json({ message: 'Cliente eliminado correctamente' });
  } catch (error) {
    console.error('DeleteClient error:', error);
    res.status(500).json({ error: 'Error al eliminar cliente' });
  }
};
