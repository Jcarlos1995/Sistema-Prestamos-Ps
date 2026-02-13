export interface PaymentScheduleItem {
  numeroCuota: number;
  fechaVencimiento: Date;
  montoPrincipal: number;
  montoInteres: number;
  cuotaTotal: number;
  saldoRestante: number;
  estado: 'Pendiente' | 'Pagado';
}

export function calculatePaymentPlan(
  montoPrincipal: number,
  tasaInteresAnual: number,
  plazoMeses: number,
  fechaDesembolso: Date
): PaymentScheduleItem[] {
  const plan: PaymentScheduleItem[] = [];
  const tasaMensual = tasaInteresAnual / 100 / 12;
  const cuotaMensual = (montoPrincipal * tasaMensual * Math.pow(1 + tasaMensual, plazoMeses)) /
    (Math.pow(1 + tasaMensual, plazoMeses) - 1);

  let saldoRestante = montoPrincipal;

  for (let i = 1; i <= plazoMeses; i++) {
    const fechaVencimiento = new Date(fechaDesembolso);
    fechaVencimiento.setMonth(fechaVencimiento.getMonth() + i);

    const montoInteres = Math.round(saldoRestante * tasaMensual * 100) / 100;
    const montoPrincipalCuota = Math.round((cuotaMensual - montoInteres) * 100) / 100;
    const cuotaTotal = Math.round((montoPrincipalCuota + montoInteres) * 100) / 100;

    saldoRestante = Math.round((saldoRestante - montoPrincipalCuota) * 100) / 100;
    if (i === plazoMeses) saldoRestante = 0;

    plan.push({
      numeroCuota: i,
      fechaVencimiento,
      montoPrincipal: montoPrincipalCuota,
      montoInteres,
      cuotaTotal,
      saldoRestante,
      estado: 'Pendiente',
    });
  }

  return plan;
}
