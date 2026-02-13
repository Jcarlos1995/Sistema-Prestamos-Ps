import mongoose, { Schema, Document, Model } from 'mongoose';
import { UserRole } from '../types';

export interface IUser extends Document {
  email: string;
  password: string;
  role: UserRole;
  cliente_id?: string;
  nombre: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['Administrador', 'AnalistaRiesgo', 'AsesorComercial', 'Cliente'],
      required: true,
    },
    cliente_id: { type: String, default: null },
    nombre: { type: String, required: true },
  },
  { timestamps: true }
);

export const User: Model<IUser> = mongoose.model<IUser>('User', UserSchema);
