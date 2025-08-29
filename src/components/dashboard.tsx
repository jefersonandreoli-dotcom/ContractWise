'use client';

import { useEffect, useState, useMemo } from 'react';
import { Activity, DollarSign, FileText, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OverviewChart } from '@/components/overview-chart';
import { ContractsTable } from '@/components/contracts-table';
import { useData } from '@/hooks/use-data';
import { Skeleton } from './ui/skeleton';
import { Contract } from '@/lib/types';

interface DashboardStats {
  totalValue: number;
  activeContracts: number;
  expiringSoonCount: number;
  recentMeasurementsValue: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const { contracts, measurements, serviceOrders, loading, currentUser } = useData();
  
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
  
  const activeVisibleContracts = useMemo(() => {
    return visibleContracts.filter(c => c.status === 'Ativo');
  }, [visibleContracts]);


  useEffect(() => {
    if (!loading) {
      const activeContracts = visibleContracts.filter((c) => c.status === 'Ativo');
      const totalValue = activeContracts.reduce((sum, c) => sum + c.value, 0);

      const expiringSoonCount = activeContracts.filter((c) => {
        const endDate = new Date(c.endDate);
        const today = new Date();
        const diffTime = endDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays > 0 && diffDays <= 30;
      }).length;
      
      const thisMonth = new Date().getMonth();
      const thisYear = new Date().getFullYear();

      const recentMeasurementsValue = measurements.reduce((sum, m) => {
         const mDate = new Date(m.date);
         if (mDate.getMonth() === thisMonth && mDate.getFullYear() === thisYear) {
            return sum + m.measuredValue;
         }
         return sum;
      }, 0);


      setStats({
        totalValue,
        activeContracts: activeContracts.length,
        expiringSoonCount,
        recentMeasurementsValue,
      });
    }
  }, [visibleContracts, measurements, serviceOrders, loading]);

  if (loading || !stats) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
           <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
           <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
           <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
           <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4"><CardHeader><CardTitle>Visão Geral</CardTitle></CardHeader><CardContent className="pl-2"><Skeleton className="h-[250px] w-full" /></CardContent></Card>
          <Card className="col-span-4 md:col-span-3"><CardHeader><CardTitle>Contratos Ativos</CardTitle></CardHeader><CardContent><div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div></CardContent></Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Valor Total dos Contratos
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <p className="text-xs text-muted-foreground">
              Soma dos contratos ativos visíveis
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Contratos Ativos
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{stats.activeContracts}</div>
            <p className="text-xs text-muted-foreground">
              Número de contratos visíveis
            </p>
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expirando em Breve</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{stats.expiringSoonCount}</div>
            <p className="text-xs text-muted-foreground">
              Contratos terminando nos próximos 30 dias
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Atividade Recente
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{stats.recentMeasurementsValue}</div>
            <p className="text-xs text-muted-foreground">
              Medições registradas este mês
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Visão Geral</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <OverviewChart />
          </CardContent>
        </Card>
        <Card className="col-span-4 md:col-span-3">
          <CardHeader>
            <CardTitle>Contratos Ativos</CardTitle>
            <p className="text-sm text-muted-foreground">
              Mostrando os 5 contratos ativos mais recentes.
            </p>
          </CardHeader>
          <CardContent>
             <ContractsTable contracts={activeVisibleContracts.slice(0, 5)} showViewAll={true} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
