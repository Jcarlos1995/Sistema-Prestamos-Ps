export type UserRole = 'Administrador' | 'AnalistaRiesgo' | 'AsesorComercial' | 'Cliente';

export type LoanStatus = 'Pendiente' | 'Aprobado' | 'Activo' | 'Pagado' | 'Mora' | 'Rechazado';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  nombre: string;
  clienteId?: string;
}

export interface Client {
  _id?: string;
  cliente_id: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  direccion: string;
}

export interface Loan {
  _id: string;
  cliente_id: string;
  clienteNombre?: string;
  monto_principal: number;
  tasa_interes_anual: number;
  plazo_meses: number;
  fecha_desembolso: string;
  estado: LoanStatus;
  planPagos?: PaymentScheduleItem[];
}

export interface PaymentScheduleItem {
  numeroCuota: number;
  fechaVencimiento: string;
  montoPrincipal: number;
  montoInteres: number;
  cuotaTotal: number;
  saldoRestante: number;
  estado: 'Pendiente' | 'Pagado';
}

export interface Alert {
  tipo: 'cliente' | 'admin';
  mensaje: string;
  mesesPendientes: number;
  clienteId?: string;
  clienteNombre?: string;
}

export interface ClientRewardsProfile {
  client: {
    cliente_id: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono: string;
  };
  totalLoans: number;
  cuotasAtrasadas: number;
  canSendOffer: boolean;
  canSendOfferReason?: 'cuotasAtrasadas' | 'primerCuotaPendiente' | null;
  lastLoan?: {
    _id: string;
    monto_principal: number;
    plazo_meses: number;
    estado: string;
    fecha_desembolso: string;
    planPagos: PaymentScheduleItem[];
  } | null;
}

export interface ClientRiskProfile {
  client: {
    cliente_id: string;
    nombre: string;
    apellido: string;
    email: string;
    telefono: string;
  };
  totalLoans: number;
  lateMonthsHistory: { month: string; mesLabel: string; atrasados: number }[];
}

export interface LoanOffer {
  _id: string;
  cliente_id: string;
  monto_principal: number;
  plazo_meses: number;
  estado: 'Pendiente' | 'Aceptado' | 'Rechazado';
  createdAt: string;
}

export interface Invoice {
  _id: string;
  loan_id: string;
  cliente_id: string;
  numeroFactura: string;
  numeroCuota: number;
  monto: number;
  fechaEmision: string;
  fechaVencimiento: string;
  estado: 'Pendiente' | 'Pagado';
}
