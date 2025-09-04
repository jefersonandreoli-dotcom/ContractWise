'use client';

import { useState, useMemo, useEffect } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import { useData } from '@/hooks/use-data';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, CheckCircle, FileText, Star, AlertTriangle } from 'lucide-react';
import { MeasurementBulletin, Contract, IMSReport, IMSQuestion } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';

export default function NewIMSPage() {
  const router = useRouter();
  const params = useParams() as { bulletinId: string };
  const { toast } = useToast();
  const {
    loading,
    getImsTemplateById,
    getBulletinById,
    getContractById,
    addImsReport,
  } = useData();

  const [bulletin, setBulletin] = useState<MeasurementBulletin | null | undefined>(undefined);
  const [contract, setContract] = useState<Contract | null | undefined>(undefined);
  const [imsQuestions, setImsQuestions] = useState<IMSQuestion[]>([]);
  const [scores, setScores] = useState<Record<string, number | null>>({});

  useEffect(() => {
    if (!loading) {
      const foundBulletin = getBulletinById(params.bulletinId);
      setBulletin(foundBulletin);
      if (foundBulletin) {
        const foundContract = getContractById(foundBulletin.contractId);
        setContract(foundContract);
        if (foundContract) {
            const template = getImsTemplateById(foundContract.imsTemplateId);
            setImsQuestions(template?.questions || []);
        }
      } else {
        setContract(null);
      }
    }
  }, [loading, params.bulletinId, getBulletinById, getContractById, getImsTemplateById]);
  
  useEffect(() => {
    if(imsQuestions.length > 0) {
        const initialScores: Record<string, null> = {};
        imsQuestions.forEach(q => {
            initialScores[q.id] = null;
        });
        setScores(initialScores);
    }
  }, [imsQuestions])
  
  const handleScoreChange = (questionId: string, value: string) => {
    setScores(prev => ({ ...prev, [questionId]: Number(value) }));
  };
  
  const averageScore = useMemo(() => {
    const validScores = Object.values(scores).filter(s => s !== null) as number[];
    if (validScores.length === 0) return 0;
    const sum = validScores.reduce((acc, score) => acc + score, 0);
    return (sum / validScores.length);
  }, [scores]);
  
  const allQuestionsAnswered = useMemo(() => {
     return imsQuestions.every(q => scores[q.id] !== null);
  }, [scores, imsQuestions]);
  

  const handleSubmit = () => {
    if (!allQuestionsAnswered || !bulletin || !contract) {
        toast({ variant: 'destructive', title: 'Erro', description: 'Por favor, responda todas as perguntas.' });
        return;
    }
    
    const newReport: IMSReport = {
        id: `IMS-${Date.now()}`,
        bulletinId: bulletin.id,
        contractId: contract.id,
        createdAt: new Date().toISOString(),
        responses: Object.entries(scores).map(([questionId, score]) => ({
            questionId,
            score: score!,
        })),
        averageScore,
    };
    
    addImsReport(newReport);
    toast({ title: 'Sucesso!', description: 'Relatório IMS salvo com sucesso.'});
    router.push(`/contracts/${contract.id}`);
  };

  if (loading || bulletin === undefined) {
    return (
      <div className="container mx-auto py-10">
        <Skeleton className="h-screen w-full" />
      </div>
    );
  }
  
  if (!bulletin || !contract) {
    notFound();
  }

  if (imsQuestions.length === 0) {
     return (
       <div className="container mx-auto py-10 space-y-4">
          <Button asChild variant="outline">
            <Link href={`/contracts/${contract.id}`}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar para o Contrato
            </Link>
          </Button>
          <Card className="text-center py-10">
            <CardHeader>
                <CardTitle className="flex justify-center items-center gap-2"><AlertTriangle className="h-6 w-6 text-yellow-500"/> Modelo de IMS não encontrado</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground">
                    Nenhum modelo de Instrumento de Medição de Serviço (IMS) foi associado a este contrato.
                    <br />
                    Por favor, edite o contrato para selecionar um modelo de IMS.
                </p>
                 <Button asChild className="mt-4">
                    <Link href={`/contracts/${contract.id}`}>
                      Ir para Detalhes do Contrato
                    </Link>
                </Button>
            </CardContent>
          </Card>
      </div>
     )
  }


  return (
    <div className="container mx-auto py-10 space-y-4">
       <Button asChild variant="outline">
        <Link href={`/contracts/${contract.id}`}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar para o Contrato
        </Link>
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><FileText className="h-6 w-6"/> Instrumento de Medição de Serviços (IMS)</CardTitle>
          <CardDescription>
            Avalie a qualidade dos serviços prestados vinculados ao Boletim de Medição <span className="font-semibold">{bulletin.name}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            {imsQuestions.map((question, index) => (
                <div key={question.id} className="p-4 border rounded-lg flex justify-between items-center bg-background">
                    <div>
                        <Label htmlFor={`question-${question.id}`} className="text-base font-normal">
                           {index + 1}. {question.text}
                        </Label>
                    </div>
                    <Select onValueChange={(value) => handleScoreChange(question.id, value)}>
                        <SelectTrigger className="w-[120px]">
                            <SelectValue placeholder="Nota" />
                        </SelectTrigger>
                        <SelectContent>
                            {Array.from({ length: 11 }, (_, i) => (
                                <SelectItem key={i} value={String(i)}>
                                    {i}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            ))}
        </CardContent>
        <CardFooter className="flex justify-between items-center bg-muted/50 py-4 px-6 rounded-b-lg">
            <div className="flex items-center gap-2">
                <Star className="h-6 w-6 text-yellow-500" />
                <div>
                    <p className="text-sm text-muted-foreground">Média Final</p>
                    <p className="text-2xl font-bold">{averageScore.toFixed(2)}</p>
                </div>
            </div>
            <Button size="lg" disabled={!allQuestionsAnswered} onClick={handleSubmit}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Salvar Relatório IMS
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
