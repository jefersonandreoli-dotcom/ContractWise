'use client';

import { useState } from 'react';
import { contracts } from '@/lib/data';
import ContractDetails from '@/components/contract-details';
import { notFound, useParams } from 'next/navigation';
import { Measurement, ServiceOrder } from '@/lib/types';

export default function ContractPage() {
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
