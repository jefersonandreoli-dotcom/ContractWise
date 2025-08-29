'use client';

import { useEffect, useState, useMemo } from 'react';
import { Activity, DollarSign, FileText, AlertTriangle, Wallet } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OverviewChart } from '@/components/overview-chart';
import { ContractsTable } from '@/components/contracts-table';
import { useData } from '@/hooks/use-data';
import { Skeleton } from './ui/skeleton';
import { Contract, MeasurementBulletin } from '@/lib/types';

interface DashboardStats {
  totalValue: number;
  activeContracts: number;
  expiringSoonCount: number;
  availableBalance: number;
}

export default function Dashboard() {
  const { contracts, measurements, serviceOrders, bulletins, loading, currentUser, getBulletinsByContract } = useData();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  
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
      
      const totalBilledValue = activeContracts.reduce((totalSum, contract) => {
          const contractBulletins = getBulletinsByContract(contract.id);
          const contractMeasurements = measurements.filter(m => 
              serviceOrders.some(so => so.contractId === contract.id && so.id === m.serviceOrderId)
          );

          const contractBilledValue = contractBulletins.reduce((bulletinSum, bulletin) => {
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

          return totalSum + contractBilledValue;
      }, 0);
      
      const availableBalance = totalValue - totalBilledValue;


      setStats({
        totalValue,
        activeContracts: activeContracts.length,
        expiringSoonCount,
        availableBalance,
      });
    }
  }, [visibleContracts, measurements, serviceOrders, loading, getBulletinsByContract, bulletins]);

  if (loading || !stats) {
    return (
      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
             <Card><CardHeader><CardTitle>Contratos Ativos</CardTitle></CardHeader><CardContent><div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div></CardContent></Card>
             <Card><CardHeader><CardTitle>Visão Geral</CardTitle></CardHeader><CardContent className="pl-2"><Skeleton className="h-[250px] w-full" /></CardContent></Card>
          </div>
           <div className="space-y-4">
              <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
              <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
              <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
              <Card><CardHeader><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
       <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-4">
             <Card>
              <CardHeader>
                <CardTitle>Contratos Ativos</CardTitle>
              </CardHeader>
              <CardContent>
                <ContractsTable contracts={activeVisibleContracts.slice(0, 5)} showViewAll={true} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Visão Geral</CardTitle>
              </CardHeader>
              <CardContent className="pl-2">
                <OverviewChart />
              </CardContent>
            </Card>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Valor Total (Ativos)
                </CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </div>
              </CardContent>
            </Card>
             <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Saldo Disponível
                </CardTitle>
                <Wallet className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.availableBalance.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </div>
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
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Expirando em Breve</CardTitle>
                <AlertTriangle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">+{stats.expiringSoonCount}</div>
              </CardContent>
            </Card>
          </div>
       </div>
    </div>
  );
}
