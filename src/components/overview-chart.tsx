'use client';

import { useEffect, useState, useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useData } from '@/hooks/use-data';

const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function OverviewChart() {
  const { measurements, serviceOrders, contracts, bulletins, loading, currentUser } = useData();
  const [chartData, setChartData] = useState<any[]>([]);

  const processedData = useMemo(() => {
    // Initialize data for all 12 months with total 0
    const monthlyTotals = new Array(12).fill(null).map((_, index) => ({
      name: monthNames[index],
      total: 0,
    }));

    if (loading || !currentUser) return monthlyTotals;
    
    // Filter contracts visible to the current user
    const visibleContracts = contracts.filter(c => {
        if (!currentUser) return false;
        switch (currentUser.role) {
          case 'ADM':
            return true;
          case 'Chefe de Serviço':
            return c.section === currentUser.section;
          case 'Gestor':
            return c.managerIds.includes(currentUser.id);
          default:
            return false;
        }
    });
    const visibleContractIds = new Set(visibleContracts.map(c => c.id));
    
    // Filter bulletins belonging to visible contracts
    const visibleBulletins = bulletins.filter(b => visibleContractIds.has(b.contractId));


    // Aggregate total value for each bulletin by month
    visibleBulletins.forEach(bulletin => {
      const contract = contracts.find(c => c.id === bulletin.contractId);
      if (!contract) return;
      
      const bulletinMeasurements = measurements.filter(m => bulletin.serviceOrderIds.includes(m.serviceOrderId));

      const bulletinValue = bulletinMeasurements.reduce((mSum, m) => {
          const item = contract.items.find(i => i.id === m.contractItemId);
          const price = item ? item.materialCost + item.laborCost : 0;
          return mSum + (m.measuredValue * price);
      }, 0);

      // Use the bulletin creation date to determine the month
      const bulletinDate = new Date(bulletin.createdAt);
      const monthIndex = bulletinDate.getUTCMonth(); // 0-11
      
      if (monthlyTotals[monthIndex]) {
        monthlyTotals[monthIndex].total += bulletinValue;
      }
    });

    return monthlyTotals;
  }, [measurements, bulletins, contracts, loading, currentUser]);
  
  useEffect(() => {
    setChartData(processedData);
  }, [processedData]);

  if (loading) {
    return (
       <div style={{ width: '100%', height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Carregando gráfico...
       </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis
          dataKey="name"
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `R$${value / 1000}K`}
        />
        <Tooltip
          cursor={{ fill: 'hsl(var(--accent) / 0.2)' }}
          formatter={(value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)}
          contentStyle={{
            background: "hsl(var(--background))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "var(--radius)",
          }}
        />
        <Bar dataKey="total" name="Valor Medido" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
