'use client';

import { useState, useMemo } from 'react';
import {
  Calendar,
  FileText,
  DollarSign,
  BarChart,
  FilePlus,
  Zap,
  CheckCircle,
  Clock,
  AlertCircle,
  ClipboardList,
  Package,
} from 'lucide-react';
import { Contract, Measurement, Invoice, InvoiceStatus, ServiceOrder, ServiceOrderStatus, ContractItem } from '@/lib/types';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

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

export default function ContractDetails({ contract }: { contract: Contract }) {
  const { toast } = useToast();
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [isMeasurementDialogOpen, setMeasurementDialogOpen] = useState(false);
  const [isServiceOrderDialogOpen, setServiceOrderDialogOpen] = useState(false);
  const [selectedServiceOrder, setSelectedServiceOrder] = useState<ServiceOrder | null>(null);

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
    const newServiceOrder: ServiceOrder = {
      id: `OS-${Date.now()}`,
      contractId: contract.id,
      title: formData.get('title') as string,
      description: formData.get('description') as string,
      status: 'Aberta',
      createdAt: new Date().toISOString(),
    };
    setServiceOrders([newServiceOrder, ...serviceOrders]);
    setServiceOrderDialogOpen(false);
    toast({
      title: 'Ordem de Serviço Criada',
      description: `A OS "${newServiceOrder.title}" foi criada com sucesso.`,
    });
  };

  const handleAddMeasurement = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedServiceOrder) return;
    const formData = new FormData(event.currentTarget);
    const contractItemId = formData.get('contractItemId') as string;
    const measuredValue = parseFloat(formData.get('measuredValue') as string);
    const notes = formData.get('notes') as string;

    const balance = itemBalances.get(contractItemId) || 0;
    if (measuredValue > balance) {
      toast({
        variant: 'destructive',
        title: 'Valor Inválido',
        description: `A medição (${measuredValue}) não pode ser maior que o saldo restante (${balance}).`,
      });
      return;
    }
    
    const newMeasurement: Measurement = {
      id: `M-${Date.now()}`,
      serviceOrderId: selectedServiceOrder.id,
      contractItemId,
      date: new Date().toISOString().split('T')[0],
      measuredValue,
      notes,
    };
    setMeasurements([newMeasurement, ...measurements]);
    setMeasurementDialogOpen(false);
    setSelectedServiceOrder(null);
    const contractItem = contract.items.find(i => i.id === contractItemId);
    toast({
      title: 'Medição Adicionada',
      description: `Nova medição para "${contractItem?.name}" foi salva na OS "${selectedServiceOrder.title}".`,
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

  const fillWithAI = (form: HTMLFormElement) => {
    if (contract.items.length > 0) {
      const firstItemWithBalance = contract.items.find(i => (itemBalances.get(i.id) || 0) > 0);
      if (firstItemWithBalance) {
        form.contractItemId.value = firstItemWithBalance.id;
        form.measuredValue.value = "1";
        form.notes.value = "Análise de IA: O serviço foi executado conforme o esperado, consumindo uma unidade. O impacto no progresso geral do projeto é positivo.";
         toast({
          title: 'Varredura de IA Concluída',
          description: 'O formulário foi pré-preenchido com dados detectados por IA.',
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'IA não pôde preencher',
          description: 'Nenhum item de contrato com saldo disponível encontrado.',
        });
      }
    }
  }

  const openMeasurementDialog = (serviceOrder: ServiceOrder) => {
    setSelectedServiceOrder(serviceOrder);
    setMeasurementDialogOpen(true);
  };
  
  const getItemName = (contractItemId: string) => {
    return contract.items.find(i => i.id === contractItemId)?.name || 'N/A';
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
            <TabsTrigger value="measurements">Medições</TabsTrigger>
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
                            <p className="font-medium">{new Date(contract.startDate).toLocaleDateString()}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Data de Fim</p>
                            <p className="font-medium">{new Date(contract.endDate).toLocaleDateString()}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Valor do Contrato</p>
                            <p className="font-medium">R$ {contract.value.toLocaleString('pt-BR')}</p>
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
                <CardDescription>Itens e serviços quantificáveis incluídos no contrato.</CardDescription>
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
                  <CardDescription>Gerencie as solicitações de serviço para este contrato.</CardDescription>
                </div>
                <Dialog open={isServiceOrderDialogOpen} onOpenChange={setServiceOrderDialogOpen}>
                  <DialogTrigger asChild>
                    <Button><FilePlus className="mr-2 h-4 w-4" /> Nova OS</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Nova Ordem de Serviço</DialogTitle>
                      <DialogDescription>Crie uma nova OS para rastrear um serviço específico.</DialogDescription>
                    </DialogHeader>
                    <form id="service-order-form" onSubmit={handleAddServiceOrder}>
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
                        <Button type="submit" form="service-order-form">Salvar OS</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Data Criação</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {serviceOrders.length > 0 ? (
                      serviceOrders.map((os) => (
                        <TableRow key={os.id}>
                          <TableCell className="font-medium">{os.title}</TableCell>
                          <TableCell><Badge variant="outline" className={serviceOrderStatusColors[os.status]}>{os.status}</Badge></TableCell>
                          <TableCell>{new Date(os.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Button variant="outline" size="sm" onClick={() => openMeasurementDialog(os)} disabled={contract.items.length === 0}>
                              <FilePlus className="mr-2 h-4 w-4" /> Adicionar Medição
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">Nenhuma Ordem de Serviço registrada.</TableCell>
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
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Medições</CardTitle>
                <CardDescription>Acompanhe o desempenho do serviço e os marcos de todas as Ordens de Serviço.</CardDescription>
              </CardHeader>
               <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>OS</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Item Medido</TableHead>
                      <TableHead>Valor Medido</TableHead>
                      <TableHead>Notas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {measurements.length > 0 ? (
                      measurements.map((m) => {
                        const serviceOrder = serviceOrders.find(os => os.id === m.serviceOrderId);
                        return (
                          <TableRow key={m.id}>
                            <TableCell className="font-mono text-xs">{serviceOrder?.title || m.serviceOrderId}</TableCell>
                            <TableCell>{new Date(m.date).toLocaleDateString()}</TableCell>
                            <TableCell>{getItemName(m.contractItemId)}</TableCell>
                            <TableCell>{m.measuredValue}</TableCell>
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
                      <TableHead>Valor</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.length > 0 ? (
                      invoices.map((inv) => (
                        <TableRow key={inv.id}>
                          <TableCell className="font-mono">{inv.id}</TableCell>
                          <TableCell>{new Date(inv.date).toLocaleDateString()}</TableCell>
                          <TableCell>R$ {inv.amount.toLocaleString('pt-BR')}</TableCell>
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
      </CardContent>

       {/* Measurement Dialog */}
       <Dialog open={isMeasurementDialogOpen} onOpenChange={setMeasurementDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Medição para OS: "{selectedServiceOrder?.title}"</DialogTitle>
              <DialogDescription>
                Registre o consumo de um item de contrato para esta Ordem de Serviço.
              </DialogDescription>
            </DialogHeader>
            <form id="measurement-form" onSubmit={handleAddMeasurement}>
              <div className="space-y-4 py-4">
                <Button type="button" variant="outline" className="w-full" onClick={(e) => fillWithAI(e.currentTarget.form!)}>
                  <Zap className="mr-2 h-4 w-4 text-yellow-500" />
                  Preencher com IA
                </Button>
                <div className="space-y-2">
                  <Label htmlFor="contractItemId">Item do Contrato</Label>
                  <Select name="contractItemId" required>
                      <SelectTrigger>
                          <SelectValue placeholder="Selecione um item para medir..." />
                      </SelectTrigger>
                      <SelectContent>
                          {contract.items.map(item => {
                              const balance = itemBalances.get(item.id) ?? item.quantity;
                              return (
                                <SelectItem key={item.id} value={item.id} disabled={balance <= 0}>
                                    {item.name} (Saldo: {balance})
                                </SelectItem>
                              )
                          })}
                      </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="measuredValue">Valor Medido</Label>
                  <Input id="measuredValue" name="measuredValue" type="number" placeholder="ex: 10" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notas</Label>
                  <Textarea id="notes" name="notes" placeholder="Adicione quaisquer detalhes relevantes..." />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" form="measurement-form">Salvar Medição</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
    </Card>
  );
}
