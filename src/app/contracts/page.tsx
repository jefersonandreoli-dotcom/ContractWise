import { ContractsTable } from "@/components/contracts-table";
import { contracts } from "@/lib/data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ContractsPage() {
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
