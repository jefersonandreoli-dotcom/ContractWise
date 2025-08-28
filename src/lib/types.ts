export type ContractStatus = 'Active' | 'Expired' | 'Terminated' | 'Pending';

export interface Contract {
  id: string;
  title: string;
  client: {
    name: string;
    logoUrl?: string;
  };
  startDate: string;
  endDate: string;
  value: number;
  status: ContractStatus;
  terms: string;
}

export interface Measurement {
  id: string;
  date: string;
  indicator: string;
  value: number;
  notes: string;
  serviceOrderId: string;
}

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';

export interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: InvoiceStatus;
}

export type ServiceOrderStatus = 'Aberta' | 'Em Andamento' | 'Concluída' | 'Cancelada';

export interface ServiceOrder {
  id: string;
  title: string;
  description: string;
  contractId: string;
  status: ServiceOrderStatus;
  createdAt: string;
}
