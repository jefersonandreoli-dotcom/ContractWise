'use client';

import { useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useData } from '@/hooks/use-data';
import { ImsTemplate } from '@/lib/types';
import { PlusCircle, Edit, Trash2, ClipboardCheck, GripVertical, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';


const questionSchema = z.object({
  text: z.string().min(1, 'O texto da pergunta é obrigatório'),
});

const templateSchema = z.object({
  name: z.string().min(1, 'O nome do modelo é obrigatório'),
  questions: z.array(questionSchema).min(1, 'O modelo deve ter pelo menos uma pergunta.'),
});

type TemplateFormValues = z.infer<typeof templateSchema>;

export default function ImsTemplatesPage() {
    const { toast } = useToast();
    const { imsTemplates, addImsTemplate, updateImsTemplate, deleteImsTemplate, currentUser } = useData();
    const [isFormOpen, setFormOpen] = useState(false);
    const [templateToEdit, setTemplateToEdit] = useState<ImsTemplate | null>(null);
    const [isDeleteAlertOpen, setDeleteAlertOpen] = useState(false);
    const [templateToDelete, setTemplateToDelete] = useState<ImsTemplate | null>(null);

    const { control, register, handleSubmit, reset, formState: { errors } } = useForm<TemplateFormValues>({
        resolver: zodResolver(templateSchema),
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'questions',
    });

    const openForm = (template: ImsTemplate | null = null) => {
        setTemplateToEdit(template);
        if (template) {
            reset({
                name: template.name,
                questions: template.questions.map(q => ({ text: q.text })),
            });
        } else {
            reset({
                name: '',
                questions: [{ text: '' }],
            });
        }
        setFormOpen(true);
    };

    const confirmDelete = (template: ImsTemplate) => {
        setTemplateToDelete(template);
        setDeleteAlertOpen(true);
    }
    
    const handleDelete = () => {
        if (templateToDelete) {
            deleteImsTemplate(templateToDelete.id);
            toast({ title: 'Modelo Excluído', description: `O modelo "${templateToDelete.name}" foi removido.`});
            setDeleteAlertOpen(false);
            setTemplateToDelete(null);
        }
    }

    const onSubmit = (data: TemplateFormValues) => {
        const newQuestions = data.questions.map((q, index) => ({
            id: `Q-${Date.now()}-${index}`,
            text: q.text,
        }));

        if (templateToEdit) {
            updateImsTemplate({
                ...templateToEdit,
                name: data.name,
                questions: newQuestions,
            });
            toast({ title: 'Modelo Atualizado', description: `O modelo "${data.name}" foi salvo.`});
        } else {
            addImsTemplate({
                id: `IMS-TPL-${Date.now()}`,
                name: data.name,
                questions: newQuestions,
            });
            toast({ title: 'Modelo Criado', description: `O modelo "${data.name}" foi criado com sucesso.`});
        }
        setFormOpen(false);
    };
    
    if (currentUser?.role !== 'ADM') {
      return (
        <div className="container mx-auto py-10">
          <Card><CardHeader><CardTitle>Acesso Negado</CardTitle></CardHeader><CardContent><p>Você não tem permissão para visualizar esta página.</p></CardContent></Card>
        </div>
      );
    }

    return (
        <div className="container mx-auto py-10">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Modelos de IMS</h1>
                    <p className="text-muted-foreground">Crie e gerencie os questionários para avaliação de serviços.</p>
                </div>
                <Button size="lg" onClick={() => openForm()}><PlusCircle className="mr-2" /> Novo Modelo</Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {imsTemplates.map(template => (
                    <Card key={template.id} className="flex flex-col">
                        <CardHeader className="flex-grow">
                            <CardTitle className="flex items-center justify-between">
                                <span>{template.name}</span>
                                <ClipboardCheck className="h-5 w-5 text-muted-foreground" />
                            </CardTitle>
                            <CardDescription>{template.questions.length} pergunta(s)</CardDescription>
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <ul className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                                {template.questions.slice(0, 3).map(q => <li key={q.id}>{q.text}</li>)}
                                {template.questions.length > 3 && <li>...</li>}
                            </ul>
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                             <Button variant="outline" onClick={() => openForm(template)}><Edit className="mr-2 h-4 w-4"/> Editar</Button>
                             <Button variant="destructive" onClick={() => confirmDelete(template)}><Trash2 className="mr-2 h-4 w-4"/> Excluir</Button>
                        </CardFooter>
                    </Card>
                ))}
            </div>


             <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{templateToEdit ? 'Editar Modelo' : 'Novo Modelo'} de IMS</DialogTitle>
                        <DialogDescription>
                           {templateToEdit ? 'Altere o nome e as perguntas deste modelo.' : 'Crie um novo questionário para ser usado nos contratos.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nome do Modelo</Label>
                            <Input id="name" {...register('name')} placeholder="Ex: Padrão de Obras Civis" />
                            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                        </div>

                        <div className="space-y-4">
                           <Label>Perguntas</Label>
                           {fields.map((field, index) => (
                             <div key={field.id} className="flex items-center gap-2">
                                <GripVertical className="h-5 w-5 text-muted-foreground" />
                                <Controller
                                    name={`questions.${index}.text`}
                                    control={control}
                                    render={({ field }) => <Input {...field} placeholder={`Pergunta ${index + 1}`} />}
                                />
                                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                    <X className="h-4 w-4" />
                                </Button>
                             </div>
                           ))}
                           {errors.questions && <p className="text-sm text-destructive">{errors.questions.message || errors.questions.root?.message}</p>}
                           <Button type="button" variant="outline" size="sm" onClick={() => append({ text: '' })}>
                             <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Pergunta
                           </Button>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancelar</Button>
                            <Button type="submit">Salvar Modelo</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
            
            <AlertDialog open={isDeleteAlertOpen} onOpenChange={setDeleteAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                        <AlertDialogDescription>
                            Tem certeza que deseja excluir o modelo "{templateToDelete?.name}"? 
                            Esta ação não pode ser desfeita. Contratos que utilizam este modelo perderão a referência.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
