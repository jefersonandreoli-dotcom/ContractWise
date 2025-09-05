'use client';

import { useState, useEffect, useCallback } from 'react';
import { Contract, ServiceOrder, Measurement, MeasurementBulletin, User, IMSReport, ImsTemplate, IMSQuestion } from '@/lib/types';
import { 
  contracts as initialContracts,
  serviceOrders as initialServiceOrders,
  measurements as initialMeasurements,
  bulletins as initialBulletins,
  users as initialUsers,
  imsReports as initialImsReports,
  imsTemplates as initialImsTemplates,
} from '@/lib/data';
import { create } from 'zustand';
import { useToast } from './use-toast';
import { z } from 'zod';
import { sendEmail } from '@/ai/services/emailService';


// --- Generic LocalStorage Initializer ---
const getInitialState = <T>(key: string, initialData: T[], version?: number): T[] => {
  try {
    if (typeof window !== 'undefined') {
      const storedValue = localStorage.getItem(key);
      const storedVersion = localStorage.getItem(`${key}-version`);
      
      if (version && String(version) !== storedVersion) {
         localStorage.setItem(key, JSON.stringify(initialData));
         localStorage.setItem(`${key}-version`, String(version));
         return initialData;
      }
      
      if (storedValue) {
        return JSON.parse(storedValue);
      }
    }
  } catch (error) {
    console.error(`Error with localStorage for key "${key}":`, error);
  }
  // Fallback if window is not defined or if there's an error
  return initialData;
};

const DATA_VERSION = 3; // Increment this to force-reset data on next load

// --- Zustand Store ---
// We use Zustand to allow components like the Header to access state-updating functions
// without needing to be wrapped in a context provider from the root layout.
const useDataStore = create<any>((set: any, get: any) => ({
  contracts: [],
  serviceOrders: [],
  measurements: [],
  bulletins: [],
  users: [],
  imsReports: [],
  imsTemplates: [],
  
  initialize: () => {
    set({
      contracts: getInitialState<Contract>('contractwise-contracts', initialContracts, DATA_VERSION),
      serviceOrders: getInitialState<ServiceOrder>('contractwise-serviceOrders', initialServiceOrders, DATA_VERSION),
      measurements: getInitialState<Measurement>('contractwise-measurements', initialMeasurements, DATA_VERSION),
      bulletins: getInitialState<MeasurementBulletin>('contractwise-bulletins', initialBulletins, DATA_VERSION),
      users: getInitialState<User>('contractwise-users', initialUsers, DATA_VERSION),
      imsReports: getInitialState<IMSReport>('contractwise-imsReports', initialImsReports, DATA_VERSION),
      imsTemplates: getInitialState<ImsTemplate>('contractwise-imsTemplates', initialImsTemplates, DATA_VERSION),
    });
  },

  updateAndPersist: (key: string, data: any) => {
    set({ [key]: data });
    try {
      if(typeof window !== 'undefined') {
        localStorage.setItem(`contractwise-${key}`, JSON.stringify(data));
      }
    } catch (e) {
      console.error(`Failed to save to localStorage for key ${key}`, e);
    }
  },

  importData: (data: any) => {
      // Basic validation
      if (data && data.users && data.contracts && data.serviceOrders && data.measurements && data.bulletins) {
          get().updateAndPersist('users', data.users);
          get().updateAndPersist('contracts', data.contracts);
          get().updateAndPersist('serviceOrders', data.serviceOrders);
          get().updateAndPersist('measurements', data.measurements);
          get().updateAndPersist('bulletins', data.bulletins);
          get().updateAndPersist('imsReports', data.imsReports || []);
          get().updateAndPersist('imsTemplates', data.imsTemplates || []);
          // Force a reload to ensure all components refresh with the new data
          window.location.reload();
      } else {
          throw new Error("Invalid data structure for import.");
      }
  }

}));

// Define schema here as it cannot be in a 'use server' file that exports non-functions
const EmailInputSchema = z.object({
  to: z.string().email().describe('The recipient email address.'),
  subject: z.string().describe('The subject of the email.'),
  body: z.string().describe('The HTML body of the email.'),
});
type EmailInput = z.infer<typeof EmailInputSchema>;


