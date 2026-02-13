import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IInvoice extends Document {
  loan_id: string;
  cliente_id: string;
  numeroFactura: string;
  numeroCuota: number;
  monto: number;
  fechaEmision: Date;
  fechaVencimiento: Date;
  estado: 'Pendiente' | 'Pagado';
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema = new Schema<IInvoice>(
  {
    loan_id: { type: String, required: true, index: true },
    cliente_id: { type: String, required: true, index: true },
    numeroFactura: { type: String, required: true, unique: true },
    numeroCuota: { type: Number, required: true },
    monto: { type: Number, required: true },
    fechaEmision: { type: Date, required: true },
    fechaVencimiento: { type: Date, required: true },
    estado: { type: String, enum: ['Pendiente', 'Pagado'], default: 'Pendiente' },
  },
  { timestamps: true }
);

InvoiceSchema.index({ loan_id: 1, cliente_id: 1 });

export const Invoice: Model<IInvoice> = mongoose.model<IInvoice>('Invoice', InvoiceSchema);
