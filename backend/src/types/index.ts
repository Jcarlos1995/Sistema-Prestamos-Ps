export type UserRole = 'Administrador' | 'AnalistaRiesgo' | 'AsesorComercial' | 'Cliente';

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  Administrador: 1,
  AnalistaRiesgo: 2,
  AsesorComercial: 3,
  Cliente: 4,
};

export type LoanStatus = 'Pendiente' | 'Aprobado' | 'Activo' | 'Pagado' | 'Mora' | 'Rechazado';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  clienteId?: string;
}
