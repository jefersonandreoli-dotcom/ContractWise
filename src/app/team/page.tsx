'use client';

import { useMemo } from 'react';
import { useData } from '@/hooks/use-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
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


const roleHierarchy: UserRole[] = ['ADM', 'Chefe de Serviço', 'Gestor'];
const roleColors: Record<UserRole, string> = {
  ADM: 'bg-red-100 text-red-800 border-red-200',
  'Chefe de Serviço': 'bg-purple-100 text-purple-800 border-purple-200',
  Gestor: 'bg-blue-100 text-blue-800 border-blue-200',
};


const UserCard = ({ user }: { user: User }) => (
  <Card className="w-full">
    <CardHeader className="flex flex-row items-center justify-between p-4">
       <div className="flex items-center gap-4">
         <Avatar>
           <AvatarImage src={user.avatarUrl} alt={user.name} />
           <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
         </Avatar>
         <div>
           <CardTitle className="text-base">{user.name}</CardTitle>
           <CardDescription>{user.email}</CardDescription>
         </div>
       </div>
       <div className="flex items-center gap-2">
         <Badge variant="outline" className={roleColors[user.role]}>{user.role}</Badge>
          <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></Button>
            </AlertDialogTrigger>
             <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                    <AlertDialogDescription>
                        Tem certeza que deseja excluir o colaborador {user.name}? Esta ação não pode ser desfeita.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
       </div>
    </CardHeader>
  </Card>
);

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
  const { users, currentUser, loading } = useData();

  const serviceChiefs = useMemo(() => {
    return users.filter(u => u.role === 'Chefe de Serviço');
  }, [users]);
  
  const managers = useMemo(() => {
    return users.filter(u => u.role === 'Gestor');
  }, [users]);
  
  const admins = useMemo(() => {
    return users.filter(u => u.role === 'ADM');
  }, [users]);

  // For this initial structure, we assume managers report to all service chiefs for simplicity.
  // A real implementation would require a `managerOf` or `reportsTo` field in the User model.

  if (loading) {
    return <TeamPageLoader />;
  }

  if (currentUser?.role !== 'ADM') {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Acesso Negado</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Você não tem permissão para visualizar esta página.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-10">
       <div className="flex justify-between items-center mb-8">
        <div>
           <h1 className="text-3xl font-bold tracking-tight">Gestão de Colaboradores</h1>
           <p className="text-muted-foreground">Visualize e gerencie a hierarquia da sua equipe.</p>
        </div>
        <Button size="lg"><PlusCircle className="mr-2" /> Adicionar Colaborador</Button>
      </div>

      <div className="space-y-10">
          <div>
            <h2 className="text-xl font-semibold mb-4 border-b pb-2">Administradores</h2>
            <div className="space-y-3">
              {admins.map(user => <UserCard key={user.id} user={user} />)}
            </div>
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
    </div>
  );
}
