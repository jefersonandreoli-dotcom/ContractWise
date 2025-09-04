export type ContractStatus = 'Ativo' | 'Inativo';

export interface FinancialScheduleItem {
  year: number;
  month: number; // 1-12
  predictedValue: number;
}

export interface ContractItem {
  id: string; // From "Numero do Item"
  name: string; // "Descrição"
  unit: string; // "Unid"
  quantity: number; // "Qtde"
  materialCost: number; // "Material"
  laborCost: number; // "MO"
}

export interface Contract {
  id: string; // Número do Contrato
  pac: string;
  sei: string;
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
  section: string;
  managerIds: string[];
  schedule?: FinancialScheduleItem[];
  officialEmail: string;
  imsTemplateId?: string;
}

export interface Measurement {
  id: string;
  serviceOrderId: string;
  contractItemId: string;
  date: string;
  measuredValue: number;
  notes: string;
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

export interface MeasurementBulletin {
  id: string;
  name: string;
  contractId: string;
  serviceOrderIds: string[];
  createdAt: string;
}

export type UserRole = 'ADM' | 'Chefe de Serviço' | 'Gestor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  section?: string; // Only for 'Chefe de Serviço'
  avatarUrl?: string;
}

export interface IMSQuestion {
  id: string;
  text: string;
}

export interface ImsTemplate {
  id: string;
  name: string;
  questions: IMSQuestion[];
}

export interface IMSReport {
  id: string;
  bulletinId: string;
  contractId: string;
  createdAt: string;
  responses: {
    questionId: string;
    score: number;
  }[];
  averageScore: number;
}
