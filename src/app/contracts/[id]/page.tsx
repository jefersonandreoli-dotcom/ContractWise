'use client';

import { Suspense, useEffect, useState } from 'react';
import ContractDetails from '@/components/contract-details';
import { notFound, useParams } from 'next/navigation';
import { Contract } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useData } from '@/hooks/use-data';

function ContractDetailsLoader() {
  return (
    <div className="container mx-auto py-10 space-y-4">
      <Skeleton className="h-12 w-1/4" />
      <Skeleton className="h-96 w-full" />
    </div>
  )
}

function ContractPageContent() {
  const params = useParams() as { id: string };
  const { getContractById, loading } = useData();
  const [contract, setContract] = useState<Contract | null>(null);


  useEffect(() => {
    if (!loading) {
      const foundContract = getContractById(params.id);
      if (foundContract) {
        setContract(foundContract);
      } else {
        notFound();
      }
    }
  }, [params.id, getContractById, loading]);

  if (loading || !contract) {
    return <ContractDetailsLoader />;
  }

  // Pass contract as a prop instead of relying on a potentially stale closure value.
  return (
    <div className="container mx-auto py-10">
      <ContractDetails
        contract={contract}
      />
    </div>
  );
}

export default function ContractPage() {
  return (
    <Suspense fallback={<ContractDetailsLoader />}>
      <ContractPageContent />
    </Suspense>
  )
}
