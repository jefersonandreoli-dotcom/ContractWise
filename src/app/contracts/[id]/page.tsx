import { contracts } from "@/lib/data";
import ContractDetails from "@/components/contract-details";
import { notFound } from "next/navigation";

export default function ContractPage({ params }: { params: { id: string } }) {
  const contract = contracts.find((c) => c.id === params.id);

  if (!contract) {
    notFound();
  }

  return (
    <div className="container mx-auto py-10">
      <ContractDetails contract={contract} />
    </div>
  );
}
