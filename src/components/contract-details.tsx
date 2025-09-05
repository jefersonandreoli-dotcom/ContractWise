

'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  FileText,
  DollarSign,
  FilePlus,
  Check,
  AlertTriangle,
  PlusCircle,
  Book,
  ClipboardList,
  Package,
  ArrowRight,
  Pencil,
  Users,
  Shield,
  BadgeCheck,
  FileDown,
  Hash,
  Wallet,
  Receipt,
  TrendingUp,
  Save,
  BarChart,
  Mail,
  ClipboardCheck,
  Trash2,
  List,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Contract, Measurement, ServiceOrder, ServiceOrderStatus, ContractStatus, MeasurementBulletin, ContractItem, FinancialScheduleItem, IMSReport } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from './ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { useData } from '@/hooks/use-data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ContractScheduleChart } from './contract-schedule-chart';

const serviceOrderStatusColors: Record<ServiceOrderStatus, string> = {
  Aberta: 'bg-blue-100 text-blue-800 border-blue-200',
  'Em Andamento': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Concluída: 'bg-green-100 text-green-800 border-green-200',
  Cancelada: 'bg-gray-100 text-gray-800 border-gray-200',
};

const allServiceOrderStatuses: ServiceOrderStatus[] = ['Aberta', 'Em Andamento', 'Concluída', 'Cancelada'];


const contractEditSchema = z.object({
  title: z.string().min(1, 'O título é obrigatório.'),
  clientName: z.string().min(1, 'O nome do cliente é obrigatório.'),
  pac: z.string().min(1, 'O PAC é obrigatório.'),
  sei: z.string().min(1, 'O Nº SEI é obrigatório.'),
  startDate: z.string().min(1, 'A data de início é obrigatória.'),
  endDate: z.string().min(1, 'A data de fim é obrigatória.'),
  officialEmail: z.string().email('O email de comunicação é inválido.'),
  terms: z.string().optional(),
  section: z.string().min(1, 'A seção é obrigatória.'),
  imsTemplateId: z.string().optional(),
});

type ContractEditFormValues = z.infer<typeof contractEditSchema>;


interface ContractDetailsProps {
  contract: Contract;
}

