'use client';

import { useEffect, useState, useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useData } from '@/hooks/use-data';

const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function OverviewChart() {
  const { measurements, serviceOrders, contracts, loading } = useData();
  const [chartData, setChartData] = useState<any[]>([]);

  const processedData = useMemo(() => {
    // Initialize data for all 12 months with total 0
    const monthlyTotals = new Array(12).fill(null).map((_, index) => ({
      name: monthNames[index],
      total: 0,
    }));

    if (loading) return monthlyTotals;

    // Get IDs of all concluded service orders
    const concludedServiceOrderIds = new Set(
      serviceOrders.filter(so => so.status === 'Concluída').map(so => so.id)
    );

    // Filter measurements that belong to concluded service orders
    const concludedMeasurements = measurements.filter(m => concludedServiceOrderIds.has(m.serviceOrderId));

    // Calculate the total value for each measurement and aggregate by month
    concludedMeasurements.forEach(measurement => {
      const serviceOrder = serviceOrders.find(so => so.id === measurement.serviceOrderId);
      if (!serviceOrder) return;
      
      const contract = contracts.find(c => c.id === serviceOrder.contractId);
      if (!contract) return;
      
      const contractItem = contract.items.find(item => item.id === measurement.contractItemId);
      if (!contractItem) return;

      const measurementValue = measurement.measuredValue * (contractItem.materialCost + contractItem.laborCost);
      
      // The date of finalization of the SO should be considered, but we don't have it.
      // Let's use the measurement date as a proxy.
      const measurementDate = new Date(measurement.date);
      const monthIndex = measurementDate.getMonth(); // 0-11
      
      if (monthlyTotals[monthIndex]) {
        monthlyTotals[monthIndex].total += measurementValue;
      }
    });

    return monthlyTotals;
  }, [measurements, serviceOrders, contracts, loading]);
  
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
        <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
