'use client';

import { Suspense, useState } from 'react';
import { contracts } from '@/lib/data';
import ContractDetails from '@/components/contract-details';
import { notFound, useParams } from 'next/navigation';
import { Measurement, ServiceOrder } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

function ContractDetailsLoader() {
  return (
    <div className="container mx-auto py-10 space-y-4">
      <Skeleton className="h-12 w-1/4" />
      <Skeleton className="h-96 w-full" />
    </div>
  )
}

function ContractPageContent() {
  const params = useParams() as { id: string }; // Use hook for client components
  const contract = contracts.find((c) => c.id === params.id);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);

  if (!contract) {
    notFound();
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
