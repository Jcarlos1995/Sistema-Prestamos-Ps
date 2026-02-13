import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import type { Client } from '../types';

export default function Clients() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  useEffect(() => {
    api.clients
      .getAll()
      .then(setClients)
      .catch(() => setClients([]))
      .finally(() => setLoading(false));
  }, []);

  const canCreate = ['AsesorComercial', 'AnalistaRiesgo', 'Administrador'].includes(user?.role || '');
  const canEdit = canCreate;
  const isAnalista = ['AnalistaRiesgo', 'Administrador'].includes(user?.role || '');
  const isAsesor = ['AsesorComercial', 'Administrador'].includes(user?.role || '');
  const filtered = filter
    ? clients.filter(
        (c) =>
          `${c.nombre} ${c.apellido}`.toLowerCase().includes(filter.toLowerCase()) ||
          c.email?.toLowerCase().includes(filter.toLowerCase()) ||
          c.telefono?.toLowerCase().includes(filter.toLowerCase())
      )
    : clients;

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Clientes</h1>
        {canCreate && (
          <Link
            to="/clients/new"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Nuevo cliente
          </Link>
        )}
      </div>

      {!user?.clienteId && (
        <div className="mb-4">
          <input
            type="text"
            placeholder="Filtrar por nombre, email o teléfono..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full sm:w-64 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}

      <div className="bg-white rounded-xl shadow border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Cargando...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            {clients.length === 0 ? 'No hay clientes' : 'No se encontraron clientes'}
          </div>
        ) : (
          <div className="overflow-x-auto overflow-y-auto max-h-[48rem]">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50 z-10">
                <tr className="bg-slate-50 text-left text-sm text-slate-600">
                  <th className="p-3">Nombre</th>
                  <th className="p-3 hidden sm:table-cell">Email</th>
                  <th className="p-3 hidden md:table-cell">Teléfono</th>
                  <th className="p-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.cliente_id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="p-3">
                      {isAnalista ? (
                        <Link
                          to={`/clients/${c.cliente_id}/risk`}
                          className="font-medium text-slate-800 hover:text-blue-600 hover:underline"
                        >
                          {c.nombre} {c.apellido}
                        </Link>
                      ) : isAsesor ? (
                        <Link
                          to={`/clients/${c.cliente_id}/rewards`}
                          className="font-medium text-slate-800 hover:text-emerald-600 hover:underline"
                        >
                          {c.nombre} {c.apellido}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-800">
                          {c.nombre} {c.apellido}
                        </span>
                      )}
                    </td>
                    <td className="p-3 hidden sm:table-cell text-slate-600">{c.email}</td>
                    <td className="p-3 hidden md:table-cell text-slate-600">{c.telefono}</td>
                    <td className="p-3">
                      {isAnalista ? (
                        <Link
                          to={`/clients/${c.cliente_id}/edit`}
                          className="text-blue-600 hover:underline text-sm"
                        >
                          Ver perfil
                        </Link>
                      ) : isAsesor ? (
                        <Link
                          to={`/clients/${c.cliente_id}/edit`}
                          className="text-blue-600 hover:underline text-sm"
                        >
                          Editar
                        </Link>
                      ) : canEdit ? (
                        <Link
                          to={`/clients/${c.cliente_id}/edit`}
                          className="text-blue-600 hover:underline text-sm"
                        >
                          Editar
                        </Link>
                      ) : (
                        <Link
                          to={`/clients/${c.cliente_id}/edit`}
                          className="text-blue-600 hover:underline text-sm"
                        >
                          Ver
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
