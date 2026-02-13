import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../models/User.model';
import { Client } from '../models/Client.model';

dotenv.config();

const USERS = [
  {
    email: 'admin@sistema.com',
    password: 'Admin123!',
    role: 'Administrador' as const,
    nombre: 'Administrador Sistema',
    cliente_id: null,
  },
  {
    email: 'analista@sistema.com',
    password: 'Analista123!',
    role: 'AnalistaRiesgo' as const,
    nombre: 'Juan Analista',
    cliente_id: null,
  },
  {
    email: 'asesor@sistema.com',
    password: 'Asesor123!',
    role: 'AsesorComercial' as const,
    nombre: 'María Asesora',
    cliente_id: null,
  },
  {
    email: 'cliente@sistema.com',
    password: 'Cliente123!',
    role: 'Cliente' as const,
    nombre: 'Carlos Cliente',
    cliente_id: null,
  },
];

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sistema_prestamos';
  await mongoose.connect(uri);
  console.log('Conectado a MongoDB');

  const clienteId = uuidv4();

  const client = await Client.findOneAndUpdate(
    { cliente_id: clienteId },
    {
      cliente_id: clienteId,
      nombre: 'Carlos',
      apellido: 'Cliente',
      email: 'cliente@sistema.com',
      telefono: '999888777',
      direccion: 'Av. Principal 123, Lima',
    },
    { upsert: true, new: true }
  );

  const hashedUsers = await Promise.all(
    USERS.map(async (u) => {
      const hash = await bcrypt.hash(u.password, 10);
      const cliente_id = u.role === 'Cliente' ? client.cliente_id : null;
      return { ...u, password: hash, cliente_id };
    })
  );

  for (const u of hashedUsers) {
    await User.findOneAndUpdate(
      { email: u.email },
      { ...u },
      { upsert: true, new: true }
    );
  }

  console.log('✅ Usuarios de prueba creados:');
  console.log('  - admin@sistema.com / Admin123! (Administrador)');
  console.log('  - analista@sistema.com / Analista123! (Analista de Riesgo)');
  console.log('  - asesor@sistema.com / Asesor123! (Asesor Comercial)');
  console.log('  - cliente@sistema.com / Cliente123! (Cliente)');
  console.log(`  Cliente asociado: ${client.cliente_id}`);

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
