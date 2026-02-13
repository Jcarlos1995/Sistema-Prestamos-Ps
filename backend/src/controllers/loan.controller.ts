import { Request, Response } from 'express';
import { Loan } from '../models/Loan.model';
import { LoanOffer } from '../models/LoanOffer.model';
import { Invoice } from '../models/Invoice.model';
import { Client } from '../models/Client.model';
import { calculatePaymentPlan } from '../utils/loanCalculator';
import { UserRole } from '../types';

const roundPEN = (n: number) => Math.round(n * 100) / 100;

export const getAllLoans = async (req: Request, res: Response): Promise<void> => {
  try {
    let query: Record<string, string> = {};

    if (req.user!.role === 'Cliente') {
      if (!req.user!.clienteId) {
        res.json([]);
        return;
      }
      query.cliente_id = req.user!.clienteId;
    }

    const loans = await Loan.find(query).sort({ createdAt: -1 }).lean();
    const clienteIds = [...new Set(loans.map((l) => l.cliente_id))];
    const clients = await Client.find({ cliente_id: { $in: clienteIds } }).select('cliente_id nombre apellido').lean();
    const clientMap = Object.fromEntries(clients.map((c) => [c.cliente_id, `${c.nombre} ${c.apellido}`]));

    const loansWithNombre = loans.map((l) => ({
      ...l,
      clienteNombre: clientMap[l.cliente_id] || '—',
    }));

    res.json(loansWithNombre);
  } catch (error) {
    console.error('GetAllLoans error:', error);
    res.status(500).json({ error: 'Error al obtener préstamos' });
  }
};

export const getLoanById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const loan = await Loan.findById(id).lean();

    if (!loan) {
      res.status(404).json({ error: 'Préstamo no encontrado' });
      return;
    }

    if (req.user!.role === 'Cliente' && loan.cliente_id !== req.user!.clienteId) {
      res.status(403).json({ error: 'Acceso denegado' });
      return;
    }

    const client = await Client.findOne({ cliente_id: loan.cliente_id }).select('nombre apellido').lean();
    const clienteNombre = client ? `${client.nombre} ${client.apellido}` : '—';

    res.json({ ...loan, clienteNombre });
  } catch (error) {
    console.error('GetLoanById error:', error);
    res.status(500).json({ error: 'Error al obtener préstamo' });
  }
};

export const createLoanRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const clienteId = req.user!.clienteId;
    if (!clienteId) {
      res.status(400).json({ error: 'Usuario sin cliente asociado' });
      return;
    }

    const { monto_principal, plazo_meses } = req.body;
    if (monto_principal == null || !plazo_meses) {
      res.status(400).json({ error: 'Monto y plazo son requeridos' });
      return;
    }

    const client = await Client.findOne({ cliente_id: clienteId });
    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    const monto = roundPEN(Number(monto_principal));
    const plazo = Number(plazo_meses);
    if (monto <= 0 || plazo <= 0) {
      res.status(400).json({ error: 'Monto y plazo deben ser positivos' });
      return;
    }

    const loan = new Loan({
      cliente_id: clienteId,
      monto_principal: monto,
      tasa_interes_anual: 18,
      plazo_meses: plazo,
      fecha_desembolso: new Date(),
      estado: 'Pendiente',
    });

    await loan.save();
    res.status(201).json(loan);
  } catch (error) {
    console.error('CreateLoanRequest error:', error);
    res.status(500).json({ error: 'Error al solicitar préstamo' });
  }
};

export const createLoan = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cliente_id, monto_principal, tasa_interes_anual, plazo_meses, fecha_desembolso } = req.body;

    if (!cliente_id || monto_principal == null || !tasa_interes_anual || !plazo_meses || !fecha_desembolso) {
      res.status(400).json({ error: 'Todos los campos son requeridos' });
      return;
    }

    const client = await Client.findOne({ cliente_id });
    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    const monto = roundPEN(Number(monto_principal));
    const tasa = roundPEN(Number(tasa_interes_anual));
    const plazo = Number(plazo_meses);
    const fechaDes = new Date(fecha_desembolso);

    const loan = new Loan({
      cliente_id,
      monto_principal: monto,
      tasa_interes_anual: tasa,
      plazo_meses: plazo,
      fecha_desembolso: fechaDes,
      estado: 'Pendiente',
    });

    await loan.save();
    res.status(201).json(loan);
  } catch (error) {
    console.error('CreateLoan error:', error);
    res.status(500).json({ error: 'Error al crear préstamo' });
  }
};

