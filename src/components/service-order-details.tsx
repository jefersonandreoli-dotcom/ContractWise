
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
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
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { FilePlus, Package, BarChart, Save, DollarSign, ArrowLeft } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { cn } from '@/lib/utils';
import { useData } from '@/hooks/use-data';


// This component now receives the full list of measurements for the contract
// and a callback to update it, centralizing the state.
export default function ServiceOrderDetails({ 
  contract, 
  serviceOrder, 
  allContractMeasurements,
  onMeasurementsChange 
}: { 
  contract: Contract, 
  serviceOrder: ServiceOrder | null,
  allContractMeasurements: Measurement[],
  onMeasurementsChange: (measurements: Measurement[]) => void;
}) {
  const { toast } = useToast();
  const { currentUser } = useData();
  
  // Local state for measurements specific to this OS, filtered from the global list
  const osMeasurements = useMemo(() => {
    if (!serviceOrder) return [];
    return allContractMeasurements.filter(m => m.serviceOrderId === serviceOrder.id);
  }, [allContractMeasurements, serviceOrder]);

  // State to hold the values from the input fields before they are saved.
  // It's initialized with existing measurements for the current OS.
  const [pendingMeasurements, setPendingMeasurements] = useState<Record<string, { value: string, notes: string }>>({});

  useEffect(() => {
    if (serviceOrder) {
      const initialPending = osMeasurements.reduce((acc, m) => {
        acc[m.contractItemId] = { value: String(m.measuredValue), notes: m.notes };
        return acc;
      }, {} as Record<string, { value: string, notes: string }>);
      setPendingMeasurements(initialPending);
    }
  }, [serviceOrder, osMeasurements]);
  
  const canEdit = useMemo(() => {
    if (!currentUser) return false;
    if (serviceOrder?.status !== 'Aberta') return false;
    return ['ADM', 'Chefe de Serviço'].includes(currentUser.role);
  }, [currentUser, serviceOrder]);

  const itemBalances = useMemo(() => {
    const balances = new Map<string, number>();
    contract.items.forEach(item => {
      balances.set(item.id, item.quantity);
    });

    // Calculate balance based on all measurements for the contract
    allContractMeasurements.forEach(m => {
        balances.set(m.contractItemId, (balances.get(m.contractItemId) || 0) - m.measuredValue);
    });

    return balances;
  }, [contract.items, allContractMeasurements]);

  if (!serviceOrder) {
    return <p>Ordem de Serviço não encontrada.</p>;
  }
  
  const handleInputChange = (itemId: string, value: string, notes: string) => {
    setPendingMeasurements(prev => ({
      ...prev,
      [itemId]: { value, notes }
    }));
  };
  
  const formatCurrency = (value: number) => {
     return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }
  
  const getItemUnitPrice = (itemId: string) => {
    const item = contract.items.find(i => i.id === itemId);
    return item ? item.materialCost + item.laborCost : 0;
  }

  const handleSaveMeasurements = () => {
    if (!serviceOrder) return;

    const measurementsToSave: Measurement[] = [];
    let hasError = false;

    // Iterate over all contract items to check for pending measurements
    for (const item of contract.items) {
        const pendingData = pendingMeasurements[item.id];
        if (!pendingData || !pendingData.value) continue; // No input for this item, or empty value

        const measuredValue = parseFloat(pendingData.value);
        if (isNaN(measuredValue) || measuredValue < 0) continue; // Skip if not a number or less than zero

        const existingMeasurement = osMeasurements.find(m => m.contractItemId === item.id);
        
        // Available balance for this item, including what was previously measured IN THIS OS
        const availableBalance = (itemBalances.get(item.id) ?? 0) + (existingMeasurement?.measuredValue ?? 0);

        if (measuredValue > availableBalance) {
            toast({
                variant: 'destructive',
                title: `Valor Inválido para ${item.name}`,
                description: `A medição (${measuredValue}) não pode ser maior que o saldo disponível (${availableBalance}).`,
            });
            hasError = true;
            break; // Stop processing further items if there's an error
        }
        
        if (measuredValue === 0 && !existingMeasurement) {
            continue; // Don't save zero values for new measurements
        }
        
        // The ID will be determined by the parent component (create new or use existing)
        const measurementData: Measurement = {
            id: existingMeasurement?.id || `M-${Date.now()}-${item.id}`,
            serviceOrderId: serviceOrder.id,
            contractItemId: item.id,
            date: new Date().toISOString().split('T')[0],
            measuredValue: measuredValue,
            notes: pendingData.notes || '',
        };
        
        measurementsToSave.push(measurementData);
    }

    if (hasError) return;

    if (measurementsToSave.length > 0) {
        onMeasurementsChange(measurementsToSave);
        toast({
            title: 'Medições Salvas',
            description: `${measurementsToSave.length} medição(ões) foram salvas/atualizadas para esta OS.`,
        });
    } else {
       toast({
        title: 'Nenhuma Alteração',
        description: `Nenhum valor foi alterado ou todos os valores inseridos são zero.`,
      });
    }
  };

  const getItemName = (contractItemId: string) => {
    return contract.items.find(i => i.id === contractItemId)?.name || 'N/A';
  }
  
  const totalOsValue = useMemo(() => {
    return osMeasurements.reduce((total, measurement) => {
      const unitPrice = getItemUnitPrice(measurement.contractItemId);
      return total + (measurement.measuredValue * unitPrice);
    }, 0);
  }, [osMeasurements, contract.items]);
  
  
  return (
      <div className="space-y-6">
        <div className="flex justify-between items-start">
            <div>
                <h3 className="text-lg font-medium">{serviceOrder.title}</h3>
                <p className="text-sm text-muted-foreground max-w-xl">{serviceOrder.description}</p>
                <div className="flex items-center gap-4 mt-2">
                    <Badge variant="outline" className="text-xs">
                        Criada em: {new Date(serviceOrder.createdAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                        Status: {serviceOrder.status}
                    </Badge>
                </div>
            </div>
            <Card className="flex-shrink-0">
                <CardHeader className="p-3">
                    <CardDescription className="flex items-center gap-2 text-xs"><DollarSign className="h-3 w-3"/> Valor Total da OS</CardDescription>
                    <CardTitle className="text-xl">{formatCurrency(totalOsValue)}</CardTitle>
                </CardHeader>
            </Card>
        </div>

        <Tabs defaultValue={canEdit ? 'add-measurement' : 'history'}>
            <TabsList className={cn("grid w-full", !canEdit ? "grid-cols-1" : "grid-cols-2")}>
                {canEdit && (
                  <TabsTrigger value="add-measurement">
                      <FilePlus className="mr-2 h-4 w-4" /> Registrar/Editar Medições
                  </TabsTrigger>
                )}
                <TabsTrigger value="history">
                    <BarChart className="mr-2 h-4 w-4" /> Histórico de Medições da OS
                </TabsTrigger>
            </TabsList>
            
            {canEdit && (
              <TabsContent value="add-measurement" className="pt-6">
                  <Card>
                      <CardHeader>
                          <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5"/> Itens do Contrato para Medição</CardTitle>
                          <CardDescription>Insira ou edite as quantidades executadas para cada item nesta Ordem de Serviço. O saldo será deduzido após salvar.</CardDescription>
                      </CardHeader>
                      <CardContent>
                          <Table>
                              <TableHeader>
                                  <TableRow>
                                  <TableHead>Item</TableHead>
                                  <TableHead className="w-[100px] text-right">Saldo Disp.</TableHead>
                                  <TableHead className="w-[150px] text-right">Qtde. Executada</TableHead>
                                  <TableHead className="w-[250px]">Notas da Medição</TableHead>
                                  <TableHead className="w-[120px] text-right">Subtotal</TableHead>
                                  </TableRow>
                              </TableHeader>
                              <TableBody>
                                  {contract.items.map(item => {
                                  const existingMeasurement = osMeasurements.find(m => m.contractItemId === item.id);
                                  const balance = (itemBalances.get(item.id) ?? 0) + (existingMeasurement?.measuredValue ?? 0);
                                  const pendingValue = parseFloat(pendingMeasurements[item.id]?.value) || 0;
                                  const subtotal = pendingValue * getItemUnitPrice(item.id);

                                  return (
                                      <TableRow key={item.id} className={balance <= 0 && !existingMeasurement ? 'bg-gray-50 opacity-50' : ''}>
                                          <TableCell className="font-medium">{item.name}</TableCell>
                                          <TableCell className="text-right font-bold">{balance}</TableCell>
                                          <TableCell className="text-right">
                                              <Input
                                                  type="number"
                                                  className="text-right"
                                                  placeholder="0"
                                                  min="0"
                                                  max={balance}
                                                  value={pendingMeasurements[item.id]?.value ?? ''}
                                                  onChange={(e) => handleInputChange(item.id, e.target.value, pendingMeasurements[item.id]?.notes || '')}
                                                  disabled={balance <= 0 && !existingMeasurement}
                                              />
                                          </TableCell>
                                          <TableCell>
                                              <Input
                                                  type="text"
                                                  placeholder="Detalhes..."
                                                  value={pendingMeasurements[item.id]?.notes ?? ''}
                                                  onChange={(e) => handleInputChange(item.id, pendingMeasurements[item.id]?.value || '', e.target.value)}
                                                  disabled={balance <= 0 && !existingMeasurement}
                                              />
                                          </TableCell>
                                          <TableCell className="text-right font-mono">{formatCurrency(subtotal)}</TableCell>
                                      </TableRow>
                                  );
                                  })}
                              </TableBody>
                          </Table>
                      </CardContent>
                      <div className="flex justify-end items-center p-6 pt-0 gap-4">
                          <Button asChild variant="outline">
                            <Link href={`/contracts/${contract.id}`}>
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Voltar para o Contrato
                            </Link>
                          </Button>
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
                                <TableHead>Notas</TableHead>
                                <TableHead className="text-right">Qtde. Medida</TableHead>
                                <TableHead className="text-right">Valor Medido</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {osMeasurements.length > 0 ? (
                                    osMeasurements.map(m => {
                                      const unitPrice = getItemUnitPrice(m.contractItemId);
                                      const measuredValue = m.measuredValue * unitPrice;
                                      return (
                                        <TableRow key={m.id}>
                                            <TableCell>{new Date(m.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                                            <TableCell className="font-medium">{getItemName(m.contractItemId)}</TableCell>
                                            <TableCell className="text-muted-foreground">{m.notes}</TableCell>
                                            <TableCell className="text-right">{m.measuredValue}</TableCell>
                                            <TableCell className="text-right font-semibold">{formatCurrency(measuredValue)}</TableCell>
                                        </TableRow>
                                    )
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center">Nenhuma medição registrada para esta OS ainda.</TableCell>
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

    
