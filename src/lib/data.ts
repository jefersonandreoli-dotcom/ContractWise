import { Contract, ServiceOrder, Measurement, MeasurementBulletin, User, IMSReport, ImsTemplate } from './types';

// --- USERS ---
export const users: User[] = [
  { id: 'user-1', name: 'Admin Geral', email: 'admin@corp.com', role: 'ADM', avatarUrl: 'https://i.pravatar.cc/150?u=user-1' },
  { id: 'user-2', name: 'Ana Costa (Chefe)', email: 'ana.costa@corp.com', role: 'Chefe de Serviço', section: 'Engenharia Civil', avatarUrl: 'https://i.pravatar.cc/150?u=user-2' },
  { id: 'user-3', name: 'Bruno Lima (Chefe)', email: 'bruno.lima@corp.com', role: 'Chefe de Serviço', section: 'Engenharia Elétrica', avatarUrl: 'https://i.pravatar.cc/150?u=user-3' },
  { id: 'user-4', name: 'Carlos Dias (Gestor)', email: 'carlos.dias@corp.com', role: 'Gestor', avatarUrl: 'https://i.pravatar.cc/150?u=user-4' },
  { id: 'user-5', name: 'Daniela Souza (Gestora)', email: 'daniela.souza@corp.com', role: 'Gestor', avatarUrl: 'https://i.pravatar.cc/150?u=user-5' },
  { id: 'user-6', name: 'Eduardo Reis (Gestor)', email: 'eduardo.reis@corp.com', role: 'Gestor', avatarUrl: 'https://i.pravatar.cc/150?u=user-6' },
];

// --- IMS TEMPLATES ---
export const imsTemplates: ImsTemplate[] = [
  {
    id: 'IMS-TPL-001',
    name: 'Padrão de Obras',
    questions: [
      { id: 'Q1', text: 'Os serviços foram executados dentro do prazo acordado?' },
      { id: 'Q2', text: 'A qualidade dos materiais empregados atendeu às especificações?' },
      { id: 'Q3', text: 'A equipe demonstrou organização e limpeza no local de trabalho?' },
      { id: 'Q4', text: 'A comunicação com a equipe de fiscalização foi clara e eficiente?' },
      { id: 'Q5', text: 'As normas de segurança do trabalho foram devidamente seguidas?' },
    ],
  },
  {
    id: 'IMS-TPL-002',
    name: 'Serviços de TI',
    questions: [
      { id: 'TI1', text: 'O SLA de atendimento foi cumprido?' },
      { id: 'TI2', text: 'A solução implementada atende aos requisitos funcionais?' },
      { id: 'TI3', text: 'A documentação técnica foi entregue e está adequada?' },
    ],
  },
  {
    id: 'IMS-TPL-003',
    name: 'Padrão de Serviços Gerais',
    questions: [
        { id: 'SG1', text: 'O serviço foi concluído no prazo estabelecido?'},
        { id: 'SG2', text: 'A qualidade geral do serviço atendeu às expectativas?'},
        { id: 'SG3', text: 'A equipe foi profissional e cortês durante a execução?'},
        { id: 'SG4', text: 'Houve necessidade de retrabalho ou correções posteriores?'},
        { id: 'SG5', text: 'Você recomendaria o prestador de serviço com base nesta entrega?'},
    ],
  }
];


