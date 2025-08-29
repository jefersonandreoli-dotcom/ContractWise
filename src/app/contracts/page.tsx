'use client';

import { useMemo } from 'react';
import { ContractsTable } from "@/components/contracts-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useData } from "@/hooks/use-data";
import { Skeleton } from "@/components/ui/skeleton";
import { Contract } from '@/lib/types';

export default function ContractsPage() {
  const { contracts, loading, currentUser } = useData();
  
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


  if (loading) {
    return (
       <div className="container mx-auto py-10">
          <Card>
            <CardHeader>
              <CardTitle>Todos os Contratos</CardTitle>
              <CardDescription>
                Gerencie todos os seus contratos em um só lugar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </CardContent>
          </Card>
       </div>
    )
  }

  return (
    <div className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <CardTitle>Todos os Contratos</CardTitle>
          <CardDescription>
            {currentUser?.role === 'ADM' 
                ? 'Gerencie todos os seus contratos em um só lugar.'
                : `Você tem acesso a ${visibleContracts.length} contrato(s).`
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ContractsTable contracts={visibleContracts} />
        </CardContent>
      </Card>
    </div>
  );
}
