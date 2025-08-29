'use client';

import { ContractsTable } from "@/components/contracts-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useContracts } from "@/hooks/use-contracts";
import { Skeleton } from "@/components/ui/skeleton";

export default function ContractsPage() {
  const { contracts, loading } = useContracts();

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
            Gerencie todos os seus contratos em um só lugar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ContractsTable contracts={contracts} />
        </CardContent>
      </Card>
    </div>
  );
}