export const approveLoan = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const loan = await Loan.findById(id);

    if (!loan) {
      res.status(404).json({ error: 'Préstamo no encontrado' });
      return;
    }

    if (loan.estado !== 'Pendiente') {
      res.status(400).json({ error: 'Solo se pueden aprobar préstamos en estado Pendiente' });
      return;
    }

    const planPagos = calculatePaymentPlan(
      loan.monto_principal,
      loan.tasa_interes_anual,
      loan.plazo_meses,
      loan.fecha_desembolso
    );

    loan.planPagos = planPagos;
    loan.estado = 'Activo';
    await loan.save();

    let invoiceCounter = 1;
    for (const cuota of planPagos) {
      const numeroFactura = `FAC-${loan._id.toString().slice(-8)}-${String(invoiceCounter).padStart(3, '0')}`;
      await Invoice.create({
        loan_id: loan._id.toString(),
        cliente_id: loan.cliente_id,
        numeroFactura,
        numeroCuota: cuota.numeroCuota,
        monto: cuota.cuotaTotal,
        fechaEmision: new Date(),
        fechaVencimiento: cuota.fechaVencimiento,
        estado: 'Pendiente',
      });
      invoiceCounter++;
    }

    res.json(loan);
  } catch (error) {
    console.error('ApproveLoan error:', error);
    res.status(500).json({ error: 'Error al aprobar préstamo' });
  }
};

export const rejectLoan = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const loan = await Loan.findByIdAndUpdate(id, { estado: 'Rechazado' }, { new: true });

    if (!loan) {
      res.status(404).json({ error: 'Préstamo no encontrado' });
      return;
    }

    res.json(loan);
  } catch (error) {
    console.error('RejectLoan error:', error);
    res.status(500).json({ error: 'Error al rechazar préstamo' });
  }
};

export const createLoanOffer = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cliente_id, monto_principal, plazo_meses } = req.body;

    if (!cliente_id || monto_principal == null || !plazo_meses) {
      res.status(400).json({ error: 'Cliente, monto y plazo son requeridos' });
      return;
    }

    const client = await Client.findOne({ cliente_id });
    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    const monto = roundPEN(Number(monto_principal));
    const plazo = Number(plazo_meses);
    if (monto <= 0 || plazo <= 0) {
      res.status(400).json({ error: 'Monto y plazo deben ser positivos' });
      return;
    }

    const offer = new LoanOffer({
      cliente_id,
      monto_principal: monto,
      plazo_meses: plazo,
      estado: 'Pendiente',
      asesor_id: req.user!.userId,
    });

    await offer.save();
    res.status(201).json(offer);
  } catch (error) {
    console.error('CreateLoanOffer error:', error);
    res.status(500).json({ error: 'Error al enviar oferta' });
  }
};

export const getMyLoanOffers = async (req: Request, res: Response): Promise<void> => {
  try {
    const clienteId = req.user!.clienteId;
    if (!clienteId) {
      res.json([]);
      return;
    }

    const offers = await LoanOffer.find({
      cliente_id: clienteId,
      estado: 'Pendiente',
    })
      .sort({ createdAt: -1 })
      .lean();

    res.json(offers);
  } catch (error) {
    console.error('GetMyLoanOffers error:', error);
    res.status(500).json({ error: 'Error al obtener ofertas' });
  }
};

export const acceptLoanOffer = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const clienteId = req.user!.clienteId;

    if (!clienteId) {
      res.status(400).json({ error: 'Usuario sin cliente asociado' });
      return;
    }

    const offer = await LoanOffer.findById(id);
    if (!offer) {
      res.status(404).json({ error: 'Oferta no encontrada' });
      return;
    }

    if (offer.cliente_id !== clienteId) {
      res.status(403).json({ error: 'No puede aceptar esta oferta' });
      return;
    }

    if (offer.estado !== 'Pendiente') {
      res.status(400).json({ error: 'Esta oferta ya fue procesada' });
      return;
    }

    const client = await Client.findOne({ cliente_id: clienteId });
    if (!client) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }

    const loan = new Loan({
      cliente_id: clienteId,
      monto_principal: offer.monto_principal,
      tasa_interes_anual: 18,
      plazo_meses: offer.plazo_meses,
      fecha_desembolso: new Date(),
      estado: 'Pendiente',
    });

    await loan.save();
    offer.estado = 'Aceptado';
    await offer.save();

    res.json({ loan, message: 'Solicitud generada correctamente' });
  } catch (error) {
    console.error('AcceptLoanOffer error:', error);
    res.status(500).json({ error: 'Error al aceptar oferta' });
  }
};

export const getInvoices = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const loan = await Loan.findById(id);

    if (!loan) {
      res.status(404).json({ error: 'Préstamo no encontrado' });
      return;
    }

    if (req.user!.role === 'Cliente' && loan.cliente_id !== req.user!.clienteId) {
      res.status(403).json({ error: 'Acceso denegado' });
      return;
    }

    const invoices = await Invoice.find({ loan_id: id }).sort({ numeroCuota: 1 });
    res.json(invoices);
  } catch (error) {
    console.error('GetInvoices error:', error);
    res.status(500).json({ error: 'Error al obtener facturas' });
  }
};
