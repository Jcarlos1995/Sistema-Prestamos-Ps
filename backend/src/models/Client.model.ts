import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClient extends Document {
  cliente_id: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  direccion: string;
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema = new Schema<IClient>(
  {
    cliente_id: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      index: true,
    },
    nombre: { type: String, required: true },
    apellido: { type: String, required: true },
    email: { type: String, required: true },
    telefono: { type: String, required: true },
    direccion: { type: String, required: true },
  },
  { timestamps: true }
);

ClientSchema.index({ cliente_id: 1 }, { unique: true });

export const Client: Model<IClient> = mongoose.model<IClient>('Client', ClientSchema);
