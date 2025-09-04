'use client';

import Link from 'next/link';
import {
  Home,
  User,
  Settings,
  LogOut,
  ChevronDown,
  Shield,
  Users,
  FileText,
  TrendingUp,
  Upload,
  Download,
  ClipboardCheck,
} from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useData } from '@/hooks/use-data';
import { useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function Header() {
  const { currentUser, users, setCurrentUserId, importData } = useData();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = currentUser?.role === 'ADM';

  const handleExport = () => {
    const data = {
      users: useData.getState().users,
      contracts: useData.getState().contracts,
      serviceOrders: useData.getState().serviceOrders,
      measurements: useData.getState().measurements,
      bulletins: useData.getState().bulletins,
      imsReports: useData.getState().imsReports,
      imsTemplates: useData.getState().imsTemplates,
    };
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(data, null, 2)
    )}`;
    const link = document.createElement("a");
    link.href = jsonString;
    link.download = "contractwise-data.json";
    link.click();
    toast({ title: 'Dados Exportados', description: 'O arquivo JSON foi salvo com sucesso.' });
  };
  
  const handleImportClick = () => {
    fileInputRef.current?.click();
  }

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') {
          throw new Error('Formato de arquivo inválido.');
        }
        const parsedData = JSON.parse(text);
        importData(parsedData);
        toast({ title: 'Dados Importados', description: 'Os dados foram carregados com sucesso.' });
      } catch (error) {
        toast({ variant: 'destructive', title: 'Erro na Importação', description: 'O arquivo JSON é inválido ou está corrompido.' });
        console.error("Failed to import data:", error);
      } finally {
        // Reset file input to allow importing the same file again
        if(fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsText(file);
  };


  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept=".json"
        onChange={handleFileImport}
      />
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <div className="mr-4 flex items-center gap-2">
          <Link href="/" className="flex items-center">
             <Button variant="ghost" size="icon" aria-label="Página Inicial">
               <Home className="h-5 w-5 text-primary" />
             </Button>
          </Link>
           <Link href="/contracts" className="flex items-center">
             <Button variant="ghost" size="icon" aria-label="Contratos">
                <FileText className="h-5 w-5" />
             </Button>
          </Link>
          <Link href="/performance" className="flex items-center">
             <Button variant="ghost" size="icon" aria-label="Desempenho Físico-Financeiro">
                <TrendingUp className="h-5 w-5" />
             </Button>
          </Link>
          {isAdmin && (
            <>
             <Link href="/team" className="flex items-center">
               <Button variant="ghost" size="icon" aria-label="Gestão de Colaboradores">
                  <Users className="h-5 w-5" />
               </Button>
             </Link>
             <Link href="/ims/templates" className="flex items-center">
               <Button variant="ghost" size="icon" aria-label="Modelos de IMS">
                  <ClipboardCheck className="h-5 w-5" />
               </Button>
            </Link>
            </>
          )}
        </div>
        <div className="flex flex-1 items-center justify-end space-x-2">
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
               <Button variant="outline">
                  <Shield className="mr-2 h-4 w-4" />
                  {currentUser?.role || 'Selecionar Perfil'}
                  <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end">
              <DropdownMenuLabel>Trocar de Perfil</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={currentUser?.id} onValueChange={setCurrentUserId}>
                {users.map(user => (
                   <DropdownMenuRadioItem key={user.id} value={user.id}>
                     {user.name} ({user.role})
                   </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>


          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={currentUser?.avatarUrl} alt={currentUser?.name || ""} />
                  <AvatarFallback>{currentUser?.name.charAt(0)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{currentUser?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {currentUser?.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem>
                  <User className="mr-2 h-4 w-4" />
                  <span>Perfil</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Configurações</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
               <DropdownMenuSeparator />
               <DropdownMenuGroup>
                <DropdownMenuItem onClick={handleImportClick}>
                  <Upload className="mr-2 h-4 w-4" />
                  <span>Importar Dados</span>
                </DropdownMenuItem>
                 <DropdownMenuItem onClick={handleExport}>
                  <Download className="mr-2 h-4 w-4" />
                  <span>Exportar Dados</span>
                </DropdownMenuItem>
               </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sair</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
