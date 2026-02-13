import mongoose, { Schema, Document, Model } from 'mongoose';
import { LoanStatus } from '../types';

export interface IPaymentScheduleItem {
  numeroCuota: number;
  fechaVencimiento: Date;
  montoPrincipal: number;
  montoInteres: number;
  cuotaTotal: number;
  saldoRestante: number;
  estado: 'Pendiente' | 'Pagado';
}

export interface ILoan extends Document {
  cliente_id: string;
  monto_principal: number;
  tasa_interes_anual: number;
  plazo_meses: number;
  fecha_desembolso: Date;
  estado: LoanStatus;
  planPagos?: IPaymentScheduleItem[];
  createdAt: Date;
  updatedAt: Date;
}

const PaymentScheduleItemSchema = new Schema<IPaymentScheduleItem>(
  {
    numeroCuota: { type: Number, required: true },
    fechaVencimiento: { type: Date, required: true },
    montoPrincipal: { type: Number, required: true },
    montoInteres: { type: Number, required: true },
    cuotaTotal: { type: Number, required: true },
    saldoRestante: { type: Number, required: true },
    estado: { type: String, enum: ['Pendiente', 'Pagado'], default: 'Pendiente' },
  },
  { _id: false }
);

const LoanSchema = new Schema<ILoan>(
  {
    cliente_id: { type: String, required: true, index: true },
    monto_principal: { type: Number, required: true },
    tasa_interes_anual: { type: Number, required: true },
    plazo_meses: { type: Number, required: true },
    fecha_desembolso: { type: Date, required: true },
    estado: {
      type: String,
      enum: ['Pendiente', 'Aprobado', 'Activo', 'Pagado', 'Mora', 'Rechazado'],
      default: 'Pendiente',
    },
    planPagos: [PaymentScheduleItemSchema],
  },
  { timestamps: true }
);

LoanSchema.index({ cliente_id: 1 });

export const Loan: Model<ILoan> = mongoose.model<ILoan>('Loan', LoanSchema);
