'use client';

import { useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Contract, Measurement, MeasurementBulletin } from '@/lib/types';

const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function ContractScheduleChart({ contract, bulletins, measurements }: { contract: Contract; bulletins: MeasurementBulletin[], measurements: Measurement[] }) {
  const chartData = useMemo(() => {
    const data: { name: string; previsto: number; realizado: number }[] = [];
    if (!contract.startDate || !contract.endDate) {
        return [];
    }

    const start = new Date(contract.startDate + 'T00:00:00Z');
    const end = new Date(contract.endDate + 'T00:00:00Z');
    let current = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));

    while (current <= end) {
      const year = current.getUTCFullYear();
      const month = current.getUTCMonth() + 1;

      // Get Predicted Value
      const scheduleItem = contract.schedule?.find(s => s.year === year && s.month === month);
      const previsto = scheduleItem?.predictedValue || 0;

      // Get Performed Value
      const realizado = bulletins.reduce((sum, bulletin) => {
        const bulletinDate = new Date(bulletin.createdAt);
        if (bulletinDate.getUTCFullYear() === year && (bulletinDate.getUTCMonth() + 1) === month) {
          const bulletinMeasurements = measurements.filter(m => bulletin.serviceOrderIds.includes(m.serviceOrderId));
          const bulletinValue = bulletinMeasurements.reduce((mSum, m) => {
            const item = contract.items.find(i => i.id === m.contractItemId);
            const price = item ? item.materialCost + item.laborCost : 0;
            return mSum + (m.measuredValue * price);
          }, 0);
          return sum + bulletinValue;
        }
        return sum;
      }, 0);

      data.push({
        name: `${monthNames[month - 1]}/${String(year).slice(-2)}`,
        previsto,
        realizado,
      });

      // Move to the next month
      current.setUTCMonth(current.getUTCMonth() + 1);
    }
    return data;
  }, [contract, bulletins, measurements]);

  return (
    <ResponsiveContainer width="100%" height={350}>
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
        <Legend
            iconSize={10}
            wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
        />
        <Bar dataKey="previsto" fill="hsl(var(--secondary))" name="Previsto" radius={[4, 4, 0, 0]} />
        <Bar dataKey="realizado" fill="hsl(var(--primary))" name="Realizado" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
