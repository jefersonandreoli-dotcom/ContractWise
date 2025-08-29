'use client';

import ServiceOrderDetails from "@/components/service-order-details";
import { notFound, useSearchParams, useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Contract, Measurement, ServiceOrder } from "@/lib/types";
import { useEffect, useState } from "react";
import { useContracts } from "@/hooks/use-contracts";
import { Skeleton } from "@/components/ui/skeleton";


export default function ServiceOrderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams() as { id: string, osId: string }; 
  const { getContractById, loading: contractsLoading } = useContracts();
  
  const [contract, setContract] = useState<Contract | null>(null);

  const serviceOrdersParam = searchParams.get('serviceOrders');
  const measurementsParam = searchParams.get('measurements');
  const bulletinsParam = searchParams.get('bulletins');

  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [serviceOrder, setServiceOrder] = useState<ServiceOrder | null>(null);

  useEffect(() => {
    if (!contractsLoading) {
      const foundContract = getContractById(params.id);
       if (foundContract) {
        setContract(foundContract);
      } else {
        notFound();
      }
    }
  }, [params.id, getContractById, contractsLoading]);

  useEffect(() => {
    let allSOs: ServiceOrder[] = [];
    if (serviceOrdersParam) {
      try {
        const parsedSOs = JSON.parse(decodeURIComponent(serviceOrdersParam));
        setServiceOrders(parsedSOs);
        allSOs = parsedSOs;
      } catch(e) {
        console.error("Failed to parse service orders from URL", e);
      }
    }
    
    if (measurementsParam) {
      try {
        setMeasurements(JSON.parse(decodeURIComponent(measurementsParam)));
      } catch(e) {
        console.error("Failed to parse measurements from URL", e);
      }
    }
    
    // Find the specific service order for this page *after* setting state
    if (allSOs.length > 0) {
      const currentSO = allSOs.find((so: ServiceOrder) => so.id === params.osId);
      if (currentSO) {
        setServiceOrder(currentSO);
      } else {
        // Handle case where osId is not found
        console.error(`Service order with id ${params.osId} not found in passed data.`)
      }
    }
  }, [serviceOrdersParam, measurementsParam, params.osId]);
  

  if (contractsLoading || !contract) {
    return <div className="container mx-auto py-10"><Skeleton className="h-screen w-full" /></div>;
  }
  
  const handleMeasurementsChange = (newMeasurements: Measurement[]) => {
    // This function is now called from the child component.
    // It receives the *complete* list of updated measurements for the entire contract.
    setMeasurements(newMeasurements);

    // We need to update the URL for the back navigation.
    const soParam = encodeURIComponent(JSON.stringify(serviceOrders));
    const mParam = encodeURIComponent(JSON.stringify(newMeasurements));
    router.replace(`/contracts/${params.id}/os/${params.osId}?serviceOrders=${soParam}&measurements=${mParam}&bulletins=${bulletinsParam}`, { scroll: false });
  };
  
  const getBackLink = () => {
    // This link now has the most current state.
    const soParam = encodeURIComponent(JSON.stringify(serviceOrders));
    const mParam = encodeURIComponent(JSON.stringify(measurements));
    const bParam = bulletinsParam ? bulletinsParam : encodeURIComponent(JSON.stringify([]));
    return `/contracts/${params.id}?serviceOrders=${soParam}&measurements=${mParam}&bulletins=${bParam}`;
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
