export type ContractStatus = 'Active' | 'Expired' | 'Terminated' | 'Pending';

export interface ContractItem {
  id: string;
  name: string;
  quantity: number; // Total contratado
}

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
  items: ContractItem[];
}

export interface Measurement {
  id: string;
  serviceOrderId: string;
  contractItemId: string;
  date: string;
  measuredValue: number;
  notes: string;
}

export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue';

export interface Invoice {
  id:string;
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
  measurementNumber?: number | null;
}
