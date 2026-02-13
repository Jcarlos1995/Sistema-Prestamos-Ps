const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('token');
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Error ${res.status}`);
  }

  return data as T;
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ token: string; user: { id: string; email: string; role: string; nombre: string; clienteId?: string } }>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify({ email, password }) }
      ),
    me: () =>
      request<{ id: string; email: string; role: string; nombre: string; clienteId?: string }>('/auth/me'),
  },
  clients: {
    getAll: () => request<import('../types').Client[]>('/clients'),
    getById: (id: string) => request<import('../types').Client>(`/clients/${id}`),
    getRiskProfile: (id: string) =>
      request<import('../types').ClientRiskProfile>(`/clients/${id}/risk`),
    getRewardsProfile: (id: string) =>
      request<import('../types').ClientRewardsProfile>(`/clients/${id}/rewards`),
    create: (data: Omit<import('../types').Client, 'cliente_id'>) =>
      request<import('../types').Client>('/clients', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<import('../types').Client>) =>
      request<import('../types').Client>(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) =>
      request<{ message: string }>(`/clients/${id}`, { method: 'DELETE' }),
  },
  loans: {
    getAll: () => request<import('../types').Loan[]>('/loans'),
    getById: (id: string) => request<import('../types').Loan>(`/loans/${id}`),
    request: (data: { monto_principal: number; plazo_meses: number }) =>
      request<import('../types').Loan>('/loans/request', { method: 'POST', body: JSON.stringify(data) }),
    create: (data: {
      cliente_id: string;
      monto_principal: number;
      tasa_interes_anual: number;
      plazo_meses: number;
      fecha_desembolso: string;
    }) => request<import('../types').Loan>('/loans', { method: 'POST', body: JSON.stringify(data) }),
    approve: (id: string) =>
      request<import('../types').Loan>(`/loans/${id}/approve`, { method: 'PATCH' }),
    reject: (id: string) =>
      request<import('../types').Loan>(`/loans/${id}/reject`, { method: 'PATCH' }),
    getInvoices: (id: string) =>
      request<import('../types').Invoice[]>(`/loans/${id}/invoices`),
  },
  loanOffers: {
    getMine: () => request<import('../types').LoanOffer[]>('/loans/offers'),
    create: (data: { cliente_id: string; monto_principal: number; plazo_meses: number }) =>
      request<import('../types').LoanOffer>('/loans/offers', { method: 'POST', body: JSON.stringify(data) }),
    accept: (id: string) =>
      request<{ loan: import('../types').Loan; message: string }>(`/loans/offers/${id}/accept`, { method: 'POST' }),
  },
  alerts: {
    getAll: () =>
      request<import('../types').Alert[]>('/alerts'),
    getAlDiaCount: () =>
      request<{ count: number; clients: { cliente_id: string; clienteNombre: string; loanId?: string; estado?: string }[] }>('/alerts/al-dia'),
  },
};