export default function ContractDetails({ contract: initialContract }: ContractDetailsProps) {
  const router = useRouter();
  const { toast } = useToast();
  const {
    serviceOrders,
    measurements,
    bulletins,
    users,
    currentUser,
    addServiceOrder,
    updateServiceOrder,
    deleteServiceOrder,
    addBulletin,
    getMeasurementsByContract,
    getServiceOrdersByContract,
    getBulletinsByContract,
    updateContract,
    getContractById,
    imsReports,
    imsTemplates,
  } = useData();
  
  // Use state to manage the contract details, so it can be updated after editing
  const [contract, setContract] = useState(initialContract);
  
  useEffect(() => {
      const updatedContract = getContractById(initialContract.id);
      if (updatedContract) {
          setContract(updatedContract);
      }
  }, [initialContract, getContractById, bulletins, measurements, serviceOrders]);


  const [isNewOsDialogOpen, setNewOsDialogOpen] = useState(false);
  const [isEditOsDialogOpen, setEditOsDialogOpen] = useState(false);
  const [isEditContractDialogOpen, setEditContractDialogOpen] = useState(false);
  const [osToEdit, setOsToEdit] = useState<ServiceOrder | null>(null);
  
  const [isNewBulletinDialogOpen, setNewBulletinDialogOpen] = useState(false);
  const [bulletinDetailsToShow, setBulletinDetailsToShow] = useState<MeasurementBulletin | null>(null);
  const [isImsPromptOpen, setImsPromptOpen] = useState(false);
  const [lastCreatedBulletin, setLastCreatedBulletin] = useState<MeasurementBulletin | null>(null);

  const [selectedOsForBulletin, setSelectedOsForBulletin] = useState<Record<string, boolean>>({});
  const [selectedManagers, setSelectedManagers] = useState<string[]>(contract.managerIds);
  const [pendingSchedule, setPendingSchedule] = useState<Record<string, number | undefined>>({});

  const { control, handleSubmit, register, formState: { errors } } = useForm<ContractEditFormValues>({
    resolver: zodResolver(contractEditSchema),
    defaultValues: {
      title: contract.title,
      clientName: contract.client.name,
      pac: contract.pac,
      sei: contract.sei,
      startDate: contract.startDate,
      endDate: contract.endDate,
      officialEmail: contract.officialEmail,
      terms: contract.terms || '',
      section: contract.section,
      imsTemplateId: contract.imsTemplateId,
    },
  });

  const contractServiceOrders = useMemo(() => getServiceOrdersByContract(contract.id), [serviceOrders, contract.id, getServiceOrdersByContract]);
  const contractMeasurements = useMemo(() => getMeasurementsByContract(contract.id), [measurements, contract.id, getMeasurementsByContract]);
  const contractBulletins = useMemo(() => getBulletinsByContract(contract.id), [bulletins, contract.id, getBulletinsByContract]);
  
  const canEdit = useMemo(() => {
    if (!currentUser) return false;
    return ['ADM', 'Chefe de Serviço'].includes(currentUser.role);
  }, [currentUser]);

  const isAdmin = useMemo(() => currentUser?.role === 'ADM', [currentUser]);

  const itemBalances = useMemo(() => {
    const balances = new Map<string, number>();
    contract.items.forEach(item => {
      balances.set(item.id, item.quantity);
    });
    contractMeasurements.forEach(m => {
      balances.set(m.contractItemId, (balances.get(m.contractItemId) || 0) - m.measuredValue);
    });
    return balances;
  }, [contract.items, contractMeasurements]);
  
  const handleAddServiceOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    const newOsNumber = serviceOrders.length > 0 ? Math.max(...serviceOrders.map(os => parseInt(os.id.split('-')[1]))) + 1 : 1;
    const newOsId = `OS-${String(newOsNumber).padStart(3, '0')}`;

    const newServiceOrder: ServiceOrder = {
      id: newOsId,
      contractId: contract.id,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      status: 'Aberta',
      createdAt: new Date().toISOString(),
      measurementNumber: null,
    };
    addServiceOrder(newServiceOrder);
    setNewOsDialogOpen(false);
  };

  const handleEditServiceOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!osToEdit) return;

    const formData = new FormData(event.currentTarget);
    const updatedServiceOrder: ServiceOrder = {
      ...osToEdit,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
    };

    updateServiceOrder(updatedServiceOrder);
    setEditOsDialogOpen(false);
    setOsToEdit(null);
    toast({
      title: 'Ordem de Serviço Atualizada',
      description: `A OS "${updatedServiceOrder.title}" foi atualizada.`,
    });
  };

  const handleDeleteServiceOrder = (osId: string) => {
    deleteServiceOrder(osId);
    toast({
      title: 'Ordem de Serviço Excluída',
      description: 'A OS e suas medições foram removidas com sucesso.',
    });
  }
  
  const handleEditContract = (data: ContractEditFormValues) => {
    const updatedContract: Contract = {
        ...contract,
        title: data.title,
        client: { ...contract.client, name: data.clientName },
        pac: data.pac,
        sei: data.sei,
        startDate: data.startDate,
        endDate: data.endDate,
        officialEmail: data.officialEmail,
        terms: data.terms || '',
        section: data.section,
        managerIds: selectedManagers,
        imsTemplateId: data.imsTemplateId,
    };

    updateContract(updatedContract);
    setEditContractDialogOpen(false);
    toast({
        title: "Contrato Atualizado",
        description: "As informações do contrato foram salvas com sucesso.",
    });
};

  const openEditDialog = (os: ServiceOrder) => {
    setOsToEdit(os);
    setEditOsDialogOpen(true);
  };
  
  const handleServiceOrderStatusChange = (osId: string, newStatus: ServiceOrderStatus) => {
    const osToUpdate = contractServiceOrders.find(os => os.id === osId);
    if (!osToUpdate || osToUpdate.status === newStatus) return;

    // Rule 1: Cannot conclude an OS without measurements
    if (newStatus === 'Concluída') {
        const hasMeasurements = contractMeasurements.some(m => m.serviceOrderId === osId);
        if (!hasMeasurements) {
          toast({
            variant: 'destructive',
            title: 'Finalização Bloqueada',
            description: 'Não é possível finalizar uma OS sem medições registradas.',
          });
          return;
        }
    }

    // Rule 2: Cannot reopen an OS that is already part of a bulletin
    if (osToUpdate.status === 'Concluída' && newStatus !== 'Concluída') {
        const isOsInBulletin = contractBulletins.some(b => b.serviceOrderIds.includes(osId));
        if (isOsInBulletin) {
            toast({
                variant: 'destructive',
                title: 'Alteração Bloqueada',
                description: 'Esta OS já faz parte de um boletim faturado e não pode ser reaberta.',
            });
            return;
        }
    }

    updateServiceOrder({ ...osToUpdate, status: newStatus });

    toast({
      title: 'Status da OS Atualizado',
      description: `O status da OS "${osToUpdate.title}" foi alterado para "${newStatus}".`,
    });
  };

  const getItemName = (contractItemId: string) => {
    return contract.items.find(i => i.id === contractItemId)?.name || 'N/A';
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }
  
  const handleCreateBulletin = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = formData.get('bulletin-name') as string;
    const month = parseInt(formData.get('bulletin-month') as string);
    const year = parseInt(formData.get('bulletin-year') as string);

    const selectedIds = Object.keys(selectedOsForBulletin).filter(id => selectedOsForBulletin[id]);

    if (!name.trim()) {
      toast({ variant: 'destructive', title: 'Erro', description: 'O nome do boletim é obrigatório.' });
      return;
    }

    if (selectedIds.length === 0) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Selecione pelo menos uma Ordem de Serviço.' });
      return;
    }

    // Use the 15th day of the month to represent the bulletin's creation date
    const bulletinDate = new Date(Date.UTC(year, month - 1, 15));
    
    const newBulletinData: Omit<MeasurementBulletin, 'id'> = {
      contractId: contract.id,
      name,
      serviceOrderIds: selectedIds,
      createdAt: bulletinDate.toISOString(),
    };

    const newBulletin = addBulletin({
      id: `BM-${Date.now()}`,
      ...newBulletinData
    });
    
    setNewBulletinDialogOpen(false);
    setSelectedOsForBulletin({});
    
    toast({ title: 'Sucesso', description: `Boletim de medição "${name}" criado.` });

    setLastCreatedBulletin(newBulletin);
    setImsPromptOpen(true);
  };
  
  const handleStatusChange = (newStatus: ContractStatus) => {
    if (contract.status === newStatus) return;

    updateContract({ ...contract, status: newStatus });

    toast({
      title: 'Status do Contrato Atualizado',
      description: `O status do contrato foi alterado para "${newStatus}".`,
    });
  };

  const handleExportBulletin = (bulletin: MeasurementBulletin) => {
    const bulletinMeasurements = contractMeasurements.filter(m => 
      bulletin.serviceOrderIds.includes(m.serviceOrderId)
    );

    const measurementsByItem = bulletinMeasurements.reduce((acc, m) => {
      if (!acc[m.contractItemId]) {
        acc[m.contractItemId] = 0;
      }
      acc[m.contractItemId] += m.measuredValue;
      return acc;
    }, {} as Record<string, number>);


    const dataForSheet = contract.items.map(item => {
        const measuredValue = measurementsByItem[item.id] || 0;
        const unitPrice = item.materialCost + item.laborCost;
        const totalValue = measuredValue * unitPrice;
        
        return {
            'Item': item.id,
            'Descrição': item.name,
            'Unidade': item.unit,
            'Qtde Medida': measuredValue,
            'Preço Unitário': unitPrice,
            'Valor Total': totalValue,
        };
    });

    const totalValue = dataForSheet.reduce((sum, item) => sum + item['Valor Total'], 0);

    // --- Create Excel Sheet ---
    const wb = XLSX.utils.book_new();
    
    // Create worksheet
    const wsData = [
      ["Boletim de Medição"],
      [bulletin.name],
      [],
      ["Contrato:", contract.title],
      ["Nº Contrato:", contract.id],
      ["PAC:", contract.pac],
      ["Nº SEI:", contract.sei],
      ["Cliente:", contract.client.name],
      [],
      ["Item", "Descrição", "Unidade", "Qtde Medida", "Preço Unitário", "Valor Total"],
      ...dataForSheet.map(item => [
        item.Item, 
        item.Descrição, 
        item.Unidade, 
        item['Qtde Medida'], 
        item['Preço Unitário'],
        item['Valor Total']
      ]),
      [],
      ["", "", "", "", "VALOR TOTAL DO BOLETIM:", totalValue]
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    const safeCellStyle = (cellRef: string, style: any) => {
      if(ws[cellRef]) ws[cellRef].s = style;
    };

    safeCellStyle('A1', { font: { bold: true, sz: 16 }, alignment: { horizontal: 'center' } });
    safeCellStyle('A2', { font: { sz: 14 }, alignment: { horizontal: 'center' } });
    
    // Header Info Styling
    ['A4', 'A5', 'A6', 'A7', 'A8'].forEach(cell => {
        safeCellStyle(cell, { font: { bold: true } });
    });


    // Merges
    if (!ws['!merges']) ws['!merges'] = [];
    ws['!merges'].push(
      { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }, // Title
      { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } }  // Bulletin Name
    );
    
    const tableHeaderRow = 10;
    // Header row style
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach(col => {
      safeCellStyle(`${col}${tableHeaderRow}`, { font: { bold: true }, alignment: { horizontal: 'center' } });
    });
    
    const totalRowIndex = dataForSheet.length + tableHeaderRow + 2;
    safeCellStyle(`E${totalRowIndex}`, { font: { bold: true } });
    safeCellStyle(`F${totalRowIndex}`, { font: { bold: true }, numFmt: '"R$"#,##0.00' });

    // Format currency columns
    for (let i = 0; i < dataForSheet.length; i++) {
        const row = tableHeaderRow + 1 + i;
        if(ws[`E${row}`]) { ws[`E${row}`].t = 'n'; ws[`E${row}`].z = '"R$"#,##0.00'; }
        if(ws[`F${row}`]) { ws[`F${row}`].t = 'n'; ws[`F${row}`].z = '"R$"#,##0.00'; }
    }
    
    // Set column widths
    ws['!cols'] = [
      { wch: 10 }, // Item
      { wch: 40 }, // Descrição
      { wch: 10 }, // Unidade
      { wch: 15 }, // Qtde Medida
      { wch: 15 }, // Preço Unitário
      { wch: 15 }, // Valor Total
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Boletim de Medição");
    
    XLSX.writeFile(wb, `Boletim_${bulletin.name.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`);

    toast({ title: 'Exportação Concluída', description: 'O download do arquivo Excel foi iniciado.'});
  };

  const availableOsForBulletin = contractServiceOrders.filter(os => 
    os.status === 'Concluída' && !contractBulletins.some(b => b.serviceOrderIds.includes(os.id))
  );

  const availableSections = Array.from(new Set(users.filter(u => u.role === 'Chefe de Serviço').map(u => u.section)));
  const availableManagers = users.filter(u => u.role === 'Gestor');
  
  const financialSummary = useMemo(() => {
     const totalBilled = contractBulletins.reduce((bulletinSum, bulletin) => {
        const bulletinMeasurements = contractMeasurements.filter(m => 
            bulletin.serviceOrderIds.includes(m.serviceOrderId)
        );

        const bulletinValue = bulletinMeasurements.reduce((measurementSum, m) => {
            const item = contract.items.find(i => i.id === m.contractItemId);
            const price = item ? item.materialCost + item.laborCost : 0;
            return measurementSum + (m.measuredValue * price);
        }, 0);

        return bulletinSum + bulletinValue;
    }, 0);
    
    const availableBalance = contract.value - totalBilled;

    return { totalBilled, availableBalance };
  }, [contract, contractBulletins, contractMeasurements]);
  
  // --- SCHEDULE LOGIC ---
  
  useEffect(() => {
    // Initialize pending schedule from contract data
    const initialSchedule: Record<string, number> = {};
    contract.schedule?.forEach(item => {
        const key = `${item.year}-${item.month}`;
        initialSchedule[key] = item.predictedValue;
    });
    setPendingSchedule(initialSchedule);
}, [contract.schedule]);


  const handleScheduleChange = (year: number, month: number, value: string) => {
    const key = `${year}-${month}`;
    const numericValue = parseFloat(value) || 0;
    setPendingSchedule(prev => ({
        ...prev,
        [key]: numericValue,
    }));
  };

  const handleSaveSchedule = () => {
    const newSchedule: FinancialScheduleItem[] = Object.entries(pendingSchedule).map(([key, predictedValue]) => {
        const [year, month] = key.split('-').map(Number);
        return { year, month, predictedValue: predictedValue || 0 };
    });

    updateContract({ ...contract, schedule: newSchedule });

    toast({
        title: "Cronograma Salvo",
        description: "As previsões financeiras foram atualizadas com sucesso.",
    });
  };
  
  const getMonthlyBreakdown = () => {
      const breakdown: { year: number; month: number; predicted: number; performed: number; deviation: number }[] = [];
      const start = new Date(contract.startDate + 'T00:00:00Z'); // Ensure UTC
      const end = new Date(contract.endDate + 'T00:00:00Z'); // Ensure UTC
  
      let current = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  
      while (current <= end) {
          const year = current.getUTCFullYear();
          const month = current.getUTCMonth() + 1; // 1-12
  
          // Get Predicted Value
          const scheduleItem = contract.schedule?.find(s => s.year === year && s.month === month);
          const predicted = scheduleItem?.predictedValue || 0;
  
          // Get Performed Value
          const performed = contractBulletins.reduce((sum, bulletin) => {
              const bulletinDate = new Date(bulletin.createdAt);
              if (bulletinDate.getUTCFullYear() === year && (bulletinDate.getUTCMonth() + 1) === month) {
                  const bulletinMeasurements = contractMeasurements.filter(m => bulletin.serviceOrderIds.includes(m.serviceOrderId));
                  const bulletinValue = bulletinMeasurements.reduce((mSum, m) => {
                      const item = contract.items.find(i => i.id === m.contractItemId);
                      const price = item ? item.materialCost + item.laborCost : 0;
                      return mSum + (m.measuredValue * price);
                  }, 0);
                  return sum + bulletinValue;
              }
              return sum;
          }, 0);
  
          breakdown.push({
              year,
              month,
              predicted,
              performed,
              deviation: performed - predicted,
          });
  
          // Move to the next month
          current.setUTCMonth(current.getUTCMonth() + 1);
      }
      return breakdown;
  };

  const monthlyBreakdown = useMemo(getMonthlyBreakdown, [contract.startDate, contract.endDate, contract.schedule, contractBulletins, contractMeasurements]);
  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];


  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-2xl">{contract.title}</CardTitle>
            <CardDescription>{contract.client.name}</CardDescription>
          </div>
           <Badge variant={contract.status === 'Ativo' ? 'default' : 'secondary'}>
             {contract.status}
           </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="service-orders">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="service-orders">Ordens de Serviço</TabsTrigger>
            <TabsTrigger value="measurements">Medições</TabsTrigger>
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="schedule">Cronograma</TabsTrigger>
            <TabsTrigger value="contract-items">Itens do Contrato</TabsTrigger>
            <TabsTrigger value="details">Detalhes</TabsTrigger>
          </TabsList>
          
          {/* Service Orders Tab */}
          <TabsContent value="service-orders" className="pt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5" /> Ordens de Serviço (OS)</CardTitle>
                  <CardDescription>Gerencie as solicitações de serviço e suas medições para este contrato.</CardDescription>
                </div>
                {canEdit && (
                  <Dialog open={isNewOsDialogOpen} onOpenChange={setNewOsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button><FilePlus className="mr-2 h-4 w-4" /> Nova OS</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Nova Ordem de Serviço</DialogTitle>
                        <DialogDescription>Crie uma nova OS para rastrear um serviço específico.</DialogDescription>
                      </DialogHeader>
                      <form id="new-service-order-form" onSubmit={handleAddServiceOrder}>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="title">Título da OS</Label>
                            <Input id="title" name="title" placeholder="ex: Desenvolvimento de novo módulo" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="description">Descrição</Label>
                            <Textarea id="description" name="description" placeholder="Detalhe o escopo do serviço..." />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button type="submit" form="new-service-order-form">Salvar OS</Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nº da OS</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Data Criação</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Valor Total</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contractServiceOrders.length > 0 ? (
                      contractServiceOrders.map((os) => {
                        const osMeasurements = contractMeasurements.filter(m => m.serviceOrderId === os.id);
                        const osTotalValue = osMeasurements.reduce((sum, m) => {
                           const item = contract.items.find(i => i.id === m.contractItemId);
                           const price = item ? item.materialCost + item.laborCost : 0;
                           return sum + (m.measuredValue * price);
                        }, 0);
                        
                        return (
                          <TableRow key={os.id}>
                            <TableCell className="font-mono">{os.id}</TableCell>
                            <TableCell className="font-medium">{os.title}</TableCell>
                            <TableCell>{new Date(os.createdAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                            <TableCell>
                                {canEdit ? (
                                  <Select 
                                    value={os.status} 
                                    onValueChange={(value: ServiceOrderStatus) => handleServiceOrderStatusChange(os.id, value)}
                                  >
                                    <SelectTrigger className="w-[150px] h-9">
                                        <SelectValue>
                                          <Badge variant="outline" className={serviceOrderStatusColors[os.status] + " text-xs"}>{os.status}</Badge>
                                        </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                      {allServiceOrderStatuses.map(status => (
                                        <SelectItem key={status} value={status}>{status}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                ) : (
                                <Badge variant="outline" className={serviceOrderStatusColors[os.status]}>{os.status}</Badge>
                                )}
                            </TableCell>
                            <TableCell className="font-semibold">{formatCurrency(osTotalValue)}</TableCell>
                            <TableCell className="text-right space-x-1">
                              <Button asChild variant="outline" size="sm">
                                <Link href={`/contracts/${contract.id}/os/${os.id}`}>
                                  Detalhes <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                              </Button>
                              {canEdit && (
                                <>
                                  <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => openEditDialog(os)} disabled={os.status !== 'Aberta'}>
                                    <Pencil className="h-4 w-4" />
                                    <span className="sr-only">Editar OS</span>
                                  </Button>
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button variant="destructive" size="icon" className="h-9 w-9" disabled={os.status !== 'Aberta'}>
                                        <Trash2 className="h-4 w-4" />
                                        <span className="sr-only">Excluir OS</span>
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Tem certeza que deseja excluir a OS "{os.title}"? Esta ação não pode ser desfeita e removerá todas as medições associadas a ela.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDeleteServiceOrder(os.id)} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </>
                              )}
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center h-24">Nenhuma Ordem de Serviço registrada.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Measurements Tab */}
          <TabsContent value="measurements" className="pt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                 <div>
                    <CardTitle className="flex items-center gap-2"><Book className="h-5 w-5" /> Boletins de Medição</CardTitle>
                    <CardDescription>Agrupe Ordens de Serviço concluídas para faturamento e relatório.</CardDescription>
                 </div>
                 {canEdit && (
                    <Dialog open={isNewBulletinDialogOpen} onOpenChange={setNewBulletinDialogOpen}>
                        <DialogTrigger asChild>
                        <Button><PlusCircle className="mr-2 h-4 w-4"/> Novo Boletim</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                            <DialogTitle>Novo Boletim de Medição</DialogTitle>
                            <DialogDescription>
                            Crie um novo boletim agrupando as Ordens de Serviço que foram concluídas.
                            </DialogDescription>
                        </DialogHeader>
                        <form id="new-bulletin-form" onSubmit={handleCreateBulletin}>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="bulletin-name">Nome do Boletim</Label>
                                    <Input id="bulletin-name" name="bulletin-name" placeholder="Ex: Medição de Maio/24" required />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                     <div className="space-y-2">
                                        <Label htmlFor="bulletin-month">Mês de Referência</Label>
                                        <Select name="bulletin-month" defaultValue={String(new Date().getMonth() + 1)}>
                                            <SelectTrigger><SelectValue/></SelectTrigger>
                                            <SelectContent>
                                                {monthNames.map((name, index) => (
                                                    <SelectItem key={index} value={String(index + 1)}>{name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="bulletin-year">Ano de Referência</Label>
                                        <Select name="bulletin-year" defaultValue={String(new Date().getFullYear())}>
                                            <SelectTrigger><SelectValue/></SelectTrigger>
                                            <SelectContent>
                                                {[new Date().getFullYear() -1, new Date().getFullYear(), new Date().getFullYear() + 1].map(year => (
                                                    <SelectItem key={year} value={String(year)}>{year}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Ordens de Serviço Concluídas</Label>
                                    <Card className="max-h-64 overflow-y-auto">
                                        <CardContent className="p-3">
                                        {availableOsForBulletin.length > 0 ? (
                                            availableOsForBulletin.map(os => (
                                            <div key={os.id} className="flex items-center space-x-2 py-2 border-b last:border-b-0">
                                                <Checkbox 
                                                id={`os-check-${os.id}`} 
                                                onCheckedChange={(checked) => {
                                                    setSelectedOsForBulletin(prev => ({...prev, [os.id]: !!checked}))
                                                }}
                                                />
                                                <Label htmlFor={`os-check-${os.id}`} className="flex-1 cursor-pointer">
                                                <div className="flex justify-between">
                                                    <span>{os.title}</span>
                                                    <span className="text-muted-foreground font-mono text-xs">{os.id}</span>
                                                </div>
                                                </Label>
                                            </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-muted-foreground text-center py-4">Nenhuma OS concluída disponível para medição.</p>
                                        )}
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setNewBulletinDialogOpen(false)}>Cancelar</Button>
                                <Button type="submit" form="new-bulletin-form">Criar Boletim</Button>
                            </DialogFooter>
                        </form>
                        </DialogContent>
                    </Dialog>
                 )}
              </CardHeader>
               <CardContent>
                {contractBulletins.length > 0 ? (
                  <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Nome do Boletim</TableHead>
                            <TableHead>Mês de Referência</TableHead>
                            <TableHead className="text-right">Valor Total</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {contractBulletins.map(bulletin => {
                            const bulletinMeasurements = contractMeasurements.filter(m => bulletin.serviceOrderIds.includes(m.serviceOrderId));
                            const bulletinTotalValue = bulletinMeasurements.reduce((sum, m) => {
                                const item = contract.items.find(i => i.id === m.contractItemId);
                                const price = item ? (item.materialCost || 0) + (item.laborCost || 0) : 0;
                                return sum + (m.measuredValue * price);
                            }, 0);

                            const bulletinDate = new Date(bulletin.createdAt);
                            const refMonth = `${monthNames[bulletinDate.getUTCMonth()]}/${String(bulletinDate.getUTCFullYear()).slice(-2)}`;
                            
                            const consolidatedMeasurements = Array.from(bulletinMeasurements.reduce((acc, m) => {
                                const existing = acc.get(m.contractItemId);
                                const itemInfo = contract.items.find(i => i.id === m.contractItemId);
                                const price = (itemInfo?.materialCost || 0) + (itemInfo?.laborCost || 0);

                                if (existing) {
                                    existing.measuredValue += m.measuredValue;
                                    existing.totalValue += m.measuredValue * price;
                                } else {
                                    acc.set(m.contractItemId, { ...m, totalValue: m.measuredValue * price });
                                }
                                return acc;
                            }, new Map<string, Measurement & { totalValue: number }>()).values());


                            return (
                                <TableRow key={bulletin.id}>
                                    <TableCell className="font-medium">{bulletin.name}</TableCell>
                                    <TableCell>{refMonth}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(bulletinTotalValue)}</TableCell>
                                    <TableCell className="text-right space-x-2">
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="outline" size="sm"><List className="mr-2 h-4 w-4"/> Detalhes</Button>
                                            </DialogTrigger>
                                            <DialogContent className="sm:max-w-2xl">
                                                <DialogHeader>
                                                    <DialogTitle>{bulletin.name}</DialogTitle>
                                                    <DialogDescription>
                                                        Detalhes do boletim, OS incluídas e itens medidos.
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <div className="py-4 space-y-4">
                                                    <div className='flex justify-between items-center'>
                                                        <div>
                                                            <h4 className="font-semibold mb-2">Ordens de Serviço Incluídas:</h4>
                                                            <ul className="list-disc pl-5 text-sm text-muted-foreground">
                                                            {bulletin.serviceOrderIds.map(osId => (
                                                                <li key={osId}>{serviceOrders.find(os => os.id === osId)?.title || osId}</li>
                                                            ))}
                                                            </ul>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            {imsReports.some(report => report.bulletinId === bulletin.id) && (
                                                                <Button asChild variant="secondary" size="sm">
                                                                <Link href={`/ims/new/${bulletin.id}`}>
                                                                    <ClipboardCheck className="mr-2 h-4 w-4" />
                                                                    Consultar IMS
                                                                </Link>
                                                                </Button>
                                                            )}
                                                            <Button variant="outline" size="sm" onClick={() => handleExportBulletin(bulletin)}>
                                                                <FileDown className="mr-2 h-4 w-4" />
                                                                Exportar
                                                            </Button>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Itens Medidos (Consolidado):</h4>
                                                        <Table>
                                                            <TableHeader>
                                                                <TableRow>
                                                                    <TableHead>Item</TableHead>
                                                                    <TableHead className="text-right">Quantidade Medida</TableHead>
                                                                    <TableHead className="text-right">Valor</TableHead>
                                                                </TableRow>
                                                            </TableHeader>
                                                            <TableBody>
                                                                {consolidatedMeasurements.length > 0 ? (
                                                                    consolidatedMeasurements.map(item => (
                                                                        <TableRow key={item.id}>
                                                                            <TableCell>{getItemName(item.contractItemId)}</TableCell>
                                                                            <TableCell className="text-right">{item.measuredValue}</TableCell>
                                                                            <TableCell className="text-right">{formatCurrency(item.totalValue)}</TableCell>
                                                                        </TableRow>
                                                                    ))
                                                                ) : (
                                                                     <TableRow>
                                                                        <TableCell colSpan={3} className="text-center h-24">Nenhum item medido neste boletim.</TableCell>
                                                                    </TableRow>
                                                                )}
                                                            </TableBody>
                                                        </Table>
                                                    </div>
                                                </div>
                                            </DialogContent>
                                        </Dialog>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center text-muted-foreground h-24 flex items-center justify-center">
                    Nenhum boletim de medição criado ainda.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Overview Tab */}
           <TabsContent value="overview" className="pt-6">
            <Card>
              <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Desempenho Físico-Financeiro</CardTitle>
                  <CardDescription>Comparativo visual entre os valores previstos e realizados ao longo do contrato.</CardDescription>
              </CardHeader>
              <CardContent className="pl-2 pr-6">
                 <ContractScheduleChart 
                    contract={contract} 
                    bulletins={contractBulletins} 
                    measurements={contractMeasurements} 
                 />
              </CardContent>
            </Card>
           </TabsContent>
          
           {/* Schedule Tab */}
           <TabsContent value="schedule" className="pt-6">
             <Card>
               <CardHeader>
                 <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" /> Cronograma Físico-Financeiro</CardTitle>
                      <CardDescription>Compare os valores previstos com os realizados mensalmente.</CardDescription>
                    </div>
                    {isAdmin && (
                        <Button size="sm" onClick={handleSaveSchedule}>
                            <Save className="mr-2 h-4 w-4"/> Salvar Previsões
                        </Button>
                    )}
                 </div>
               </CardHeader>
               <CardContent>
                 <Table>
                   <TableHeader>
                     <TableRow>
                       <TableHead className="w-[200px]">Mês/Ano</TableHead>
                       <TableHead className="text-right">Previsão (R$)</TableHead>
                       <TableHead className="text-right">Realizado (R$)</TableHead>
                       <TableHead className="text-right">Desvio (R$)</TableHead>
                     </TableRow>
                   </TableHeader>
                   <TableBody>
                     {monthlyBreakdown.map(({ year, month, predicted, performed, deviation }) => {
                       const key = `${year}-${month}`;
                       return (
                         <TableRow key={key}>
                           <TableCell className="font-medium">{monthNames[month - 1]} de {year}</TableCell>
                           <TableCell className="text-right">
                             <Input
                               type="number"
                               className="text-right"
                               placeholder="0.00"
                               disabled={!isAdmin}
                               value={pendingSchedule[key] || ''}
                               onChange={(e) => handleScheduleChange(year, month, e.target.value)}
                             />
                           </TableCell>
                           <TableCell className="text-right">{formatCurrency(performed)}</TableCell>
                           <TableCell className={`text-right font-semibold ${deviation < 0 && performed > 0 ? 'text-red-500' : deviation > 0 ? 'text-green-600' : ''}`}>
                             {formatCurrency(deviation)}
                           </TableCell>
                         </TableRow>
                       );
                     })}
                   </TableBody>
                 </Table>
               </CardContent>
             </Card>
           </TabsContent>
           
          {/* Contract Items Tab */}
          <TabsContent value="contract-items" className="pt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" /> Itens do Contrato</CardTitle>
                <CardDescription>Itens e serviços quantificáveis incluídos no contrato. Os saldos são atualizados por todas as medições.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Unid.</TableHead>
                      <TableHead className="text-right">Qtde. Contratada</TableHead>
                      <TableHead className="text-right">Saldo Restante</TableHead>
                      <TableHead className="text-right">Preço Unit. (M+MO)</TableHead>
                      <TableHead className="text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contract.items.length > 0 ? (
                      contract.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>{item.unit}</TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right font-bold">{itemBalances.get(item.id) ?? item.quantity}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.materialCost + item.laborCost)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(item.quantity * (item.materialCost + item.laborCost))}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center h-24">Nenhum item registrado para este contrato.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Details Tab */}
          <TabsContent value="details" className="pt-6">
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 grid gap-6">
                    <Card>
                       <CardHeader className="flex flex-row items-center justify-between">
                         <CardTitle className="text-lg">Informações Gerais</CardTitle>
                          {isAdmin && (
                            <Dialog open={isEditContractDialogOpen} onOpenChange={setEditContractDialogOpen}>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm"><Pencil className="mr-2 h-4 w-4" /> Editar</Button>
                              </DialogTrigger>
                              <DialogContent className="sm:max-w-2xl">
                                 <form onSubmit={handleSubmit(handleEditContract)}>
                                    <DialogHeader>
                                      <DialogTitle>Editar Contrato</DialogTitle>
                                      <DialogDescription>
                                        Altere as informações gerais do contrato.
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="py-4 space-y-6">
                                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                          <div className="space-y-2">
                                            <Label htmlFor="title">Título do Contrato</Label>
                                            <Controller name="title" control={control} render={({ field }) => <Input id="title" {...field} />} />
                                            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
                                          </div>
                                          <div className="space-y-2">
                                            <Label htmlFor="clientName">Nome do Cliente</Label>
                                            <Controller name="clientName" control={control} render={({ field }) => <Input id="clientName" {...field} />} />
                                            {errors.clientName && <p className="text-sm text-destructive">{errors.clientName.message}</p>}
                                          </div>
                                          <div className="space-y-2">
                                            <Label htmlFor="pac">PAC</Label>
                                            <Controller name="pac" control={control} render={({ field }) => <Input id="pac" {...field} />} />
                                            {errors.pac && <p className="text-sm text-destructive">{errors.pac.message}</p>}
                                          </div>
                                          <div className="space-y-2">
                                            <Label htmlFor="sei">Nº SEI</Label>
                                            <Controller name="sei" control={control} render={({ field }) => <Input id="sei" {...field} />} />
                                            {errors.sei && <p className="text-sm text-destructive">{errors.sei.message}</p>}
                                          </div>
                                          <div className="space-y-2">
                                            <Label htmlFor="startDate">Data de Início</Label>
                                            <Controller name="startDate" control={control} render={({ field }) => <Input id="startDate" type="date" {...field} />} />
                                            {errors.startDate && <p className="text-sm text-destructive">{errors.startDate.message}</p>}
                                          </div>
                                          <div className="space-y-2">
                                            <Label htmlFor="endDate">Data de Fim</Label>
                                            <Controller name="endDate" control={control} render={({ field }) => <Input id="endDate" type="date" {...field} />} />
                                            {errors.endDate && <p className="text-sm text-destructive">{errors.endDate.message}</p>}
                                          </div>
                                           <div className="space-y-2">
                                                <Label htmlFor="officialEmail">Email de Comunicação Oficial</Label>
                                                <Controller name="officialEmail" control={control} render={({ field }) => <Input id="officialEmail" type="email" {...field} />} />
                                                {errors.officialEmail && <p className="text-sm text-destructive">{errors.officialEmail.message}</p>}
                                           </div>
                                          <div className="space-y-2">
                                            <Label htmlFor="section">Seção Responsável</Label>
                                            <Controller name="section" control={control} render={({ field }) => (
                                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <SelectTrigger id="section"><SelectValue placeholder="Selecione a seção" /></SelectTrigger>
                                                <SelectContent>
                                                  {availableSections.map(section => (<SelectItem key={section} value={section}>{section}</SelectItem>))}
                                                </SelectContent>
                                              </Select>
                                            )} />
                                            {errors.section && <p className="text-sm text-destructive">{errors.section.message}</p>}
                                          </div>
                                           <div className="md:col-span-2 space-y-2">
                                              <Label htmlFor="imsTemplateId">Modelo de IMS</Label>
                                              <Controller
                                                name="imsTemplateId"
                                                control={control}
                                                render={({ field }) => (
                                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <SelectTrigger id="imsTemplateId">
                                                      <SelectValue placeholder="Selecione o modelo de IMS" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                      {imsTemplates.map(template => (
                                                        <SelectItem key={template.id} value={template.id}>{template.name}</SelectItem>
                                                      ))}
                                                    </SelectContent>
                                                  </Select>
                                                )}
                                              />
                                            </div>
                                          <div className="md:col-span-2 space-y-2">
                                            <Label htmlFor="terms">Termos e Condições</Label>
                                            <Controller name="terms" control={control} render={({ field }) => (<Textarea id="terms" placeholder="Descreva os termos..." {...field} />)} />
                                          </div>
                                        </div>

                                        <Card>
                                          <CardHeader>
                                            <CardTitle className="flex items-center gap-2 text-base"><Users className="h-5 w-5"/> Gestores do Contrato</CardTitle>
                                            <CardDescription>Selecione os gestores que terão acesso a este contrato.</CardDescription>
                                          </CardHeader>
                                          <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                            {availableManagers.map(manager => (
                                              <div key={manager.id} className="flex items-center space-x-2">
                                                <Checkbox 
                                                  id={`edit-manager-${manager.id}`}
                                                  checked={selectedManagers.includes(manager.id)}
                                                  onCheckedChange={(checked) => {
                                                      setSelectedManagers(prev => 
                                                        checked 
                                                          ? [...prev, manager.id] 
                                                          : prev.filter(id => id !== manager.id)
                                                      );
                                                  }}
                                                />
                                                <Label htmlFor={`edit-manager-${manager.id}`} className="font-normal">{manager.name}</Label>
                                              </div>
                                            ))}
                                          </CardContent>
                                        </Card>

                                    </div>
                                    <DialogFooter>
                                      <Button type="button" variant="outline" onClick={() => setEditContractDialogOpen(false)}>Cancelar</Button>
                                      <Button type="submit">Salvar Alterações</Button>
                                    </DialogFooter>
                                  </form>
                               </DialogContent>
                            </Dialog>
                          )}
                      </CardHeader>
                      <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-y-6 gap-x-4 text-sm">
                           <div className="flex items-start gap-2">
                              <Hash className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Número do Contrato</p>
                                  <p className="font-medium">{contract.id}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-2">
                              <Hash className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">PAC</p>
                                  <p className="font-medium">{contract.pac}</p>
                              </div>
                          </div>
                           <div className="flex items-start gap-2">
                              <Hash className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Nº SEI</p>
                                  <p className="font-medium">{contract.sei}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-2">
                              <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Data de Início</p>
                                  <p className="font-medium">{new Date(contract.startDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-2">
                              <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Data de Fim</p>
                                  <p className="font-medium">{new Date(contract.endDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-2">
                              <DollarSign className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Valor do Contrato</p>
                                  <p className="font-medium">{formatCurrency(contract.value)}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-2">
                              <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Email de Comunicação</p>
                                  <p className="font-medium">{contract.officialEmail}</p>
                              </div>
                          </div>
                          {isAdmin && (
                            <div className="flex items-start gap-2">
                              <BadgeCheck className="h-5 w-5 text-muted-foreground mt-0.5" />
                                <div>
                                    <p className="text-muted-foreground">Status do Contrato</p>
                                    <Select value={contract.status} onValueChange={(value: ContractStatus) => handleStatusChange(value)}>
                                      <SelectTrigger className="w-[180px] h-9 mt-1">
                                        <SelectValue placeholder="Alterar status" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="Ativo">Ativo</SelectItem>
                                        <SelectItem value="Inativo">Inativo</SelectItem>
                                      </SelectContent>
                                    </Select>
                                </div>
                            </div>
                          )}
                          <div className="flex items-start gap-2">
                              <ClipboardCheck className="h-5 w-5 text-muted-foreground mt-0.5" />
                              <div>
                                  <p className="text-muted-foreground">Modelo de IMS</p>
                                  <p className="font-medium">{imsTemplates.find(t => t.id === contract.imsTemplateId)?.name || 'Nenhum'}</p>
                              </div>
                          </div>
                      </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg"><FileText className="h-5 w-5" /> Termos &amp; Condições</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground font-mono text-sm">{contract.terms || 'Nenhum termo especificado.'}</p>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 grid gap-6 content-start">
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg"><Shield className="h-5 w-5" /> Acesso &amp; Responsáveis</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <h4 className="font-semibold">Seção Responsável</h4>
                                <p className="text-muted-foreground">{contract.section}</p>
                            </div>
                            <div>
                                <h4 className="font-semibold">Gestores do Contrato</h4>
                                <ul className="list-disc pl-5 text-muted-foreground">
                                   {contract.managerIds.map(id => {
                                     const manager = users.find(u => u.id === id);
                                     return <li key={id}>{manager ? manager.name : 'Usuário desconhecido'}</li>
                                   })}
                                   {contract.managerIds.length === 0 && <p className="text-sm">Nenhum gestor atribuído.</p>}
                                </ul>
                            </div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg"><DollarSign className="h-5 w-5" /> Resumo Financeiro</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                           <div className="flex items-center justify-between border-b pb-2">
                                <span className="text-muted-foreground flex items-center gap-2"><Receipt className="h-4 w-4"/> Valor Total Faturado</span>
                                <span className="font-semibold">{formatCurrency(financialSummary.totalBilled)}</span>
                            </div>
                             <div className="flex items-center justify-between">
                                <span className="text-muted-foreground flex items-center gap-2"><Wallet className="h-4 w-4"/> Saldo Disponível</span>
                                <span className="font-semibold text-green-600">{formatCurrency(financialSummary.availableBalance)}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
          </TabsContent>

        </Tabs>
        
        {/* Edit OS Dialog */}
        <Dialog open={isEditOsDialogOpen} onOpenChange={setEditOsDialogOpen}>
            <DialogContent>
            <DialogHeader>
                <DialogTitle>Editar Ordem de Serviço</DialogTitle>
                <DialogDescription>Atualize as informações da OS selecionada.</DialogDescription>
            </DialogHeader>
            <form id="edit-service-order-form" onSubmit={handleEditServiceOrder}>
                <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="title">Título da OS</Label>
                    <Input id="title" name="title" defaultValue={osToEdit?.title} required />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea id="description" name="description" defaultValue={osToEdit?.description} />
                </div>
                </div>
                <DialogFooter>
                <Button type="submit" form="edit-service-order-form">Salvar Alterações</Button>
                </DialogFooter>
            </form>
            </DialogContent>
        </Dialog>
         {/* IMS Prompt Dialog */}
        <AlertDialog open={isImsPromptOpen} onOpenChange={setImsPromptOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Instrumento de Medição de Serviços (IMS)</AlertDialogTitle>
                    <AlertDialogDescription>
                        O boletim de medição foi criado com sucesso. Você deseja preencher o relatório de IMS para este boletim agora?
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setLastCreatedBulletin(null)}>Depois</AlertDialogCancel>
                    <AlertDialogAction onClick={() => {
                        if (lastCreatedBulletin) {
                            router.push(`/ims/new/${lastCreatedBulletin.id}`);
                        }
                    }}>Sim, preencher</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
