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
  Paid: <CheckCircle className="h-4 w-4 text-green-500" />,
  Pending: <Clock className="h-4 w-4 text-yellow-500" />,
  Overdue: <AlertCircle className="h-4 w-4 text-red-500" />,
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
      title: 'Measurement Added',
      description: `New measurement for "${newMeasurement.indicator}" has been saved.`,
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
      title: 'Invoice Generated',
      description: `Invoice ${newInvoice.id} for $${newInvoice.amount.toFixed(2)} created.`,
    });
  };
  
  const handleInvoiceStatusChange = (invoiceId: string, newStatus: InvoiceStatus) => {
    setInvoices(invoices.map(inv => inv.id === invoiceId ? { ...inv, status: newStatus } : inv));
  };

  const fillWithAI = (form: HTMLFormElement) => {
    form.indicator.value = "User Engagement";
    form.value.value = "4500";
    form.notes.value = "AI scan detected a 15% increase in daily active users after the new feature launch. The primary engagement driver was the 'Project Collaboration' module.";
     toast({
      title: 'AI Scan Complete',
      description: 'The form has been pre-filled with AI-detected data.',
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
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="measurements">Measurements</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="pt-6">
            <div className="grid gap-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Start Date</p>
                            <p className="font-medium">{new Date(contract.startDate).toLocaleDateString()}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">End Date</p>
                            <p className="font-medium">{new Date(contract.endDate).toLocaleDateString()}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-muted-foreground" />
                        <div>
                            <p className="text-muted-foreground">Contract Value</p>
                            <p className="font-medium">${contract.value.toLocaleString()}</p>
                        </div>
                    </div>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg"><FileText className="h-5 w-5" /> Terms & Conditions</CardTitle>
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
                  <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Measurements</CardTitle>
                  <CardDescription>Track service performance and milestones.</CardDescription>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <FilePlus className="mr-2 h-4 w-4" /> Add Measurement
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>New Measurement</DialogTitle>
                      <DialogDescription>
                        Record a new service measurement for this contract.
                      </DialogDescription>
                    </DialogHeader>
                    <form id="measurement-form" onSubmit={handleAddMeasurement}>
                      <div className="space-y-4 py-4">
                        <Button type="button" variant="outline" className="w-full" onClick={(e) => fillWithAI(e.currentTarget.form!)}>
                          <Zap className="mr-2 h-4 w-4 text-yellow-500" />
                          Scan & Fill with AI
                        </Button>
                        <div className="space-y-2">
                          <Label htmlFor="indicator">Indicator</Label>
                          <Input id="indicator" name="indicator" placeholder="e.g., Uptime, KPIs Met" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="value">Value</Label>
                          <Input id="value" name="value" type="number" placeholder="e.g., 99.9" required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="notes">Notes</Label>
                          <Textarea id="notes" name="notes" placeholder="Add any relevant details..." />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button type="submit" form="measurement-form">Save Measurement</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Indicator</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Notes</TableHead>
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
                          No measurements recorded yet.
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
                  <CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" /> Invoices</CardTitle>
                  <CardDescription>Manage billing and payments.</CardDescription>
                </div>
                <Button onClick={handleGenerateInvoice}>
                  <FilePlus className="mr-2 h-4 w-4" /> Generate Invoice
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice ID</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.length > 0 ? (
                      invoices.map((inv) => (
                        <TableRow key={inv.id}>
                          <TableCell className="font-mono">{inv.id}</TableCell>
                          <TableCell>{new Date(inv.date).toLocaleDateString()}</TableCell>
                          <TableCell>${inv.amount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Select defaultValue={inv.status} onValueChange={(value: InvoiceStatus) => handleInvoiceStatusChange(inv.id, value)}>
                              <SelectTrigger className="w-[120px]">
                                <SelectValue>
                                  <div className="flex items-center gap-2">
                                    {statusIcons[inv.status]}
                                    <span className="capitalize">{inv.status}</span>
                                  </div>
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Paid">
                                  <div className="flex items-center gap-2">
                                    {statusIcons.Paid} Paid
                                  </div>
                                </SelectItem>
                                <SelectItem value="Pending">
                                  <div className="flex items-center gap-2">
                                    {statusIcons.Pending} Pending
                                  </div>
                                </SelectItem>
                                <SelectItem value="Overdue">
                                  <div className="flex items-center gap-2">
                                    {statusIcons.Overdue} Overdue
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
                          No invoices generated yet.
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
