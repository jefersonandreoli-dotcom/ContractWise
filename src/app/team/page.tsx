'use client';

import { useMemo, useState, useRef } from 'react';
import { useData } from '@/hooks/use-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2, Upload } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { User, UserRole } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { saveAvatar } from '@/ai/services/avatarService';


const userSchema = z.object({
  name: z.string().min(1, 'O nome é obrigatório.'),
  email: z.string().email('O email é inválido.'),
  role: z.enum(['ADM', 'Chefe de Serviço', 'Gestor'], { required_error: 'O cargo é obrigatório.'}),
  section: z.string().optional(),
  avatarUrl: z.string().optional(),
}).refine(data => {
    if (data.role === 'Chefe de Serviço' && !data.section) {
        return false;
    }
    return true;
}, {
    message: "A seção é obrigatória para Chefes de Serviço.",
    path: ["section"],
});

type UserFormValues = z.infer<typeof userSchema>;

const roleHierarchy: UserRole[] = ['ADM', 'Chefe de Serviço', 'Gestor'];
const roleColors: Record<UserRole, string> = {
  ADM: 'bg-red-100 text-red-800 border-red-200',
  'Chefe de Serviço': 'bg-purple-100 text-purple-800 border-purple-200',
  Gestor: 'bg-blue-100 text-blue-800 border-blue-200',
};

const TeamPageLoader = () => (
  <div className="container mx-auto py-10 space-y-8">
     <Skeleton className="h-10 w-1/3" />
     <div className="space-y-4">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
     </div>
  </div>
);