// --- CONTRACTS ---
export const contracts: Contract[] = [
  {
    id: 'CON-001',
    pac: 'PAC-2024/001',
    sei: '12345.67890/2024-01',
    title: 'Reforma Estrutural Edifício Central',
    client: { name: 'Alpha Empreendimentos', logoUrl: 'https://placehold.co/32x32/1E40AF/FFFFFF/png?text=A' },
    startDate: '2024-01-15',
    endDate: '2024-12-20',
    value: 1250000,
    status: 'Ativo',
    terms: 'Pagamento em 12 parcelas mensais. Multa de 2% por atraso.',
    section: 'Engenharia Civil',
    managerIds: ['user-4', 'user-5'],
    officialEmail: 'contato@alpha.com',
    imsTemplateId: 'IMS-TPL-001',
    items: [
      { id: "1.1", name: "Fundações - Sapatas", unit: "m³", quantity: 150, materialCost: 350, laborCost: 150 },
      { id: "1.2", name: "Estrutura de Concreto Armado", unit: "m³", quantity: 400, materialCost: 450, laborCost: 200 },
      { id: "2.1", name: "Alvenaria Estrutural", unit: "m²", quantity: 2500, materialCost: 50, laborCost: 35 },
    ],
    schedule: [
      { year: 2024, month: 1, predictedValue: 100000 },
      { year: 2024, month: 2, predictedValue: 120000 },
      { year: 2024, month: 3, predictedValue: 150000 },
      { year: 2024, month: 4, predictedValue: 130000 },
    ]
  },
  {
    id: 'CON-002',
    pac: 'PAC-2024/002',
    sei: '12345.67890/2024-02',
    title: 'Instalação Elétrica - Ala Norte',
    client: { name: 'Beta Logística', logoUrl: 'https://placehold.co/32x32/34D399/FFFFFF/png?text=B' },
    startDate: '2024-03-01',
    endDate: '2024-08-31',
    value: 480000,
    status: 'Ativo',
    terms: 'Sinal de 30% e o restante na conclusão.',
    section: 'Engenharia Elétrica',
    managerIds: ['user-6'],
    officialEmail: 'financeiro@beta.com',
    imsTemplateId: 'IMS-TPL-001',
    items: [
       { id: "3.1", name: "Distribuição de Força e Luz", unit: "m", quantity: 5000, materialCost: 25, laborCost: 15 },
       { id: "3.2", name: "Montagem de Quadros Elétricos", unit: "un", quantity: 10, materialCost: 8000, laborCost: 2500 },
       { id: "3.3", name: "Sistema de Aterramento", unit: "conj", quantity: 1, materialCost: 15000, laborCost: 10000 },
    ],
    schedule: [
      { year: 2024, month: 3, predictedValue: 80000 },
      { year: 2024, month: 4, predictedValue: 95000 },
      { year: 2024, month: 5, predictedValue: 110000 },
    ]
  },
   {
    id: 'CON-003',
    pac: 'PAC-2023/05',
    sei: '12345.67890/2023-03',
    title: 'Manutenção Preventiva Ar-Condicionado',
    client: { name: 'Gama Shoppings' },
    startDate: '2023-05-10',
    endDate: '2024-05-09',
    value: 80000,
    status: 'Inativo',
    terms: 'Contrato anual com pagamentos mensais.',
    section: 'Engenharia Elétrica',
    managerIds: ['user-6'],
    officialEmail: 'operacoes@gama.com',
    imsTemplateId: 'IMS-TPL-001',
    items: [
       { id: "4.1", name: "Limpeza de Filtros", unit: "un", quantity: 200, materialCost: 5, laborCost: 25 },
       { id: "4.2", name: "Recarga de Gás", unit: "kg", quantity: 50, materialCost: 150, laborCost: 50 },
    ],
  },
];

// --- SERVICE ORDERS ---
export const serviceOrders: ServiceOrder[] = [
  { id: 'OS-001', contractId: 'CON-001', title: 'Medição Inicial das Fundações', description: 'Levantamento e medição das sapatas executadas na primeira quinzena.', status: 'Concluída', createdAt: '2024-01-30T12:00:00Z' },
  { id: 'OS-002', contractId: 'CON-001', title: 'Concretagem do 1º Pavimento', description: 'Medição do volume de concreto utilizado no primeiro pavimento.', status: 'Concluída', createdAt: '2024-02-18T12:00:00Z' },
  { id: 'OS-003', contractId: 'CON-002', title: 'Lançamento de Cabos - Térreo', description: 'Medir a quantidade de cabos lançados no andar térreo.', status: 'Aberta', createdAt: '2024-03-25T12:00:00Z' },
];

// --- MEASUREMENTS ---
export const measurements: Measurement[] = [
  // OS-001
  { id: 'M-001', serviceOrderId: 'OS-001', contractItemId: '1.1', date: '2024-01-29', measuredValue: 80, notes: 'Blocos A e B' },
  { id: 'M-002', serviceOrderId: 'OS-001', contractItemId: '1.2', date: '2024-01-29', measuredValue: 120, notes: 'Pilares e vigas do subsolo' },
  // OS-002
  { id: 'M-003', serviceOrderId: 'OS-002', contractItemId: '1.2', date: '2024-02-25', measuredValue: 150, notes: 'Laje e pilares do 1º andar' },
  { id: 'M-004', serviceOrderId: 'OS-002', contractItemId: '2.1', date: '2024-02-28', measuredValue: 500, notes: 'Alvenaria do térreo' },
];

// --- BULLETINS ---
export const bulletins: MeasurementBulletin[] = [
    { id: 'BM-1706834199', name: 'Medição Janeiro/24 - Fundações', contractId: 'CON-001', serviceOrderIds: ['OS-001'], createdAt: '2024-01-31T12:00:00Z' },
    { id: 'BM-1709251200', name: 'Medição Fevereiro/24 - Estrutura', contractId: 'CON-001', serviceOrderIds: ['OS-002'], createdAt: '2024-02-29T12:00:00Z' }
];


export const imsReports: IMSReport[] = [];
