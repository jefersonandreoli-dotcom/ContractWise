'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  FileText,
  DollarSign,
  BarChart,
  FilePlus,
  CheckCircle,
  Clock,
  AlertCircle,
  ClipboardList,
  Package,
  ArrowRight,
  Pencil,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { Contract, Measurement, Invoice, InvoiceStatus, ServiceOrder, ServiceOrderStatus } from '@/lib/types';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useSearchParams } from 'next/navigation';

const statusIcons = {
  Pago: <CheckCircle className="h-4 w-4 text-green-500" />,
  Pendente: <Clock className="h-4 w-4 text-yellow-500" />,
  Vencida: <AlertCircle className="h-4 w-4 text-red-500" />,
};

const invoiceStatusTranslations: Record<InvoiceStatus, string> = {
  Paid: 'Pago',
  Pending: 'Pendente',
  Overdue: 'Vencida',
};

const serviceOrderStatusColors: Record<ServiceOrderStatus, string> = {
  Aberta: 'bg-blue-100 text-blue-800 border-blue-200',
  'Em Andamento': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Concluída: 'bg-green-100 text-green-800 border-green-200',
  Cancelada: 'bg-gray-100 text-gray-800 border-gray-200',
};

interface ContractDetailsProps {
  contract: Contract;
  serviceOrders: ServiceOrder[];
  setServiceOrders: React.Dispatch<React.SetStateAction<ServiceOrder[]>>;
  measurements: Measurement[];
  setMeasurements: React.Dispatch<React.SetStateAction<Measurement[]>>;
}

