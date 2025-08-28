'use client';

import { useState } from 'react';
import {
  Calendar,
  FileText,
  DollarSign,
  BarChart,
  FilePlus,
  Zap,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import { Contract, Measurement, Invoice, InvoiceStatus } from '@/lib/types';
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

export default function ContractDetails({ contract }: { contract: Contract }) {
  const { toast } = useToast();
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isDialogOpen, setDialogOpen] = useState(false);

  const handleAddMeasurement = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newMeasurement: Measurement = {
      id: `M-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      indicator: formData.get('indicator') as string,
      value: parseFloat(formData.get('value') as string),
      notes: formData.get('notes') as string,
    };
    setMeasurements([newMeasurement, ...measurements]);
    setDialogOpen(false);
    toast({
      title: 'Medição Adicionada',
      description: `Nova medição para "${newMeasurement.indicator}" foi salva.`,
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
    form.indicator.value = "Engajamento do Usuário";
    form.value.value = "4500";
    form.notes.value = "A varredura de IA detectou um aumento de 15% nos usuários ativos diários após o lançamento do novo recurso. O principal impulsionador do engajamento foi o módulo 'Colaboração de Projeto'.";
     toast({
      title: 'Varredura de IA Concluída',
      description: 'O formulário foi pré-preenchido com dados detectados por IA.',
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{contract.title}</CardTitle>
        <CardDescription>{contract.client.name}</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="details">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details">Detalhes</TabsTrigger>
            <TabsTrigger value="measurements">Medições</TabsTrigger>
            <TabsTrigger value="invoices">Faturas</TabsTrigger>
          </TabsList>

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

          <TabsContent value="measurements" className="pt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Medições</CardTitle>
                  <CardDescription>Acompanhe o desempenho do serviço e os marcos.</CardDescription>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <FilePlus className="mr-2 h-4 w-4" /> Adicionar Medição
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Nova Medição</DialogTitle>
                      <DialogDescription>
                        Registre uma nova medição de serviço para este contrato.
                      </DialogDescription>
                    </DialogHeader>
                    <form id="measurement-form" onSubmit={handleAddMeasurement}>
                      <div className="space-y-4 py-4">
                        <Button type="button" variant="outline" className="w-full" onClick={(e) => fillWithAI(e.currentTarget.form!)}>
                          <Zap className="mr-2 h-4 w-4 text-yellow-500" />
                          Escanear e Preencher com IA
                        </Button>
                        <div className="space-y-2">
                          <Label htmlFor="indicator">Indicador</Label>
                          <Input id="indicator" name="indicator" placeholder="ex: Uptime, KPIs Atingidos" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="value">Valor</Label>
                          <Input id="value" name="value" type="number" placeholder="ex: 99.9" required />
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
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Indicador</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Notas</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {measurements.length > 0 ? (
                      measurements.map((m) => (
                        <TableRow key={m.id}>
                          <TableCell>{new Date(m.date).toLocaleDateString()}</TableCell>
                          <TableCell>{m.indicator}</TableCell>
                          <TableCell>{m.value}</TableCell>
                          <TableCell>{m.notes}</TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center h-24">
                          Nenhuma medição registrada ainda.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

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
    </Card>
  );
}
