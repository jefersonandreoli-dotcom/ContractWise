'use client';

import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { useData } from '@/hooks/use-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { BarChart, FileDown, TrendingUp, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContractScheduleChart } from '@/components/contract-schedule-chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Link from 'next/link';

const PerformancePageLoader = () => (
    <div className="container mx-auto py-10 space-y-8">
        <Skeleton className="h-10 w-1/3" />
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/4" />
                <Skeleton className="h-4 w-2/4" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-[350px] w-full" />
            </CardContent>
        </Card>
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/4" />
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </div>
            </CardContent>
        </Card>
    </div>
);

export default function PerformancePage() {
    const { contracts, measurements, bulletins, loading, currentUser } = useData();
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

    const availableYears = useMemo(() => {
        if (!contracts.length) return [new Date().getFullYear()];
        const years = new Set<number>();
        contracts.forEach(c => {
            if (c.startDate) years.add(new Date(c.startDate + 'T00:00:00Z').getUTCFullYear());
            if (c.endDate) years.add(new Date(c.endDate + 'T00:00:00Z').getUTCFullYear());
        });
        return Array.from(years).sort((a,b) => b - a);
    }, [contracts]);

    const visibleContracts = useMemo(() => {
        if (!currentUser) return [];
        switch (currentUser.role) {
            case 'ADM':
                return contracts;
            case 'Chefe de Serviço':
                return contracts.filter(c => c.section === currentUser.section);
            case 'Gestor':
                return contracts.filter(c => c.managerIds.includes(currentUser.id));
            default:
                return [];
        }
    }, [contracts, currentUser]);
    
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    }

    const performanceData = useMemo(() => {
        const monthsOfYear = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
        
        return monthsOfYear.map(month => {
            let predicted = 0;
            let performed = 0;
            const measuredContracts = new Map<string, { title: string, value: number }>();

            visibleContracts.forEach(contract => {
                if (!contract.startDate || !contract.endDate) return;

                const start = new Date(contract.startDate + 'T00:00:00Z');
                const end = new Date(contract.endDate + 'T00:00:00Z');
                const checkDate = new Date(Date.UTC(selectedYear, month - 1, 15));

                if (checkDate < start || checkDate > end) {
                    return; 
                }

                // Sum Predicted Value
                const scheduleItem = contract.schedule?.find(s => s.year === selectedYear && s.month === month);
                predicted += scheduleItem?.predictedValue || 0;

                // Sum Performed Value
                const contractBulletins = bulletins.filter(b => b.contractId === contract.id);
                const contractMeasurements = measurements.filter(m => contractBulletins.some(b => b.serviceOrderIds.includes(m.serviceOrderId)));

                let monthlyPerformedForContract = 0;
                contractBulletins.forEach(bulletin => {
                    const bulletinDate = new Date(bulletin.createdAt);
                    if (bulletinDate.getUTCFullYear() === selectedYear && (bulletinDate.getUTCMonth() + 1) === month) {
                        const bulletinMeasurements = contractMeasurements.filter(m => bulletin.serviceOrderIds.includes(m.serviceOrderId));
                        const bulletinValue = bulletinMeasurements.reduce((mSum, m) => {
                            const item = contract.items.find(i => i.id === m.contractItemId);
                            const price = item ? item.materialCost + item.laborCost : 0;
                            return mSum + (m.measuredValue * price);
                        }, 0);
                        monthlyPerformedForContract += bulletinValue;
                    }
                });

                if (monthlyPerformedForContract > 0) {
                    const existingContract = measuredContracts.get(contract.id);
                    if (existingContract) {
                        existingContract.value += monthlyPerformedForContract;
                    } else {
                        measuredContracts.set(contract.id, { title: contract.title, value: monthlyPerformedForContract });
                    }
                }
                performed += monthlyPerformedForContract;
            });
            
            return {
                year: selectedYear,
                month,
                predicted,
                performed,
                measuredContracts
            };
        });
    }, [visibleContracts, bulletins, measurements, selectedYear]);

     const handleExport = () => {
        const dataForSheet = performanceData.map(item => {
            const deviation = item.performed - item.predicted;
            const contractsMeasuredString = Array.from(item.measuredContracts.values())
                .map(c => `${c.title} (${formatCurrency(c.value)})`)
                .join(', ');
                
            return {
                'Mês/Ano': `${monthNames[item.month - 1]}/${item.year}`,
                'Previsão (R$)': item.predicted,
                'Realizado (R$)': item.performed,
                'Desvio (R$)': deviation,
                'Contratos Medidos': contractsMeasuredString,
            };
        });

        const totalPredicted = dataForSheet.reduce((sum, item) => sum + item['Previsão (R$)'], 0);
        const totalPerformed = dataForSheet.reduce((sum, item) => sum + item['Realizado (R$)'], 0);

        const wsData = [
            [`Relatório de Desempenho Físico-Financeiro Consolidado - ${selectedYear}`],
            [],
            ["Mês/Ano", "Previsão (R$)", "Realizado (R$)", "Desvio (R$)", "Contratos Medidos"],
            ...dataForSheet.map(Object.values),
            [],
            ["TOTAIS", totalPredicted, totalPerformed, totalPerformed - totalPredicted, ""]
        ];

        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Styling
        ws['!cols'] = [{ wch: 15 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 100 }];
        ws['A1'].s = { font: { bold: true, sz: 16 } };
        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }];

        ['A3', 'B3', 'C3', 'D3', 'E3'].forEach(cell => {
             if(ws[cell]) ws[cell].s = { font: { bold: true } };
        });
        const totalRow = dataForSheet.length + 5;
        [`A${totalRow}`, `B${totalRow}`, `C${totalRow}`, `D${totalRow}`].forEach(cell => {
             if(ws[cell]) ws[cell].s = { font: { bold: true } };
        });

        for (let i = 0; i < dataForSheet.length; i++) {
            const row = 4 + i;
            ['B', 'C', 'D'].forEach(col => {
                const cellRef = `${col}${row}`;
                if(ws[cellRef]) { ws[cellRef].t = 'n'; ws[cellRef].z = '"R$"#,##0.00'; }
            });
        }
         const totalsRowRef = dataForSheet.length + 5;
         ['B', 'C', 'D'].forEach(col => {
                const cellRef = `${col}${totalsRowRef}`;
                if(ws[cellRef]) { ws[cellRef].t = 'n'; ws[cellRef].z = '"R$"#,##0.00'; }
         });
        
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Desempenho Consolidado");
        XLSX.writeFile(wb, `Relatorio_Desempenho_${selectedYear}.xlsx`);
    };


    if (loading) {
        return <PerformancePageLoader />;
    }

    // This is a bit of a trick to reuse the ContractScheduleChart which expects a single contract
    const pseudoContract = {
      id: 'consolidated',
      title: 'Consolidado',
      client: { name: 'Todos os Contratos' },
      startDate: `${selectedYear}-01-01`,
      endDate: `${selectedYear}-12-31`,
      value: 0,
      status: 'Ativo',
      items: [],
      pac: '',
      sei: '',
      terms: '',
      section: '',
      managerIds: [],
      schedule: performanceData.map(d => ({ year: d.year, month: d.month, predictedValue: d.predicted })),
    };
    
    // This is also a trick. The chart reads from bulletins, so we create a pseudo-bulletin for each performed value
    const pseudoBulletins = performanceData.map((d, i) => ({
      id: `pseudo-bulletin-${i}`,
      name: `Performed-${d.year}-${d.month}`,
      contractId: 'consolidated', // Matches the pseudo contract
      createdAt: `${d.year}-${String(d.month).padStart(2,'0')}-15T12:00:00Z`,
      serviceOrderIds: [`pseudo-os-${i}`],
    }));

    const pseudoMeasurements = performanceData.map((d, i) => ({
      id: `pseudo-m-${i}`,
      serviceOrderId: `pseudo-os-${i}`,
      contractItemId: `pseudo-item-${i}`,
      date: `${d.year}-${String(d.month).padStart(2,'0')}-15`,
      measuredValue: d.performed,
      notes: '',
    }));
    
    // We also need to add a pseudo item for the measurement to calculate value from
    pseudoContract.items = performanceData.map((d, i) => ({
        id: `pseudo-item-${i}`,
        name: 'Pseudo Item',
        unit: 'un',
        quantity: d.performed,
        materialCost: 1, // So that measuredValue * price = performed
        laborCost: 0,
    }));


    return (
        <div className="container mx-auto py-10">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Desempenho Físico-Financeiro</h1>
                    <p className="text-muted-foreground">Análise consolidada do previsto versus realizado em todos os seus contratos.</p>
                </div>
                 <div className="flex items-center gap-4">
                     <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(Number(value))}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Selecione o Ano" />
                        </SelectTrigger>
                        <SelectContent>
                            {availableYears.map(year => (
                                <SelectItem key={year} value={String(year)}>
                                    Ano de {year}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button onClick={handleExport}>
                        <FileDown className="mr-2 h-4 w-4" />
                        Gerar Relatório em Excel
                    </Button>
                 </div>
            </div>
            
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5" /> Gráfico Consolidado - {selectedYear}</CardTitle>
                        <CardDescription>Comparativo visual entre os valores previstos e realizados totais, mês a mês.</CardDescription>
                    </CardHeader>
                    <CardContent className="pl-2 pr-6">
                        <ContractScheduleChart
                           contract={pseudoContract}
                           bulletins={pseudoBulletins}
                           measurements={pseudoMeasurements}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" /> Tabela de Desempenho - {selectedYear}</CardTitle>
                         <CardDescription>Dados detalhados do desempenho financeiro mensal consolidado. Clique no mês para ver os detalhes.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[150px]">Mês/Ano</TableHead>
                                    <TableHead className="text-right">Previsão (R$)</TableHead>
                                    <TableHead className="text-right">Realizado (R$)</TableHead>
                                    <TableHead className="text-right">Desvio (R$)</TableHead>
                                    <TableHead>Contratos Medidos (Valor)</TableHead>
                                    <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {performanceData.map(data => {
                                    const deviation = data.performed - data.predicted;
                                    const hasData = data.performed > 0 || data.predicted > 0;
                                    return (
                                        <TableRow key={`${data.year}-${data.month}`} className={!hasData ? 'text-muted-foreground' : ''}>
                                            <TableCell className="font-medium">
                                                <Link href={`/performance/${data.year}/${data.month}`} className="hover:underline hover:text-primary">
                                                  {monthNames[data.month - 1]} de {data.year}
                                                </Link>
                                            </TableCell>
                                            <TableCell className="text-right">{formatCurrency(data.predicted)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(data.performed)}</TableCell>
                                            <TableCell className={`text-right font-semibold ${deviation < 0 ? 'text-red-500' : deviation > 0 ? 'text-green-600' : ''}`}>
                                                {formatCurrency(deviation)}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {Array.from(data.measuredContracts.values()).map(c => `${c.title} (${formatCurrency(c.value)})`).join(', ')}
                                            </TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="icon" asChild>
                                                    <Link href={`/performance/${data.year}/${data.month}`}>
                                                        <ArrowRight className="h-4 w-4"/>
                                                    </Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                                 <TableRow className="font-bold bg-muted/50">
                                    <TableCell>Total</TableCell>
                                    <TableCell className="text-right">{formatCurrency(performanceData.reduce((acc, d) => acc + d.predicted, 0))}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(performanceData.reduce((acc, d) => acc + d.performed, 0))}</TableCell>
                                    <TableCell className="text-right">
                                        {formatCurrency(performanceData.reduce((acc, d) => acc + (d.performed - d.predicted), 0))}
                                    </TableCell>
                                     <TableCell colSpan={2}></TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
