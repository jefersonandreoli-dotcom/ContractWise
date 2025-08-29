'use client';

import ServiceOrderDetails from "@/components/service-order-details";
import { notFound, useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Contract, Measurement, ServiceOrder } from "@/lib/types";
import { useEffect, useState } from "react";
import { useData } from "@/hooks/use-data";
import { Skeleton } from "@/components/ui/skeleton";


export default function ServiceOrderPage() {
  const router = useRouter();
  const params = useParams() as { id: string, osId: string }; 
  const { 
    getContractById, 
    getServiceOrderById, 
    getMeasurementsByContract,
    updateMeasurement,
    addMeasurement,
    loading 
  } = useData();
  
  const [contract, setContract] = useState<Contract | null>(null);
  const [serviceOrder, setServiceOrder] = useState<ServiceOrder | null>(null);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);


  useEffect(() => {
    if (!loading) {
      const foundContract = getContractById(params.id);
      const foundServiceOrder = getServiceOrderById(params.osId);
      const contractMeasurements = getMeasurementsByContract(params.id);

       if (foundContract && foundServiceOrder) {
        setContract(foundContract);
        setServiceOrder(foundServiceOrder);
        setMeasurements(contractMeasurements);
      } else {
        notFound();
      }
    }
  }, [params.id, params.osId, getContractById, getServiceOrderById, getMeasurementsByContract, loading]);
  

  if (loading || !contract || !serviceOrder) {
    return <div className="container mx-auto py-10"><Skeleton className="h-screen w-full" /></div>;
  }
  
  const handleMeasurementsChange = (newOrUpdatedMeasurements: Measurement[]) => {
    // This function is now simpler. It just calls the update/add functions from the hook.
    newOrUpdatedMeasurements.forEach(m => {
       const existing = measurements.find(meas => meas.id === m.id);
       if (existing) {
          updateMeasurement(m);
       } else {
          addMeasurement(m);
       }
    });

    // We can refetch the measurements to be sure our state is in sync
    setMeasurements(getMeasurementsByContract(params.id));
  };


  return (
    <div className="container mx-auto py-10 space-y-4">
       <Button asChild variant="outline">
        <Link href={`/contracts/${params.id}`}>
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
                allContractMeasurements={measurements}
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
