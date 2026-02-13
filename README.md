# Sistema de Gestión de Préstamos

Sistema fullstack para gestión de préstamos con API Backend (Node.js/Express/TypeScript) y Frontend SPA (React/Vite/TypeScript).

## Requisitos previos

- Node.js 18+
- MongoDB (local o remoto)
- npm o yarn

## Instalación

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # Ajustar MONGODB_URI y JWT_SECRET si es necesario
npm run seed           # Crear usuarios de prueba
npm run dev            # Iniciar en modo desarrollo (puerto 3001)
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev            # Iniciar en modo desarrollo (puerto 5173)
```

## Usuarios de prueba

| Email | Contraseña | Rol |
|-------|------------|-----|
| admin@sistema.com | Admin123! | Administrador |
| analista@sistema.com | Analista123! | Analista de Riesgo |
| asesor@sistema.com | Asesor123! | Asesor Comercial |
| cliente@sistema.com | Cliente123! | Cliente |

## Roles y permisos

- **Administrador:** Acceso total. Interfaz con acentos negros.
- **Analista de Riesgo:** Ver datos, aprobar/rechazar préstamos. Interfaz gris.
- **Asesor Comercial:** Crear clientes, solicitudes de préstamo, facturas. Interfaz azul.
- **Cliente:** Ver sus préstamos, estado de cuenta, descargar facturas. Interfaz blanca.

## Estructura del proyecto

```
sistema de prestamos/
├── backend/          # API REST
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seeders/
│   │   ├── types/
│   │   └── utils/
│   └── package.json
├── frontend/         # SPA React
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── types/
│   └── package.json
└── README.md
```

## API Endpoints

- `POST /api/auth/login` - Iniciar sesión
- `GET /api/auth/me` - Usuario actual (requiere JWT)
- `GET/POST /api/clients` - Listar / Crear clientes
- `GET/PUT/DELETE /api/clients/:id` - Obtener / Actualizar / Eliminar cliente
- `GET/POST /api/loans` - Listar / Crear préstamos
- `GET /api/loans/:id` - Obtener préstamo
- `PATCH /api/loans/:id/approve` - Aprobar préstamo (genera plan de pagos y facturas)
- `PATCH /api/loans/:id/reject` - Rechazar préstamo
- `GET /api/loans/:id/invoices` - Obtener facturas del préstamo

## Moneda

Todos los montos están en **Soles Peruanos (PEN)** con 2 decimales.
