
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Contract, ContractStatus, User } from '@/lib/types';
import { Badge } from './ui/badge';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { ArrowRight, Trash2, AlertTriangle } from 'lucide-react';
import { useData } from '@/hooks/use-data';
import { useToast } from '@/hooks/use-toast';

const statusColors: Record<ContractStatus, string> = {
  Ativo: 'bg-green-100 text-green-800 border-green-200',
  Inativo: 'bg-gray-100 text-gray-800 border-gray-200',
};

// We need to define columns outside the component or memoize it,
// so we pass the required functions as arguments.
const getColumns = (
  currentUser: User | null, 
  handleDelete: (contractId: string) => void
): ColumnDef<Contract>[] => [
  {
    id: 'navigation',
    header: () => <span className="sr-only">Navegar</span>,
    cell: ({ row }) => (
       <Button asChild variant="ghost" size="icon">
          <Link href={`/contracts/${row.original.id}`}>
            <ArrowRight className="h-4 w-4" />
             <span className="sr-only">Ver detalhes</span>
          </Link>
        </Button>
    ),
  },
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
        {row.getValue('status')}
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
     header: () => <div className="text-right">Ações</div>,
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-2">
         {currentUser?.role === 'ADM' && (
           <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                  <AlertDialogDescription>
                     Esta ação não pode ser desfeita. Isso excluirá permanentemente o contrato 
                     <span className="font-semibold"> "{row.original.title}" </span> 
                     e todos os seus dados associados (Ordens de Serviço, medições, etc.).
                      <div className="mt-4 flex items-center gap-2 bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3 rounded-md w-full">
                        <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                        <span>Todos os dados vinculados a este contrato serão perdidos.</span>
                      </div>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => handleDelete(row.original.id)}
                    className={cn(
                      "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    )}
                  >
                    Sim, excluir contrato
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
         )}
      </div>
    ),
  },
];

interface ContractsTableProps {
  contracts: Contract[];
  showViewAll?: boolean;
  hideHeader?: boolean;
}

export function ContractsTable({ contracts, showViewAll = false, hideHeader = false }: ContractsTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const { currentUser, deleteContract } = useData();
  const { toast } = useToast();

  const handleDeleteContract = (contractId: string) => {
    deleteContract(contractId);
    toast({
      title: 'Contrato Excluído',
      description: 'O contrato e todos os seus dados foram removidos com sucesso.',
    });
  }

  const columns = React.useMemo(
    () => getColumns(currentUser, handleDeleteContract), 
    [currentUser]
  );
  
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
        {!hideHeader && (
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
        )}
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
