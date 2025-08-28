'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Contract, ContractStatus } from '@/lib/types';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ArrowRight } from 'lucide-react';

const statusColors: Record<ContractStatus, string> = {
  Active: 'bg-green-100 text-green-800 border-green-200',
  Expired: 'bg-gray-100 text-gray-800 border-gray-200',
  Terminated: 'bg-red-100 text-red-800 border-red-200',
  Pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
};

const contractStatusTranslations: Record<ContractStatus, string> = {
  Active: 'Ativo',
  Expired: 'Expirado',
  Terminated: 'Encerrado',
  Pending: 'Pendente',
};


const columns: ColumnDef<Contract>[] = [
  {
    accessorKey: 'title',
    header: 'Contrato',
    cell: ({ row }) => {
      const contract = row.original;
      return (
        <div className="flex items-center gap-3">
          <Avatar className="hidden h-9 w-9 sm:flex">
             {contract.client.logoUrl && <AvatarImage src={contract.client.logoUrl} alt={contract.client.name} data-ai-hint="logo" />}
            <AvatarFallback>{contract.client.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="grid gap-0.5">
            <div className="font-medium">{contract.title}</div>
            <div className="text-sm text-muted-foreground">{contract.client.name}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge variant="outline" className={cn(statusColors[row.getValue('status')])}>
        {contractStatusTranslations[row.getValue('status') as ContractStatus]}
      </Badge>
    ),
  },
  {
    accessorKey: 'endDate',
    header: 'Data de Fim',
    cell: ({ row }) => new Date(row.getValue('endDate')).toLocaleDateString('pt-BR'),
  },
  {
    accessorKey: 'value',
    header: () => <div className="text-right">Valor</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue('value'));
      const formatted = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(amount);
      return <div className="text-right font-medium">{formatted}</div>;
    },
  },
  {
    id: 'actions',
    cell: ({ row }) => (
      <Button asChild variant="ghost" size="icon">
        <Link href={`/contracts/${row.original.id}`}>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    ),
  },
];

interface ContractsTableProps {
  contracts: Contract[];
  showViewAll?: boolean;
}

export function ContractsTable({ contracts, showViewAll = false }: ContractsTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const table = useReactTable({
    data: contracts,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    state: {
      sorting,
    },
  });

  return (
    <div className="w-full">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center">
                Nenhum resultado.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
       {showViewAll && (
         <div className="mt-4 flex items-center justify-end">
            <Button variant="outline" asChild>
                <Link href="/contracts">Ver Todos os Contratos</Link>
            </Button>
         </div>
       )}
    </div>
  );
}
