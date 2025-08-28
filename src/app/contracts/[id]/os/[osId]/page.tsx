import { contracts } from "@/lib/data";
import ServiceOrderDetails from "@/components/service-order-details";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

// Mock function to find a service order - in a real app this would query a database
const getServiceOrder = async (osId: string) => {
  // Since service orders are in component state, we can't access them here.
  // For navigation purposes, we'll create a dummy one if it matches a known pattern.
  // In a real application, this would fetch from a persistent data source.
  if (osId.startsWith('OS-')) {
    return {
      id: osId,
      title: "Ordem de Serviço (Exemplo)",
      description: "Esta é uma OS de exemplo carregada diretamente. O estado real é gerenciado no componente da página de contrato.",
      status: "Aberta",
      createdAt: new Date().toISOString(),
      contractId: 'CON-001', // Assume a default for direct navigation
    };
  }
  return undefined;
};

export default async function ServiceOrderPage({ params }: { params: { id: string, osId: string } }) {
  const contract = contracts.find((c) => c.id === params.id);
  const serviceOrder = await getServiceOrder(params.osId);


  if (!contract) {
    notFound();
  }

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
           {/* 
            NOTE: We are passing the full contract and a dummy serviceOrder.
            The ServiceOrderDetails component will manage its own state for measurements
            based on the provided contract items. This is a temporary solution due to
            the front-end state management approach of this prototype.
            In a real-world scenario, you would fetch the service order and its
            associated measurements from your backend.
           */}
          <ServiceOrderDetails contract={contract} serviceOrder={serviceOrder} />
        </CardContent>
      </Card>
    </div>
  );
}