export default function TeamPage() {
  const { users, currentUser, loading, addUser, updateUser, deleteUser } = useData();
  const { toast } = useToast();
  
  const [isFormOpen, setFormOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<User | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);


  const { control, handleSubmit, register, reset, watch, setValue, formState: { errors } } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
  });

  const selectedRole = watch('role');

  const openForm = (user: User | null = null) => {
    setUserToEdit(user);
    if (user) {
      reset({ name: user.name, email: user.email, role: user.role, section: user.section, avatarUrl: user.avatarUrl });
      setAvatarPreview(user.avatarUrl);
    } else {
      reset({ name: '', email: '', role: undefined, section: '', avatarUrl: '' });
      setAvatarPreview(undefined);
    }
    setFormOpen(true);
  }

  const handleDelete = (userId: string) => {
    deleteUser(userId);
    toast({ title: "Colaborador Excluído", description: "O usuário foi removido do sistema." });
  }
  
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setAvatarPreview(dataUrl);
        setValue('avatarUrl', dataUrl, { shouldValidate: true });
      };
      reader.readAsDataURL(file);
    }
  };


  const onSubmit = async (data: UserFormValues) => {
    const userId = userToEdit ? userToEdit.id : `user-${Date.now()}`;
    let finalAvatarUrl = userToEdit?.avatarUrl || `https://i.pravatar.cc/150?u=${userId}`;

    if (data.avatarUrl && data.avatarUrl.startsWith('data:image')) {
      try {
        await saveAvatar(userId, data.avatarUrl);
        // In a real app with a DB, you might store a URL from a storage service.
        // For this simulation, we'll continue using the data URI.
        finalAvatarUrl = data.avatarUrl;
        toast({ title: "Avatar Salvo", description: "A nova imagem do avatar foi salva no servidor." });
      } catch (error) {
        toast({ variant: "destructive", title: "Erro ao Salvar Avatar", description: "Não foi possível salvar a imagem no servidor." });
        return;
      }
    }


    if (userToEdit) { // Editing
      updateUser({ ...userToEdit, ...data, avatarUrl: finalAvatarUrl });
      toast({ title: "Colaborador Atualizado", description: "As informações foram salvas." });
    } else { // Adding
      addUser({ 
        id: userId,
        ...data,
        avatarUrl: finalAvatarUrl, 
      });
      toast({ title: "Colaborador Adicionado", description: "O novo usuário foi criado." });
    }
    setFormOpen(false);
    setAvatarPreview(undefined);
  }
  
  const serviceChiefs = useMemo(() => users.filter(u => u.role === 'Chefe de Serviço'), [users]);
  const managers = useMemo(() => users.filter(u => u.role === 'Gestor'), [users]);
  const admins = useMemo(() => users.filter(u => u.role === 'ADM'), [users]);

  if (loading) return <TeamPageLoader />;

  if (currentUser?.role !== 'ADM') {
    return (
      <div className="container mx-auto py-10">
        <Card><CardHeader><CardTitle>Acesso Negado</CardTitle></CardHeader><CardContent><p>Você não tem permissão para visualizar esta página.</p></CardContent></Card>
      </div>
    );
  }
  
  const UserCard = ({ user }: { user: User }) => (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between p-4">
         <div className="flex items-center gap-4">
           <Avatar><AvatarImage src={user.avatarUrl} alt={user.name} /><AvatarFallback>{user.name.charAt(0)}</AvatarFallback></Avatar>
           <div>
             <CardTitle className="text-base">{user.name}</CardTitle>
             <CardDescription>{user.email}{user.section && ` - ${user.section}`}</CardDescription>
           </div>
         </div>
         <div className="flex items-center gap-2">
           <Badge variant="outline" className={roleColors[user.role]}>{user.role}</Badge>
            <Button variant="ghost" size="icon" onClick={() => openForm(user)}><Edit className="h-4 w-4" /></Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" disabled={user.id === currentUser.id} className="text-destructive hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="h-4 w-4" /></Button>
              </AlertDialogTrigger>
               <AlertDialogContent>
                  <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                      <AlertDialogDescription>Tem certeza que deseja excluir o colaborador {user.name}? Esta ação não pode ser desfeita.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDelete(user.id)}>Excluir</AlertDialogAction>
                  </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
         </div>
      </CardHeader>
    </Card>
  );

  return (
    <div className="container mx-auto py-10">
       <div className="flex justify-between items-center mb-8">
        <div>
           <h1 className="text-3xl font-bold tracking-tight">Gestão de Colaboradores</h1>
           <p className="text-muted-foreground">Visualize e gerencie a hierarquia da sua equipe.</p>
        </div>
        <Button size="lg" onClick={() => openForm()}><PlusCircle className="mr-2" /> Adicionar Colaborador</Button>
      </div>

      <div className="space-y-10">
          <div>
            <h2 className="text-xl font-semibold mb-4 border-b pb-2">Administradores</h2>
            <div className="space-y-3">{admins.map(user => <UserCard key={user.id} user={user} />)}</div>
          </div>
          <div>
            <h2 className="text-xl font-semibold mb-4 border-b pb-2">Chefes de Serviço</h2>
            <div className="space-y-6">
              {serviceChiefs.map(chief => (
                <div key={chief.id} className="space-y-3">
                  <UserCard user={chief} />
                   <div className="pl-10 space-y-3 border-l-2 border-dashed ml-6">
                     <h3 className="pl-4 text-sm font-semibold text-muted-foreground -ml-1">Gestores Vinculados:</h3>
                      {managers.length > 0 ? (
                        managers.map(manager => <UserCard key={manager.id} user={manager} />)
                      ) : (
                        <p className="pl-4 text-sm text-muted-foreground">Nenhum gestor encontrado.</p>
                      )}
                   </div>
                </div>
              ))}
            </div>
          </div>
      </div>
      
       <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{userToEdit ? 'Editar Colaborador' : 'Adicionar Colaborador'}</DialogTitle>
            <DialogDescription>{userToEdit ? 'Atualize as informações abaixo.' : 'Preencha os dados do novo colaborador.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="flex flex-col items-center gap-4">
                  <div className="relative group">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={avatarPreview} alt={userToEdit?.name || 'Novo usuário'} />
                        <AvatarFallback className="text-3xl">{(userToEdit?.name.charAt(0) || '?').toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute inset-0 bg-black/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 rounded-full transition-opacity">
                      <Upload className="h-8 w-8"/>
                    </button>
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/png, image/jpeg, image/gif"
                    onChange={handleAvatarChange}
                  />
                  <Controller
                    name="avatarUrl"
                    control={control}
                    render={({ field }) => <input type="hidden" {...field} />}
                  />
              </div>

              <div className="space-y-2">
                  <Label htmlFor="name">Nome Completo</Label>
                  <Input id="name" {...register('name')} />
                  {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
              </div>
               <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register('email')} />
                  {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="role">Cargo</Label>
                    <Controller
                        name="role"
                        control={control}
                        render={({ field }) => (
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <SelectTrigger id="role"><SelectValue placeholder="Selecione o cargo" /></SelectTrigger>
                                <SelectContent>
                                    {roleHierarchy.map(role => <SelectItem key={role} value={role}>{role}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        )}
                    />
                    {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
                </div>
                {selectedRole === 'Chefe de Serviço' && (
                    <div className="space-y-2">
                        <Label htmlFor="section">Seção</Label>
                        <Input id="section" {...register('section')} />
                        {errors.section && <p className="text-sm text-destructive">{errors.section.message}</p>}
                    </div>
                )}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
                <Button type="submit">Salvar</Button>
              </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
