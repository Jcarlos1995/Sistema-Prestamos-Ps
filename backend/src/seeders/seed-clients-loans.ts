import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Client } from '../models/Client.model';
import { Loan } from '../models/Loan.model';
import { Invoice } from '../models/Invoice.model';
import { calculatePaymentPlan } from '../utils/loanCalculator';

dotenv.config();

const roundPEN = (n: number) => Math.round(n * 100) / 100;

const CLIENTES_FICTICIOS = [
  { nombre: 'Juan', apellido: 'García Mendoza', email: 'juan.garcia@email.com', telefono: '987654321', direccion: 'Av. Larco 1234, Miraflores, Lima' },
  { nombre: 'María', apellido: 'Rodríguez Soto', email: 'maria.rodriguez@email.com', telefono: '987654322', direccion: 'Jr. de la Unión 456, Lima Centro' },
  { nombre: 'Carlos', apellido: 'López Vargas', email: 'carlos.lopez@email.com', telefono: '987654323', direccion: 'Av. Brasil 789, Jesús María, Lima' },
  { nombre: 'Ana', apellido: 'Martínez Flores', email: 'ana.martinez@email.com', telefono: '987654324', direccion: 'Calle Los Olivos 234, San Isidro' },
  { nombre: 'Pedro', apellido: 'Sánchez Rojas', email: 'pedro.sanchez@email.com', telefono: '987654325', direccion: 'Av. Angamos Este 567, Surquillo' },
  { nombre: 'Rosa', apellido: 'Torres Díaz', email: 'rosa.torres@email.com', telefono: '987654326', direccion: 'Jr. Puno 890, Cercado de Lima' },
  { nombre: 'Luis', apellido: 'Ramírez Castro', email: 'luis.ramirez@email.com', telefono: '987654327', direccion: 'Av. Javier Prado 123, San Borja' },
  { nombre: 'Carmen', apellido: 'Flores Huamán', email: 'carmen.flores@email.com', telefono: '987654328', direccion: 'Calle Las Flores 456, La Molina' },
  { nombre: 'José', apellido: 'González Quispe', email: 'jose.gonzalez@email.com', telefono: '987654329', direccion: 'Av. Arequipa 789, Lince' },
  { nombre: 'Lucía', apellido: 'Herrera Chávez', email: 'lucia.herrera@email.com', telefono: '987654330', direccion: 'Jr. Tacna 234, Lima Centro' },
  { nombre: 'Miguel', apellido: 'Díaz Ramos', email: 'miguel.diaz@email.com', telefono: '987654331', direccion: 'Av. Benavides 567, Santiago de Surco' },
  { nombre: 'Elena', apellido: 'Morales Silva', email: 'elena.morales@email.com', telefono: '987654332', direccion: 'Calle Los Pinos 890, Barranco' },
  { nombre: 'Fernando', apellido: 'Ruiz Mendoza', email: 'fernando.ruiz@email.com', telefono: '987654333', direccion: 'Av. Salaverry 123, Magdalena' },
  { nombre: 'Patricia', apellido: 'Jiménez Vega', email: 'patricia.jimenez@email.com', telefono: '987654334', direccion: 'Jr. Camaná 456, Lima Centro' },
  { nombre: 'Roberto', apellido: 'Moreno Ortiz', email: 'roberto.moreno@email.com', telefono: '987654335', direccion: 'Av. Petit Thouars 789, Lince' },
  { nombre: 'Sandra', apellido: 'Pérez Gutiérrez', email: 'sandra.perez@email.com', telefono: '987654336', direccion: 'Calle Schell 234, Miraflores' },
  { nombre: 'Daniel', apellido: 'Castro Reyes', email: 'daniel.castro@email.com', telefono: '987654337', direccion: 'Av. República de Panamá 567, San Isidro' },
  { nombre: 'Laura', apellido: 'Romero Núñez', email: 'laura.romero@email.com', telefono: '987654338', direccion: 'Jr. Rufino Torrico 890, Lima Centro' },
  { nombre: 'Andrés', apellido: 'Navarro Medina', email: 'andres.navarro@email.com', telefono: '987654339', direccion: 'Av. Emancipación 123, Lima Centro' },
  { nombre: 'Claudia', apellido: 'Vargas Acosta', email: 'claudia.vargas@email.com', telefono: '987654340', direccion: 'Calle Bolognesi 456, Miraflores' },
  { nombre: 'Ricardo', apellido: 'Mendoza Paredes', email: 'ricardo.mendoza@email.com', telefono: '987654341', direccion: 'Av. Conquistadores 789, San Isidro' },
  { nombre: 'Verónica', apellido: 'Silva Campos', email: 'veronica.silva@email.com', telefono: '987654342', direccion: 'Jr. de la República 234, Lima Centro' },
  { nombre: 'Francisco', apellido: 'Rojas León', email: 'francisco.rojas@email.com', telefono: '987654343', direccion: 'Av. Grau 567, Magdalena' },
  { nombre: 'Mónica', apellido: 'Ortiz Herrera', email: 'monica.ortiz@email.com', telefono: '987654344', direccion: 'Calle San Martín 890, Barranco' },
  { nombre: 'Antonio', apellido: 'Gutiérrez Vega', email: 'antonio.gutierrez@email.com', telefono: '987654345', direccion: 'Av. Larco 456, Miraflores' },
  { nombre: 'Diana', apellido: 'Reyes Fuentes', email: 'diana.reyes@email.com', telefono: '987654346', direccion: 'Jr. Ocoña 123, Lima Centro' },
  { nombre: 'Pablo', apellido: 'León Castillo', email: 'pablo.leon@email.com', telefono: '987654347', direccion: 'Av. Canadá 789, San Isidro' },
  { nombre: 'Gabriela', apellido: 'Núñez Sandoval', email: 'gabriela.nunez@email.com', telefono: '987654348', direccion: 'Calle Los Laureles 234, Surco' },
  { nombre: 'Héctor', apellido: 'Medina Cruz', email: 'hector.medina@email.com', telefono: '987654349', direccion: 'Av. Primavera 567, Santiago de Surco' },
  { nombre: 'Isabel', apellido: 'Acosta Delgado', email: 'isabel.acosta@email.com', telefono: '987654350', direccion: 'Jr. Lampa 890, Lima Centro' },
];

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seedClientsAndLoans() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sistema_prestamos';
  await mongoose.connect(uri);
  console.log('Conectado a MongoDB');

  const clientesCreados: { cliente_id: string }[] = [];

  for (const c of CLIENTES_FICTICIOS) {
    const cliente_id = uuidv4();
    await Client.findOneAndUpdate(
      { cliente_id },
      {
        cliente_id,
        nombre: c.nombre,
        apellido: c.apellido,
        email: c.email,
        telefono: c.telefono,
        direccion: c.direccion,
      },
      { upsert: true, new: true }
    );
    clientesCreados.push({ cliente_id });
  }

  console.log(`✅ ${clientesCreados.length} clientes creados`);

  const estados: string[] = ['Pendiente', 'Activo', 'Activo', 'Activo', 'Pagado', 'Pendiente'];
  const plazos = [6, 12, 18, 24];
  const tasas = [12, 15, 18, 20, 24];

  let prestamosCreados = 0;

  for (const { cliente_id } of clientesCreados) {
    const numPrestamos = randomBetween(1, 2);
    for (let i = 0; i < numPrestamos; i++) {
      const monto = roundPEN(randomBetween(3000, 15000));
      const plazo = randomElement(plazos);
      const tasa = randomElement(tasas);
      const fechaDesembolso = new Date();
      fechaDesembolso.setMonth(fechaDesembolso.getMonth() - randomBetween(0, 6));

      const estado = randomElement(estados) as 'Pendiente' | 'Activo' | 'Pagado';

      const loan = new Loan({
        cliente_id,
        monto_principal: monto,
        tasa_interes_anual: tasa,
        plazo_meses: plazo,
        fecha_desembolso: fechaDesembolso,
        estado,
      });

      if (estado === 'Activo' || estado === 'Pagado') {
        const planPagos = calculatePaymentPlan(monto, tasa, plazo, fechaDesembolso);
        loan.planPagos = planPagos;
      }

      await loan.save();
      prestamosCreados++;

      if (estado === 'Activo' || estado === 'Pagado') {
        let invoiceCounter = 1;
        for (const cuota of loan.planPagos!) {
          const numeroFactura = `FAC-${loan._id.toString().slice(-8)}-${String(invoiceCounter).padStart(3, '0')}`;
          await Invoice.create({
            loan_id: loan._id.toString(),
            cliente_id,
            numeroFactura,
            numeroCuota: cuota.numeroCuota,
            monto: cuota.cuotaTotal,
            fechaEmision: new Date(),
            fechaVencimiento: cuota.fechaVencimiento,
            estado: cuota.estado,
          });
          invoiceCounter++;
        }
      }
    }
  }

  console.log(`✅ ${prestamosCreados} préstamos creados (monto entre S/ 3,000 y S/ 15,000)`);
  console.log('   Estados: Pendiente, Activo, Pagado');

  await mongoose.disconnect();
  process.exit(0);
}

seedClientsAndLoans().catch((err) => {
  console.error(err);
  process.exit(1);
});