export function useData() {
  const { 
    contracts, 
    serviceOrders, 
    measurements, 
    bulletins, 
    users, 
    imsReports,
    imsTemplates,
    initialize, 
    updateAndPersist,
    importData
  } = useDataStore();
  
  const { toast } = useToast();

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Initialization ---
  useEffect(() => {
    initialize();
    setLoading(false);
  }, [initialize]);
  
  useEffect(() => {
     if (!loading && users.length > 0) {
      const storedUserId = localStorage.getItem('contractwise-currentUser');
      const userToSet = users.find(u => u.id === storedUserId) || users.find(u => u.role === 'ADM') || users[0];
      setCurrentUser(userToSet);
    }
  }, [loading, users]);

  // --- User Management ---
  const setCurrentUserId = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setCurrentUser(user);
      localStorage.setItem('contractwise-currentUser', userId);
    }
  };

  const addUser = (newUser: User) => {
    const updated = [newUser, ...users];
    updateAndPersist('users', updated);
  };
  
  const updateUser = (updatedUser: User) => {
    const updated = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    updateAndPersist('users', updated);
  };

  const deleteUser = (userId: string) => {
    const updated = users.filter(u => u.id !== userId);
    updateAndPersist('users', updated);
  };

  // --------- Contracts ---------
  const addContract = (newContract: Contract) => {
    const updated = [newContract, ...contracts];
    updateAndPersist('contracts', updated);
  };
  
  const updateContract = (updatedContract: Contract) => {
    const updated = contracts.map(c => c.id === updatedContract.id ? updatedContract : c);
    updateAndPersist('contracts', updated);
  };

  const getContractById = useCallback((id: string) => contracts.find(c => c.id === id), [contracts]);

  const deleteContract = (contractId: string) => {
    const osToDelete = serviceOrders.filter(so => so.contractId === contractId);
    const osIdsToDelete = new Set(osToDelete.map(os => os.id));
    
    updateAndPersist('contracts', contracts.filter(c => c.id !== contractId));
    updateAndPersist('serviceOrders', serviceOrders.filter(so => so.contractId !== contractId));
    updateAndPersist('measurements', measurements.filter(m => !osIdsToDelete.has(m.serviceOrderId)));
    updateAndPersist('bulletins', bulletins.filter(b => b.contractId !== contractId));
    updateAndPersist('imsReports', imsReports.filter((r: IMSReport) => r.contractId !== contractId));
  };

  // --------- Service Orders ---------
  const addServiceOrder = async (newOrder: ServiceOrder) => {
      const updated = [newOrder, ...serviceOrders];
      updateAndPersist('serviceOrders', updated);

      toast({
        title: 'Ordem de Serviço Criada',
        description: `A OS "${newOrder.title}" foi registrada com sucesso.`,
      });

      // --- Send Email Notifications ---
      const contract = getContractById(newOrder.contractId);
      if (contract) {
        const managerEmails = contract.managerIds
            .map(id => users.find(u => u.id === id)?.email)
            .filter((email): email is string => !!email);
        
        const recipients: string[] = [];
        if (contract.officialEmail) {
          recipients.push(contract.officialEmail);
        }
        recipients.push(...managerEmails);
        
        const uniqueRecipients = [...new Set(recipients)]; // Ensure unique emails

        if (uniqueRecipients.length > 0) {
            const subject = `Nova Ordem de Serviço Criada: ${newOrder.title} (${newOrder.id})`;
            const body = `
              <p>Uma nova Ordem de Serviço foi criada para o contrato <strong>${contract.title}</strong>.</p>
              <p><strong>OS:</strong> ${newOrder.id} - ${newOrder.title}</p>
              <p><strong>Descrição:</strong> ${newOrder.description || 'N/A'}</p>
              <p>Por favor, acesse o sistema para mais detalhes.</p>
            `;

            const emailPromises = uniqueRecipients.map(email => 
              sendEmail({ to: email, subject, body })
            );

            try {
              await Promise.all(emailPromises);
              console.log(`Email notifications sent to ${uniqueRecipients.join(', ')}`);
              toast({
                title: 'Notificações Enviadas',
                description: `Emails de notificação enviados para ${uniqueRecipients.length} destinatário(s).`,
              });
            } catch (error) {
               console.error(`Failed to send one or more emails`, error);
               toast({
                variant: 'destructive',
                title: 'Falha no Envio de Email',
                description: 'Não foi possível enviar as notificações por email.',
              });
            }
        }
      }
  };

  const updateServiceOrder = (updatedOrder: ServiceOrder) => {
      const updated = serviceOrders.map(so => so.id === updatedOrder.id ? updatedOrder : so);
      updateAndPersist('serviceOrders', updated);
  }

  const deleteServiceOrder = (osId: string) => {
    // Also delete associated measurements
    const updatedMeasurements = measurements.filter(m => m.serviceOrderId !== osId);
    updateAndPersist('measurements', updatedMeasurements);

    const updatedServiceOrders = serviceOrders.filter(so => so.id !== osId);
    updateAndPersist('serviceOrders', updatedServiceOrders);
  };

  const getServiceOrdersByContract = useCallback((contractId: string) => {
    return serviceOrders.filter(so => so.contractId === contractId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [serviceOrders]);
  
  const getServiceOrderById = useCallback((osId: string) => serviceOrders.find(so => so.id === osId), [serviceOrders]);

  // --------- Measurements ---------
  const saveMeasurementsBatch = (measurementsToSave: Measurement[]) => {
    // Create a mutable copy of the current measurements
    let updatedMeasurements = [...measurements];

    measurementsToSave.forEach(m => {
        // Check if the measurement already exists in the original list by its permanent ID.
        const existingIndex = updatedMeasurements.findIndex(existing => existing.id === m.id);

        if (existingIndex > -1) {
            // It's an update
            updatedMeasurements[existingIndex] = m;
        } else {
            // It's a new measurement
            updatedMeasurements.push(m);
        }
    });

    updateAndPersist('measurements', updatedMeasurements);
  };

  
  const getMeasurementsByContract = useCallback((contractId: string) => {
      const contractServiceOrderIds = new Set(getServiceOrdersByContract(contractId).map(so => so.id));
      return measurements.filter(m => contractServiceOrderIds.has(m.serviceOrderId));
  }, [measurements, getServiceOrdersByContract]);

  // --------- Bulletins ---------
   const addBulletin = (newBulletin: MeasurementBulletin) => {
    const updated = [newBulletin, ...bulletins];
    updateAndPersist('bulletins', updated);
    return newBulletin;
  };

  const getBulletinsByContract = useCallback((contractId: string) => {
    return bulletins.filter(b => b.contractId === contractId).sort((a, b) => parseInt(b.id.split('-')[1]) - parseInt(a.id.split('-')[1]));
  }, [bulletins]);

  const getBulletinById = useCallback((id: string) => bulletins.find(b => b.id === id), [bulletins]);


  // --------- IMS ---------
  const getImsTemplateById = useCallback((id?: string) => imsTemplates.find(t => t.id === id), [imsTemplates]);

  const addImsReport = (newReport: IMSReport) => {
    const updated = [newReport, ...imsReports];
    updateAndPersist('imsReports', updated);
  }

  const addImsTemplate = (newTemplate: ImsTemplate) => {
      const updated = [newTemplate, ...imsTemplates];
      updateAndPersist('imsTemplates', updated);
  };
  
  const updateImsTemplate = (updatedTemplate: ImsTemplate) => {
      const updated = imsTemplates.map(t => t.id === updatedTemplate.id ? updatedTemplate : t);
      updateAndPersist('imsTemplates', updated);
  };

  const deleteImsTemplate = (templateId: string) => {
      const updated = imsTemplates.filter(t => t.id !== templateId);
      updateAndPersist('imsTemplates', updated);
      // Also update contracts that might have been using this template
      const updatedContracts = contracts.map(c => {
          if (c.imsTemplateId === templateId) {
              return { ...c, imsTemplateId: undefined };
          }
          return c;
      });
      updateAndPersist('contracts', updatedContracts);
  };


  return {
    // State
    contracts,
    serviceOrders,
    measurements,
    bulletins,
    users,
    imsReports,
    imsTemplates,
    currentUser,
    loading,

    // Setters & Actions
    setCurrentUserId,
    addUser,
    updateUser,
    deleteUser,
    addContract,
    getContractById,
    updateContract,
    deleteContract,
    addServiceOrder,
    updateServiceOrder,
    deleteServiceOrder,
    getServiceOrdersByContract,
    getServiceOrderById,
    saveMeasurementsBatch, // Expose the new batch function
    getMeasurementsByContract,
    addBulletin,
    getBulletinsByContract,
    getBulletinById,
    addImsReport,
    importData,
    getImsTemplateById,
    addImsTemplate,
    updateImsTemplate,
    deleteImsTemplate,
    // Expose Zustand's getState for the export function in the header
    getState: useDataStore.getState,
  };
}

// Add static getState to useData hook for easier access from header
useData.getState = useDataStore.getState;
