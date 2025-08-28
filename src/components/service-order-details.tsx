'use client';

import { useState, useMemo, useEffect } from 'react';
import { Contract, Measurement, ServiceOrder } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { FilePlus, Package, BarChart, Save } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { cn } from '@/lib/utils';


// This component now receives the full list of measurements for the contract
// and a callback to update it, centralizing the state.
export default function ServiceOrderDetails({ 
  contract, 
  serviceOrder, 
  allMeasurements,
  onMeasurementsChange 
}: { 
  contract: Contract, 
  serviceOrder: ServiceOrder | null,
  allMeasurements: Measurement[],
  onMeasurementsChange: (measurements: Measurement[]) => void;
}) {
  const { toast } = useToast();
  
  // Local state for measurements specific to this OS, filtered from the global list
  const [osMeasurements, setOsMeasurements] = useState<Measurement[]>([]);

  // State to hold the values from the input fields before they are saved
  const [pendingMeasurements, setPendingMeasurements] = useState<Record<string, { value: string, notes: string }>>({});

  useEffect(() => {
    if (serviceOrder) {
      setOsMeasurements(allMeasurements.filter(m => m.serviceOrderId === serviceOrder.id));
    }
  }, [allMeasurements, serviceOrder]);

  const itemBalances = useMemo(() => {
    const balances = new Map<string, number>();
    contract.items.forEach(item => {
      balances.set(item.id, item.quantity);
    });
    // Now it correctly subtracts all measurements from the contract
    allMeasurements.forEach(m => {
      balances.set(m.contractItemId, (balances.get(m.contractItemId) || 0) - m.measuredValue);
    });
    return balances;
  }, [contract.items, allMeasurements]);

  if (!serviceOrder) {
    return <p>Ordem de Serviço não encontrada.</p>;
  }
  
  const handleInputChange = (itemId: string, value: string, notes: string) => {
    setPendingMeasurements(prev => ({
      ...prev,
      [itemId]: { value, notes }
    }));
  };

  const handleSaveMeasurements = () => {
    if (!serviceOrder) return;
    
    const newMeasurements: Measurement[] = [];
    let hasError = false;

    Object.entries(pendingMeasurements).forEach(([itemId, data]) => {
      const measuredValue = parseFloat(data.value);
      if (isNaN(measuredValue) || measuredValue <= 0) {
        return; // Skip if no valid value is entered
      }

      // Calculate the balance *before* this new measurement
      const currentBalance = itemBalances.get(itemId) || 0;
      if (measuredValue > currentBalance) {
        toast({
          variant: 'destructive',
          title: `Valor Inválido para ${contract.items.find(i=>i.id===itemId)?.name}`,
          description: `A medição (${measuredValue}) não pode ser maior que o saldo restante (${currentBalance}).`,
        });
        hasError = true;
        return;
      }

      newMeasurements.push({
        id: `M-${Date.now()}-${itemId}`,
        serviceOrderId: serviceOrder.id,
        contractItemId: itemId,
        date: new Date().toISOString().split('T')[0],
        measuredValue,
        notes: data.notes,
      });
    });

    if (hasError) return;

    if (newMeasurements.length > 0) {
      const updatedMeasurements = [...allMeasurements, ...newMeasurements];
      onMeasurementsChange(updatedMeasurements); // Call the callback to update the parent state
      setPendingMeasurements({}); // Clear inputs
      toast({
        title: 'Medições Salvas',
        description: `${newMeasurements.length} nova(s) medição(ões) foram registradas para esta OS.`,
      });
    } else {
       toast({
        variant: 'destructive',
        title: 'Nenhuma Medição para Salvar',
        description: `Por favor, insira um valor medido maior que zero em pelo menos um item.`,
      });
    }
  };

  const getItemName = (contractItemId: string) => {
    return contract.items.find(i => i.id === contractItemId)?.name || 'N/A';
  }
  
  const isConcluded = serviceOrder.status === 'Concluída';
  
  return (
      <div className="space-y-6">
        <div>
            <h3 className="text-lg font-medium">{serviceOrder.title}</h3>
            <p className="text-sm text-muted-foreground">{serviceOrder.description}</p>
            <div className="flex items-center gap-4 mt-2">
                <Badge variant="outline" className="text-xs">
                    Criada em: {new Date(serviceOrder.createdAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                </Badge>
                <Badge variant="outline" className="text-xs">
                    Status: {serviceOrder.status}
                </Badge>
                {serviceOrder.measurementNumber && (
                  <Badge variant="secondary" className="text-xs">
                    Nº Medição: {String(serviceOrder.measurementNumber).padStart(3, '0')}
                  </Badge>
                )}
            </div>
        </div>

        <Tabs defaultValue={isConcluded ? 'history' : 'add-measurement'}>
            <TabsList className={cn("grid w-full", isConcluded ? "grid-cols-1" : "grid-cols-2")}>
                {!isConcluded && (
                  <TabsTrigger value="add-measurement">
                      <FilePlus className="mr-2 h-4 w-4" /> Registrar Medições
                  </TabsTrigger>
                )}
                <TabsTrigger value="history">
                    <BarChart className="mr-2 h-4 w-4" /> Histórico de Medições da OS
                </TabsTrigger>
            </TabsList>
            
            {!isConcluded && (
              <TabsContent value="add-measurement" className="pt-6">
                  <Card>
                      <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5"/> Itens do Contrato para Medição</CardTitle>
                          <CardDescription>Insira as quantidades executadas para cada item nesta Ordem de Serviço. O saldo será deduzido após salvar.</CardDescription>
                      </CardHeader>
                      <CardContent>
                          <Table>
                              <TableHeader>
                                  <TableRow>
                                  <TableHead>Item</TableHead>
                                  <TableHead className="w-[100px] text-right">Saldo Atual</TableHead>
                                  <TableHead className="w-[150px] text-right">Quantidade Executada</TableHead>
                                  <TableHead className="w-[300px]">Notas da Medição</TableHead>
                                  </TableRow>
                              </TableHeader>
                              <TableBody>
                                  {contract.items.map(item => {
                                  const balance = itemBalances.get(item.id) ?? item.quantity;
                                  
                                  return (
                                      <TableRow key={item.id} className={balance <= 0 ? 'bg-gray-50' : ''}>
                                          <TableCell className="font-medium">{item.name}</TableCell>
                                          <TableCell className="text-right font-bold">{balance}</TableCell>
                                          <TableCell className="text-right">
                                              <Input
                                                  type="number"
                                                  className="text-right"
                                                  placeholder="0"
                                                  min="0"
                                                  max={balance}
                                                  value={pendingMeasurements[item.id]?.value || ''}
                                                  onChange={(e) => handleInputChange(item.id, e.target.value, pendingMeasurements[item.id]?.notes || '')}
                                                  disabled={balance <= 0}
                                              />
                                          </TableCell>
                                          <TableCell>
                                              <Input
                                                  type="text"
                                                  placeholder="Detalhes..."
                                                  value={pendingMeasurements[item.id]?.notes || ''}
                                                  onChange={(e) => handleInputChange(item.id, pendingMeasurements[item.id]?.value || '', e.target.value)}
                                                  disabled={balance <= 0}
                                              />
                                          </TableCell>
                                      </TableRow>
                                  );
                                  })}
                              </TableBody>
                          </Table>
                      </CardContent>
                      <div className="flex justify-end p-6 pt-0">
                          <Button onClick={handleSaveMeasurements}>
                              <Save className="mr-2 h-4 w-4" /> Salvar Medições para esta OS
                          </Button>
                      </div>
                  </Card>
              </TabsContent>
            )}

            <TabsContent value="history" className="pt-6">
                <Card>
                    <CardHeader>
                       <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Medições Registradas na OS</CardTitle>
                       <CardDescription>Histórico de todas as medições que já foram salvas para esta Ordem de Serviço.</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                <TableHead>Data</TableHead>
                                <TableHead>Item Medido</TableHead>
                                <TableHead className="text-right">Valor Medido</TableHead>
                                <TableHead>Notas</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {osMeasurements.length > 0 ? (
                                    osMeasurements.map(m => (
                                        <TableRow key={m.id}>
                                            <TableCell>{new Date(m.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                                            <TableCell>{getItemName(m.contractItemId)}</TableCell>
                                            <TableCell className="text-right">{m.measuredValue}</TableCell>
                                            <TableCell>{m.notes}</TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">Nenhuma medição registrada para esta OS ainda.</TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </TabsContent>
        </Tabs>
      </div>
  );
}
