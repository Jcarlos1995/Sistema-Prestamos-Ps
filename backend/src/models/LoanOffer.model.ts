import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ILoanOffer extends Document {
  cliente_id: string;
  monto_principal: number;
  plazo_meses: number;
  estado: 'Pendiente' | 'Aceptado' | 'Rechazado';
  asesor_id?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LoanOfferSchema = new Schema<ILoanOffer>(
  {
    cliente_id: { type: String, required: true, index: true },
    monto_principal: { type: Number, required: true },
    plazo_meses: { type: Number, required: true },
    estado: {
      type: String,
      enum: ['Pendiente', 'Aceptado', 'Rechazado'],
      default: 'Pendiente',
    },
    asesor_id: { type: String, index: true },
  },
  { timestamps: true }
);

LoanOfferSchema.index({ cliente_id: 1, estado: 1 });

export const LoanOffer: Model<ILoanOffer> = mongoose.model<ILoanOffer>('LoanOffer', LoanOfferSchema);
