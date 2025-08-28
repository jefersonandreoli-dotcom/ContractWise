'use client';

import { contracts } from "@/lib/data";
import ServiceOrderDetails from "@/components/service-order-details";
import { notFound, useSearchParams, useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Measurement, ServiceOrder } from "@/lib/types";
import { useEffect, useState } from "react";


export default function ServiceOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams() as { id: string, osId: string }; // Use hook for client components
  const contract = contracts.find((c) => c.id === params.id);

  // Since state is now managed higher up, we get it from search params
  const serviceOrdersParam = searchParams.get('serviceOrders');
  const measurementsParam = searchParams.get('measurements');

  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [serviceOrder, setServiceOrder] = useState<ServiceOrder | null>(null);

  useEffect(() => {
    try {
      if (serviceOrdersParam) {
        const parsedSOs = JSON.parse(decodeURIComponent(serviceOrdersParam));
        setServiceOrders(parsedSOs);
        const currentSO = parsedSOs.find((so: ServiceOrder) => so.id === params.osId);
        if (currentSO) {
          setServiceOrder(currentSO);
        }
      }
    } catch(e) {
      console.error("Failed to parse service orders from URL", e);
    }

    try {
      if (measurementsParam) {
        setMeasurements(JSON.parse(decodeURIComponent(measurementsParam)));
      }
    } catch(e) {
      console.error("Failed to parse measurements from URL", e);
    }
  }, [serviceOrdersParam, measurementsParam, params.osId]);
  

  if (!contract) {
    notFound();
  }
  
  // This function is passed to the details component to update the state here
  const handleMeasurementsChange = (newMeasurements: Measurement[]) => {
    setMeasurements(newMeasurements);
    // On state change, we push the new state back to the parent URL
    const soParam = encodeURIComponent(JSON.stringify(serviceOrders));
    const mParam = encodeURIComponent(JSON.stringify(newMeasurements));
    router.push(`/contracts/${params.id}?serviceOrders=${soParam}&measurements=${mParam}`);
  };
  
  const getBackLink = () => {
    const soParam = encodeURIComponent(JSON.stringify(serviceOrders));
    const mParam = encodeURIComponent(JSON.stringify(measurements));
    return `/contracts/${params.id}?serviceOrders=${soParam}&measurements=${mParam}`;
  }


  return (
    <div className="container mx-auto py-10 space-y-4">
       <Button asChild variant="outline">
        <Link href={getBackLink()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar para o Contrato
        </Link>
      </Button>
      <Card>
        <CardHeader>
          <CardTitle>Detalhes da Ordem de Serviço</CardTitle>
        </CardHeader>
        <CardContent>
           {serviceOrder ? (
              <ServiceOrderDetails 
                contract={contract} 
                serviceOrder={serviceOrder}
                allMeasurements={measurements}
                onMeasurementsChange={handleMeasurementsChange}
              />
           ) : (
            <p>Carregando Ordem de Serviço...</p>
           )}
        </CardContent>
      </Card>
    </div>
  );
}
