'use client';

import { useParams } from 'next/navigation';
import { useData } from '@/hooks/use-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Book, DollarSign, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMemo } from 'react';
import { Contract, MeasurementBulletin } from '@/lib/types';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface BulletinWithDetails extends MeasurementBulletin {
    value: number;
}

interface ContractWithBulletins {
    contract: Contract;
    bulletins: BulletinWithDetails[];
    totalValue: number;
}

export default function PerformanceDetailsPage() {
    const params = useParams() as { year: string; month: string };
    const { contracts, measurements, bulletins, loading, currentUser } = useData();

    const year = parseInt(params.year, 10);
    const month = parseInt(params.month, 10);
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    }

    const visibleContracts = useMemo(() => {
        if (!currentUser) return [];
        switch (currentUser.role) {
            case 'ADM': return contracts;
            case 'Chefe de Serviço': return contracts.filter(c => c.section === currentUser.section);
            case 'Gestor': return contracts.filter(c => c.managerIds.includes(currentUser.id));
            default: return [];
        }
    }, [contracts, currentUser]);

    const detailedData = useMemo(() => {
        const contractsWithData: ContractWithBulletins[] = [];

        visibleContracts.forEach(contract => {
            const contractBulletinsInMonth = bulletins
                .filter(b => {
                    const bulletinDate = new Date(b.createdAt);
                    return b.contractId === contract.id &&
                           bulletinDate.getUTCFullYear() === year &&
                           (bulletinDate.getUTCMonth() + 1) === month;
                })
                .map(bulletin => {
                    const bulletinMeasurements = measurements.filter(m => bulletin.serviceOrderIds.includes(m.serviceOrderId));
                    const value = bulletinMeasurements.reduce((sum, m) => {
                        const item = contract.items.find(i => i.id === m.contractItemId);
                        const price = item ? item.materialCost + item.laborCost : 0;
                        return sum + (m.measuredValue * price);
                    }, 0);
                    return { ...bulletin, value };
                });

            if (contractBulletinsInMonth.length > 0) {
                const totalValue = contractBulletinsInMonth.reduce((sum, b) => sum + b.value, 0);
                contractsWithData.push({
                    contract,
                    bulletins: contractBulletinsInMonth,
                    totalValue,
                });
            }
        });

        return contractsWithData;
    }, [visibleContracts, bulletins, measurements, year, month]);

    const pageTotal = useMemo(() => detailedData.reduce((sum, c) => sum + c.totalValue, 0), [detailedData]);

    if (loading) {
        return (
            <div className="container mx-auto py-10 space-y-4">
                <Skeleton className="h-8 w-1/4" />
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-40 w-full" />
            </div>
        );
    }
    
    if (!year || !month) {
        return <div className="container mx-auto py-10">Parâmetros inválidos.</div>
    }

    return (
        <div className="container mx-auto py-10 space-y-4">
            <Button asChild variant="outline">
                <Link href="/performance">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Voltar para Desempenho
                </Link>
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Detalhes do Desempenho - {monthNames[month - 1]} de {year}</CardTitle>
                    <CardDescription>
                        Abaixo estão os contratos com boletins de medição faturados no período selecionado. 
                        O valor total realizado neste mês foi de <span className="font-bold text-primary">{formatCurrency(pageTotal)}</span>.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {detailedData.length > 0 ? (
                        <Accordion type="multiple" defaultValue={detailedData.map(d => d.contract.id)}>
                            {detailedData.map(({ contract, bulletins, totalValue }) => (
                                <AccordionItem value={contract.id} key={contract.id}>
                                    <AccordionTrigger className="hover:no-underline">
                                        <div className="flex justify-between w-full pr-4 items-center">
                                            <div className="text-left">
                                                <p className="font-semibold text-base">{contract.title}</p>
                                                <p className="text-sm text-muted-foreground font-normal">{contract.client.name}</p>
                                            </div>
                                            <div className='flex items-center gap-4'>
                                                <span className="text-sm text-muted-foreground">{bulletins.length} boletim(ns)</span>
                                                <span className="font-bold text-lg text-primary">{formatCurrency(totalValue)}</span>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="bg-muted/50">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Boletim de Medição</TableHead>
                                                    <TableHead>Data de Criação</TableHead>
                                                    <TableHead className="text-right">Valor do Boletim</TableHead>
                                                    <TableHead className="w-[100px]"></TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {bulletins.map(bulletin => (
                                                    <TableRow key={bulletin.id}>
                                                        <TableCell className="font-medium">{bulletin.name}</TableCell>
                                                        <TableCell>{new Date(bulletin.createdAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</TableCell>
                                                        <TableCell className="text-right">{formatCurrency(bulletin.value)}</TableCell>
                                                        <TableCell>
                                                            <Button asChild variant="outline" size="sm">
                                                                <Link href={`/contracts/${contract.id}`}>
                                                                    Ver Contrato
                                                                    <ArrowRight className="ml-2 h-4 w-4" />
                                                                </Link>
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <div className="text-center text-muted-foreground h-40 flex items-center justify-center">
                            Nenhum boletim de medição encontrado para este período.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
