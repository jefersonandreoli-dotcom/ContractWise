'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import * as XLSX from 'xlsx';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Contract, ContractItem } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useData } from '@/hooks/use-data';
import { UploadCloud, File, X, Trash2, Users, ClipboardCheck } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from '@/components/ui/checkbox';


const contractSchema = z.object({
  title: z.string().min(1, 'O título é obrigatório.'),
  clientName: z.string().min(1, 'O nome do cliente é obrigatório.'),
  pac: z.string().min(1, 'O PAC é obrigatório.'),
  sei: z.string().min(1, 'O Nº SEI é obrigatório.'),
  startDate: z.string().min(1, 'A data de início é obrigatória.'),
  endDate: z.string().min(1, 'A data de fim é obrigatória.'),
  officialEmail: z.string().email('O email de comunicação é inválido.'),
  terms: z.string().optional(),
  section: z.string().min(1, 'A seção é obrigatória.'),
  imsTemplateId: z.string().optional(),
});

type ContractFormValues = z.infer<typeof contractSchema>;

export default function NewContractPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addContract, contracts, users, currentUser, imsTemplates, loading } = useData();
  const [items, setItems] = useState<ContractItem[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [selectedManagers, setSelectedManagers] = useState<string[]>([]);
  
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContractFormValues>({
    resolver: zodResolver(contractSchema),
    defaultValues: {
      title: '',
      clientName: '',
      pac: '',
      sei: '',
      startDate: '',
      endDate: '',
      officialEmail: '',
      terms: '',
      section: '',
      imsTemplateId: '',
    },
  });

  useEffect(() => {
    if (!loading && currentUser) {
      reset({
        section: currentUser.role === 'Chefe de Serviço' ? currentUser.section : '',
        imsTemplateId: imsTemplates.length > 0 ? imsTemplates[0].id : '',
      });
    }
  }, [loading, currentUser, imsTemplates, reset]);


  const handleFileUpload = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const data = new Uint8Array(event.target?.result as ArrayBuffer);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      const expectedHeaders = ['Numero do Item', 'Descrição', 'Unid', 'Qtde', 'Material', 'MO'];
      
      const header: string[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 })[0] as string[];
      const trimmedHeaders = header.map(h => typeof h === 'string' ? h.trim() : h);

      const missingHeaders = expectedHeaders.filter(h => !trimmedHeaders.includes(h));

      if (missingHeaders.length > 0) {
        toast({
          variant: 'destructive',
          title: 'Erro no Cabeçalho da Planilha',
          description: `As seguintes colunas estão faltando: ${missingHeaders.join(', ')}`,
        });
        setFileName(null);
        return;
      }
      
      const json = XLSX.utils.sheet_to_json(worksheet);
      
      const newItems: ContractItem[] = json.map((row: any) => ({
        id: String(row['Numero do Item']),
        name: row['Descrição'],
        unit: row['Unid'],
        quantity: Number(row['Qtde']) || 0,
        materialCost: Number(row['Material']) || 0,
        laborCost: Number(row['MO']) || 0,
      }));

      setItems(newItems);
      toast({
        title: 'Planilha Carregada',
        description: `${newItems.length} itens foram importados com sucesso.`,
      });
    };
    reader.readAsArrayBuffer(file);
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
  };
  
  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const removeFile = () => {
    setFileName(null);
    setItems([]);
  };

  const onSubmit = (data: ContractFormValues) => {
    if (currentUser?.role === 'Gestor') {
      toast({ variant: 'destructive', title: 'Acesso Negado', description: 'Você não tem permissão para criar contratos.'});
      return;
    }

    const totalValue = items.reduce((sum, item) => sum + item.quantity * (item.materialCost + item.laborCost), 0);

    const newContract: Contract = {
      id: `CON-${String(contracts.length + 1).padStart(3, '0')}`,
      title: data.title,
      pac: data.pac,
      sei: data.sei,
      client: { name: data.clientName },
      startDate: data.startDate,
      endDate: data.endDate,
      value: totalValue,
      status: 'Ativo',
      terms: data.terms || '',
      items: items,
      section: data.section,
      managerIds: selectedManagers,
      officialEmail: data.officialEmail,
      imsTemplateId: data.imsTemplateId,
    };

    addContract(newContract);
    
    toast({
      title: 'Contrato Criado com Sucesso',
      description: `O contrato "${newContract.title}" foi salvo.`,
    });

    router.push('/contracts');
  };
  
  const formatCurrency = (value: number) => {
     return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  }

  const totalValue = items.reduce((sum, item) => sum + item.quantity * (item.materialCost + item.laborCost), 0);
  
  const availableSections = Array.from(new Set(users.filter(u => u.role === 'Chefe de Serviço').map(u => u.section)));
  const availableManagers = users.filter(u => u.role === 'Gestor');

  if (loading || !currentUser || ['Gestor'].includes(currentUser.role)) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Acesso Negado</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Você não tem permissão para criar novos contratos.</p>
          </CardContent>
        </Card>
      </div>
    );
  }


  return (
    <div className="container mx-auto py-10">
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>Novo Contrato</CardTitle>
            <CardDescription>
              Preencha as informações abaixo ou importe os itens de uma planilha.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="title">Título do Contrato</Label>
                <Controller
                  name="title"
                  control={control}
                  render={({ field }) => <Input id="title" {...field} />}
                />
                {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientName">Nome do Cliente</Label>
                <Controller
                  name="clientName"
                  control={control}
                  render={({ field }) => <Input id="clientName" {...field} />}
                />
                {errors.clientName && <p className="text-sm text-destructive">{errors.clientName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="pac">PAC</Label>
                <Controller
                  name="pac"
                  control={control}
                  render={({ field }) => <Input id="pac" {...field} />}
                />
                {errors.pac && <p className="text-sm text-destructive">{errors.pac.message}</p>}
              </div>
               <div className="space-y-2">
                <Label htmlFor="sei">Nº SEI</Label>
                <Controller
                  name="sei"
                  control={control}
                  render={({ field }) => <Input id="sei" {...field} />}
                />
                {errors.sei && <p className="text-sm text-destructive">{errors.sei.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="startDate">Data de Início</Label>
                <Controller
                  name="startDate"
                  control={control}
                  render={({ field }) => <Input id="startDate" type="date" {...field} />}
                />
                {errors.startDate && <p className="text-sm text-destructive">{errors.startDate.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">Data de Fim</Label>
                <Controller
                  name="endDate"
                  control={control}
                  render={({ field }) => <Input id="endDate" type="date" {...field} />}
                />
                {errors.endDate && <p className="text-sm text-destructive">{errors.endDate.message}</p>}
              </div>

               <div className="space-y-2">
                <Label htmlFor="section">Seção Responsável</Label>
                 <Controller
                  name="section"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value} disabled={currentUser.role === 'Chefe de Serviço'}>
                      <SelectTrigger id="section">
                        <SelectValue placeholder="Selecione a seção" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSections.map(section => (
                          <SelectItem key={section} value={section}>{section}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.section && <p className="text-sm text-destructive">{errors.section.message}</p>}
              </div>

               <div className="space-y-2">
                <Label htmlFor="officialEmail">Email de Comunicação Oficial</Label>
                <Controller
                  name="officialEmail"
                  control={control}
                  render={({ field }) => <Input id="officialEmail" type="email" placeholder="comunicacao@cliente.com" {...field} />}
                />
                {errors.officialEmail && <p className="text-sm text-destructive">{errors.officialEmail.message}</p>}
              </div>


              <div className="md:col-span-2 space-y-2">
                 <Label htmlFor="terms">Termos e Condições</Label>
                 <Controller
                    name="terms"
                    control={control}
                    render={({ field }) => (
                      <Textarea
                        id="terms"
                        placeholder="Descreva os termos e condições do contrato..."
                        {...field}
                      />
                    )}
                  />
              </div>
            </div>
            
             <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5"/> Modelo de IMS</CardTitle>
                <CardDescription>Selecione o questionário padrão para avaliação de qualidade (IMS) deste contrato.</CardDescription>
              </CardHeader>
              <CardContent>
                 <Controller
                  name="imsTemplateId"
                  control={control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger id="imsTemplateId">
                        <SelectValue placeholder="Selecione o modelo de IMS" />
                      </SelectTrigger>
                      <SelectContent>
                        {imsTemplates.map(template => (
                          <SelectItem key={template.id} value={template.id}>{template.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </CardContent>
            </Card>

             <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5"/> Gestores do Contrato</CardTitle>
                <CardDescription>Selecione os gestores que terão acesso a este contrato.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {availableManagers.map(manager => (
                   <div key={manager.id} className="flex items-center space-x-2">
                    <Checkbox 
                      id={`manager-${manager.id}`} 
                      onCheckedChange={(checked) => {
                          setSelectedManagers(prev => 
                            checked 
                              ? [...prev, manager.id] 
                              : prev.filter(id => id !== manager.id)
                          );
                      }}
                    />
                    <Label htmlFor={`manager-${manager.id}`} className="font-normal">{manager.name}</Label>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Itens do Contrato</CardTitle>
                    <CardDescription>Importe os itens de uma planilha Excel (.xlsx).</CardDescription>
                </CardHeader>
                <CardContent>
                    {!fileName ? (
                         <Label 
                            htmlFor="file-upload"
                            className="relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted"
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                         >
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />
                                <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Clique para carregar</span> ou arraste e solte</p>
                                <p className="text-xs text-muted-foreground">Arquivo XLSX</p>
                            </div>
                            <Input id="file-upload" type="file" className="hidden" onChange={handleFileChange} accept=".xlsx" />
                        </Label>
                    ) : (
                        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/50">
                            <div className="flex items-center gap-2">
                                <File className="w-5 h-5 text-primary"/>
                                <span className="text-sm font-medium">{fileName}</span>
                            </div>
                            <Button type="button" variant="ghost" size="icon" onClick={removeFile}>
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>

            {items.length > 0 && (
              <Card>
                <CardHeader>
                    <CardTitle>Itens Importados</CardTitle>
                    <CardDescription>Verifique os itens carregados da planilha. O valor total do contrato é calculado com base nestes dados.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="w-full overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Item</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead className="text-center">Unid.</TableHead>
                          <TableHead className="text-right">Qtde</TableHead>
                          <TableHead className="text-right">Material (Unit.)</TableHead>
                          <TableHead className="text-right">Mão de Obra (Unit.)</TableHead>
                          <TableHead className="text-right">Subtotal</TableHead>
                           <TableHead className="w-[50px]"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>{item.id}</TableCell>
                            <TableCell className="font-medium">{item.name}</TableCell>
                            <TableCell className="text-center">{item.unit}</TableCell>
                            <TableCell className="text-right">{item.quantity}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.materialCost)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(item.laborCost)}</TableCell>
                            <TableCell className="text-right font-bold">{formatCurrency(item.quantity * (item.materialCost + item.laborCost))}</TableCell>
                             <TableCell>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setItems(items.filter(i => i.id !== item.id))}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
                <CardFooter className="justify-end">
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">Valor Total do Contrato</p>
                        <p className="text-2xl font-bold">{formatCurrency(totalValue)}</p>
                    </div>
                </CardFooter>
              </Card>
            )}
          </CardContent>
          <CardFooter>
            <Button type="submit" size="lg" disabled={items.length === 0}>
              Salvar Contrato
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
