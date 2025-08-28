import { Contract } from './types';

export const contracts: Contract[] = [
  {
    id: 'CON-001',
    title: 'Enterprise Software License Agreement',
    client: {
      name: 'Innovate Corp',
      logoUrl: 'https://picsum.photos/seed/innovate/40/40',
    },
    startDate: '2023-01-15',
    endDate: '2024-12-31',
    value: 250000,
    status: 'Active',
    terms: 'Standard enterprise license with 24/7 support.',
  },
  {
    id: 'CON-002',
    title: 'Marketing Services Retainer',
    client: {
      name: 'MarketBoost',
      logoUrl: 'https://picsum.photos/seed/market/40/40',
    },
    startDate: '2023-07-01',
    endDate: '2024-06-30',
    value: 75000,
    status: 'Active',
    terms: 'Monthly retainer for digital marketing services.',
  },
  {
    id: 'CON-003',
    title: 'Cloud Infrastructure Provisioning',
    client: {
      name: 'TechSolutions Ltd.',
      logoUrl: 'https://picsum.photos/seed/tech/40/40',
    },
    startDate: '2022-05-20',
    endDate: '2024-05-19',
    value: 120000,
    status: 'Expired',
    terms: 'Provisioning and management of cloud infrastructure.',
  },
  {
    id: 'CON-004',
    title: 'Office Space Lease',
    client: {
      name: 'Realty Group',
      logoUrl: 'https://picsum.photos/seed/realty/40/40',
    },
    startDate: '2021-09-01',
    endDate: '2024-08-31',
    value: 90000,
    status: 'Active',
    terms: '5-year lease for downtown office space.',
  },
  {
    id: 'CON-005',
    title: 'HR Platform Subscription',
    client: {
      name: 'PeopleFirst Inc.',
      logoUrl: 'https://picsum.photos/seed/people/40/40',
    },
    startDate: '2024-01-01',
    endDate: '2024-12-31',
    value: 45000,
    status: 'Pending',
    terms: 'Annual subscription to HR management platform.',
  },
  {
    id: 'CON-006',
    title: 'Website Redesign Project',
    client: {
      name: 'Creative Designs',
      logoUrl: 'https://picsum.photos/seed/creative/40/40',
    },
    startDate: '2024-02-10',
    endDate: '2024-08-10',
    value: 60000,
    status: 'Active',
    terms: 'Fixed-price project for a complete website redesign.',
  },
  {
    id: 'CON-007',
    title: 'Hardware Maintenance Contract',
    client: {
      name: 'DataSecure',
    },
    startDate: '2023-04-01',
    endDate: '2024-03-31',
    value: 30000,
    status: 'Terminated',
    terms: 'Annual hardware maintenance and support.',
  },
];