export default function ContractDetails({ contract, serviceOrders, setServiceOrders, measurements, setMeasurements }: ContractDetailsProps) {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isNewOsDialogOpen, setNewOsDialogOpen] = useState(false);
  const [isEditOsDialogOpen, setEditOsDialogOpen] = useState(false);
  const [osToEdit, setOsToEdit] = useState<ServiceOrder | null>(null);

  // Effect to load state from URL on component mount
  useEffect(() => {
    const serviceOrdersParam = searchParams.get('serviceOrders');
    if (serviceOrdersParam) {
      try {
        setServiceOrders(JSON.parse(decodeURIComponent(serviceOrdersParam)));
      } catch (e) {
        console.error("Failed to parse service orders from URL", e);
      }
    }
    const measurementsParam = searchParams.get('measurements');
    if (measurementsParam) {
       try {
        setMeasurements(JSON.parse(decodeURIComponent(measurementsParam)));
      } catch (e) {
        console.error("Failed to parse measurements from URL", e);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  const itemBalances = useMemo(() => {
    const balances = new Map<string, number>();
    contract.items.forEach(item => {
      balances.set(item.id, item.quantity);
    });
    measurements.forEach(m => {
      balances.set(m.contractItemId, (balances.get(m.contractItemId) || 0) - m.measuredValue);
    });
    return balances;
  }, [contract.items, measurements]);
  
  const handleAddServiceOrder = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    const newOsNumber = serviceOrders.length + 1;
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
    setServiceOrders([newServiceOrder, ...serviceOrders]);
    setNewOsDialogOpen(false);
    toast({
      title: 'Ordem de Serviço Criada',
      description: `A OS "${newServiceOrder.title}" foi criada com sucesso.`,
    });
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

    setServiceOrders(serviceOrders.map(os => os.id === osToEdit.id ? updatedServiceOrder : os));
    setEditOsDialogOpen(false);
    setOsToEdit(null);
    toast({
      title: 'Ordem de Serviço Atualizada',
      description: `A OS "${updatedServiceOrder.title}" foi atualizada.`,
    });
  };

  const openEditDialog = (os: ServiceOrder) => {
    setOsToEdit(os);
    setEditOsDialogOpen(true);
  };
  
  const handleFinalizeServiceOrder = (osId: string) => {
    const osToFinalize = serviceOrders.find(os => os.id === osId);
    if (!osToFinalize) return;

    // Check if the OS has any measurements
    const hasMeasurements = measurements.some(m => m.serviceOrderId === osId);
    if (!hasMeasurements) {
      toast({
        variant: 'destructive',
        title: 'Finalização Bloqueada',
        description: 'Não é possível finalizar uma OS sem medições registradas.',
      });
      return;
    }

    const lastMeasurementNumber = serviceOrders.reduce((max, os) => Math.max(max, os.measurementNumber || 0), 0);

    setServiceOrders(serviceOrders.map(os => {
      if (os.id === osId) {
        return {
          ...os,
          status: 'Concluída',
          measurementNumber: lastMeasurementNumber + 1
        };
      }
      return os;
    }));

    toast({
      title: 'Ordem de Serviço Finalizada',
      description: `A OS foi marcada como concluída e recebeu o número de medição ${lastMeasurementNumber + 1}.`,
    });
  };


  const handleGenerateInvoice = () => {
    const newInvoice: Invoice = {
      id: `INV-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      amount: contract.value / 12, // Dummy logic
      status: 'Pending',
    };
    setInvoices([newInvoice, ...invoices]);
     toast({
      title: 'Fatura Gerada',
      description: `Fatura ${newInvoice.id} de R$${newInvoice.amount.toFixed(2)} criada.`,
    });
  };
  
  const handleInvoiceStatusChange = (invoiceId: string, newStatus: InvoiceStatus) => {
    setInvoices(invoices.map(inv => inv.id === invoiceId ? { ...inv, status: newStatus } : inv));
  };
  
  const getItemName = (contractItemId: string) => {
    return contract.items.find(i => i.id === contractItemId)?.name || 'N/A';
  }

  // Helper to construct the URL with current state for navigation
  const getOsLink = (osId: string) => {
    const soParam = encodeURIComponent(JSON.stringify(serviceOrders));
    const mParam = encodeURIComponent(JSON.stringify(measurements));
    return `/contracts/${contract.id}/os/${osId}?serviceOrders=${soParam}&measurements=${mParam}`;
  }


  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{contract.title}</CardTitle>
        <CardDescription>{contract.client.name}</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="details">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="details">Detalhes</TabsTrigger>
            <TabsTrigger value="contract-items">Itens do Contrato</TabsTrigger>
            <TabsTrigger value="service-orders">Ordens de Serviço</TabsTrigger>
            <TabsTrigger value="all-measurements">Medições Gerais</TabsTrigger>
            <TabsTrigger value="invoices">Faturas</TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="pt-6">
            <div className="grid gap-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Data de Início</p>
                            <p className="font-medium">{new Date(contract.startDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Data de Fim</p>
                            <p className="font-medium">{new Date(contract.endDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Valor do Contrato</p>
                            <p className="font-medium">{contract.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
                        </div>
                    </div>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg"><FileText className="h-5 w-5" /> Termos & Condições</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground font-mono text-sm">{contract.terms}</p>
                    </CardContent>
                </Card>
            </div>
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
                      <TableHead className="text-right">Quantidade Contratada</TableHead>
                      <TableHead className="text-right">Saldo Restante</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contract.items.length > 0 ? (
                      contract.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right font-bold">{itemBalances.get(item.id) ?? item.quantity}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center h-24">Nenhum item registrado para este contrato.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Service Orders Tab */}
          <TabsContent value="service-orders" className="pt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5" /> Ordens de Serviço (OS)</CardTitle>
                  <CardDescription>Gerencie as solicitações de serviço e suas medições para este contrato.</CardDescription>
                </div>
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
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nº da OS</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Data Criação</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {serviceOrders.length > 0 ? (
                      serviceOrders.map((os) => (
                        <TableRow key={os.id}>
                           <TableCell className="font-mono">{os.id}</TableCell>
                          <TableCell className="font-medium">{os.title}</TableCell>
                          <TableCell><Badge variant="outline" className={serviceOrderStatusColors[os.status]}>{os.status}</Badge></TableCell>
                          <TableCell>{new Date(os.createdAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                          <TableCell className="text-right space-x-1">
                             <Button asChild variant="outline" size="sm">
                              <Link href={getOsLink(os.id)}>
                                Detalhes <ArrowRight className="ml-2 h-4 w-4" />
                              </Link>
                            </Button>
                            {os.status === 'Aberta' && (
                              <>
                                <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => openEditDialog(os)}>
                                  <Pencil className="h-4 w-4" />
                                  <span className="sr-only">Editar OS</span>
                                </Button>
                                 <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="outline" size="icon" className="h-9 w-9 hover:bg-green-50 hover:text-green-700">
                                      <Check className="h-4 w-4" />
                                      <span className="sr-only">Finalizar OS</span>
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Confirmar Finalização da OS</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        A OS "{os.title}" será marcada como "Concluída" e receberá um número de medição. 
                                        Após a finalização, não será mais possível adicionar novas medições a ela.
                                        <br/><br/>
                                        <div className="flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3 rounded-md">
                                          <AlertTriangle className="h-5 w-5" />
                                          <p>Esta ação não poderá ser desfeita.</p>
                                        </div>
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleFinalizeServiceOrder(os.id)}>
                                        Sim, finalizar
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">Nenhuma Ordem de Serviço registrada.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* All Measurements Tab */}
          <TabsContent value="all-measurements" className="pt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Todas as Medições</CardTitle>
                <CardDescription>Acompanhe o histórico consolidado de todas as medições registradas para este contrato.</CardDescription>
              </CardHeader>
               <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ordem de Serviço</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Item Medido</TableHead>
                      <TableHead className="text-right">Valor Medido</TableHead>
                      <TableHead>Notas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {measurements.length > 0 ? (
                      measurements.map((m) => {
                        const serviceOrder = serviceOrders.find(os => os.id === m.serviceOrderId);
                        return (
                          <TableRow key={m.id}>
                            <TableCell className="font-medium">{serviceOrder?.title || m.serviceOrderId}</TableCell>
                            <TableCell>{new Date(m.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                            <TableCell>{getItemName(m.contractItemId)}</TableCell>
                            <TableCell className="text-right">{m.measuredValue}</TableCell>
                            <TableCell>{m.notes}</TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">
                          Nenhuma medição registrada ainda.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="pt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" /> Faturas</CardTitle>
                  <CardDescription>Gerencie cobranças e pagamentos.</CardDescription>
                </div>
                <Button onClick={handleGenerateInvoice}>
                  <FilePlus className="mr-2 h-4 w-4" /> Gerar Fatura
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID da Fatura</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.length > 0 ? (
                      invoices.map((inv) => (
                        <TableRow key={inv.id}>
                          <TableCell className="font-mono">{inv.id}</TableCell>
                          <TableCell>{new Date(inv.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                          <TableCell className="text-right">{inv.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</TableCell>
                          <TableCell>
                            <Select defaultValue={inv.status} onValueChange={(value: InvoiceStatus) => handleInvoiceStatusChange(inv.id, value)}>
                              <SelectTrigger className="w-[120px]">
                                <SelectValue>
                                  <div className="flex items-center gap-2">
                                    {statusIcons[invoiceStatusTranslations[inv.status]]}
                                    <span className="capitalize">{invoiceStatusTranslations[inv.status]}</span>
                                  </div>
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Paid">
                                  <div className="flex items-center gap-2">
                                    {statusIcons.Pago} {invoiceStatusTranslations.Paid}
                                  </div>
                                </SelectItem>
                                <SelectItem value="Pending">
                                  <div className="flex items-center gap-2">
                                    {statusIcons.Pendente} {invoiceStatusTranslations.Pending}
                                  </div>
                                </SelectItem>
                                <SelectItem value="Overdue">
                                  <div className="flex items-center gap-2">
                                    {statusIcons.Vencida} {invoiceStatusTranslations.Overdue}
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                          Nenhuma fatura gerada ainda.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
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
      </CardContent>
    </Card>
  );
}
