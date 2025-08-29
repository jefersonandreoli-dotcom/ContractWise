'use client';

import { Suspense, useEffect, useState } from 'react';
import ContractDetails from '@/components/contract-details';
import { notFound, useParams } from 'next/navigation';
import { Contract, Measurement, ServiceOrder } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useContracts } from '@/hooks/use-contracts';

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
  const { getContractById, loading } = useContracts();
  const [contract, setContract] = useState<Contract | null>(null);

  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);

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

  return (
    <div className="container mx-auto py-10">
      <ContractDetails
        contract={contract}
        serviceOrders={serviceOrders}
        setServiceOrders={setServiceOrders}
        measurements={measurements}
        setMeasurements={setMeasurements}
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
