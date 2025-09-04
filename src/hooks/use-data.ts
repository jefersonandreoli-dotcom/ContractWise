'use client';

import { useState, useEffect, useCallback } from 'react';
import { Contract, ServiceOrder, Measurement, MeasurementBulletin, User } from '@/lib/types';
import { 
  contracts as initialContracts,
  serviceOrders as initialServiceOrders,
  measurements as initialMeasurements,
  bulletins as initialBulletins,
  users as initialUsers,
} from '@/lib/data';
import { create } from 'zustand';
import { useToast } from './use-toast';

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

const DATA_VERSION = 2; // Increment this to force-reset data on next load

// --- Zustand Store ---
// We use Zustand to allow components like the Header to access state-updating functions
// without needing to be wrapped in a context provider from the root layout.
const useDataStore = create<any>((set: any, get: any) => ({
  contracts: [],
  serviceOrders: [],
  measurements: [],
  bulletins: [],
  users: [],
  
  initialize: () => {
    set({
      contracts: getInitialState<Contract>('contractwise-contracts', initialContracts, DATA_VERSION),
      serviceOrders: getInitialState<ServiceOrder>('contractwise-serviceOrders', initialServiceOrders, DATA_VERSION),
      measurements: getInitialState<Measurement>('contractwise-measurements', initialMeasurements, DATA_VERSION),
      bulletins: getInitialState<MeasurementBulletin>('contractwise-bulletins', initialBulletins, DATA_VERSION),
      users: getInitialState<User>('contractwise-users', initialUsers, DATA_VERSION),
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
          // Force a reload to ensure all components refresh with the new data
          window.location.reload();
      } else {
          throw new Error("Invalid data structure for import.");
      }
  }

}));


export function useData() {
  const { 
    contracts, 
    serviceOrders, 
    measurements, 
    bulletins, 
    users, 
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
  };

  // --------- Service Orders ---------
  const addServiceOrder = (newOrder: ServiceOrder) => {
      const updated = [newOrder, ...serviceOrders];
      updateAndPersist('serviceOrders', updated);

      // Simulate sending email
      const contract = getContractById(newOrder.contractId);
      if (contract) {
        const managerEmails = contract.managerIds
            .map(id => users.find(u => u.id === id)?.email)
            .filter(Boolean);
        
        const allEmails = [contract.officialEmail, ...managerEmails];

        toast({
          title: 'Ordem de Serviço Criada',
          description: `Email de notificação enviado para: ${allEmails.join(', ')}`,
        });
      }
  };

  const updateServiceOrder = (updatedOrder: ServiceOrder) => {
      const updated = serviceOrders.map(so => so.id === updatedOrder.id ? updatedOrder : so);
      updateAndPersist('serviceOrders', updated);
  }

  const getServiceOrdersByContract = useCallback((contractId: string) => {
    return serviceOrders.filter(so => so.contractId === contractId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [serviceOrders]);
  
  const getServiceOrderById = useCallback((osId: string) => serviceOrders.find(so => so.id === osId), [serviceOrders]);

  // --------- Measurements ---------
  const addMeasurement = (newMeasurement: Measurement) => {
      const updated = [...measurements, newMeasurement];
      updateAndPersist('measurements', updated);
  }

  const updateMeasurement = (updatedMeasurement: Measurement) => {
      const updated = measurements.map(m => m.id === updatedMeasurement.id ? updatedMeasurement : m);
      updateAndPersist('measurements', updated);
  }
  
  const getMeasurementsByContract = useCallback((contractId: string) => {
      const contractServiceOrderIds = new Set(getServiceOrdersByContract(contractId).map(so => so.id));
      return measurements.filter(m => contractServiceOrderIds.has(m.serviceOrderId));
  }, [measurements, getServiceOrdersByContract]);

  // --------- Bulletins ---------
   const addBulletin = (newBulletin: MeasurementBulletin) => {
    const updated = [newBulletin, ...bulletins];
    updateAndPersist('bulletins', updated);
  };

  const getBulletinsByContract = useCallback((contractId: string) => {
    return bulletins.filter(b => b.contractId === contractId).sort((a, b) => parseInt(b.id.split('-')[1]) - parseInt(a.id.split('-')[1]));
  }, [bulletins]);


  return {
    // State
    contracts,
    serviceOrders,
    measurements,
    bulletins,
    users,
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
    getServiceOrdersByContract,
    getServiceOrderById,
    addMeasurement,
    updateMeasurement,
    getMeasurementsByContract,
    addBulletin,
    getBulletinsByContract,
    importData,
    // Expose Zustand's getState for the export function in the header
    getState: useDataStore.getState,
  };
}

// Add static getState to useData hook for easier access from header
useData.getState = useDataStore.getState;
