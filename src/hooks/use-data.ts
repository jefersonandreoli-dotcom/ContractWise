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

// --- Generic LocalStorage Initializer ---
const createStorageHook = <T>(key: string, initialData: T[], version?: number) => {
  try {
    if (typeof window !== 'undefined') {
      const storedValue = localStorage.getItem(key);
      const storedVersion = localStorage.getItem(`${key}-version`);
      
      // If version is provided and doesn't match, force re-initialization
      if (version && String(version) !== storedVersion) {
         localStorage.setItem(key, JSON.stringify(initialData));
         localStorage.setItem(`${key}-version`, String(version));
         return initialData;
      }
      
      if (!storedValue) {
        localStorage.setItem(key, JSON.stringify(initialData));
        if (version) {
           localStorage.setItem(`${key}-version`, String(version));
        }
        return initialData;
      }
      return JSON.parse(storedValue);
    }
  } catch (error) {
    console.error(`Error with localStorage for key "${key}":`, error);
  }
  return initialData;
};

const DATA_VERSION = 2; // Increment this to force-reset data on next load

export function useData() {
  // --- Main State ---
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [bulletins, setBulletins] = useState<MeasurementBulletin[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Initialization ---
  useEffect(() => {
    // Initialize all data from localStorage or initial data files
    setContracts(createStorageHook<Contract>('contractwise-contracts', initialContracts, DATA_VERSION));
    setServiceOrders(createStorageHook<ServiceOrder>('contractwise-serviceOrders', initialServiceOrders, DATA_VERSION));
    setMeasurements(createStorageHook<Measurement>('contractwise-measurements', initialMeasurements, DATA_VERSION));
    setBulletins(createStorageHook<MeasurementBulletin>('contractwise-bulletins', initialBulletins, DATA_VERSION));
    const allUsers = createStorageHook<User>('contractwise-users', initialUsers, DATA_VERSION)
    setUsers(allUsers);
    
    // Set the initial current user
    const storedUserId = localStorage.getItem('contractwise-currentUser');
    const userToSet = allUsers.find(u => u.id === storedUserId) || allUsers.find(u => u.role === 'ADM') || allUsers[0];
    setCurrentUser(userToSet);

    setLoading(false);
  }, []);
  
  // --- LocalStorage Updater ---
  const updateLocalStorage = <T>(key: string, data: T[]) => {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(key, JSON.stringify(data));
        }
      } catch (error) {
        console.error(`Failed to save to localStorage for key ${key}`, error);
      }
  }
  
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
    setUsers(updated);
    updateLocalStorage('contractwise-users', updated);
  };
  
  const updateUser = (updatedUser: User) => {
    const updated = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    setUsers(updated);
    updateLocalStorage('contractwise-users', updated);
  };

  const deleteUser = (userId: string) => {
    const updated = users.filter(u => u.id !== userId);
    setUsers(updated);
    updateLocalStorage('contractwise-users', updated);
  };


  // --------- Contracts ---------
  const addContract = (newContract: Contract) => {
    const updated = [newContract, ...contracts];
    setContracts(updated);
    updateLocalStorage('contractwise-contracts', updated);
  };
  
  const updateContract = (updatedContract: Contract) => {
    const updated = contracts.map(c => c.id === updatedContract.id ? updatedContract : c);
    setContracts(updated);
    updateLocalStorage('contractwise-contracts', updated);
  };

  const getContractById = useCallback((id: string) => contracts.find(c => c.id === id), [contracts]);

  const deleteContract = (contractId: string) => {
    // Find all related data first
    const osToDelete = serviceOrders.filter(so => so.contractId === contractId);
    const osIdsToDelete = new Set(osToDelete.map(os => os.id));
    
    // Filter out all related data
    const remainingContracts = contracts.filter(c => c.id !== contractId);
    const remainingServiceOrders = serviceOrders.filter(so => so.contractId !== contractId);
    const remainingMeasurements = measurements.filter(m => !osIdsToDelete.has(m.serviceOrderId));
    const remainingBulletins = bulletins.filter(b => b.contractId !== contractId);

    // Update state
    setContracts(remainingContracts);
    setServiceOrders(remainingServiceOrders);
    setMeasurements(remainingMeasurements);
    setBulletins(remainingBulletins);

    // Update localStorage
    updateLocalStorage('contractwise-contracts', remainingContracts);
    updateLocalStorage('contractwise-serviceOrders', remainingServiceOrders);
    updateLocalStorage('contractwise-measurements', remainingMeasurements);
    updateLocalStorage('contractwise-bulletins', remainingBulletins);
  };


  // --------- Service Orders ---------
  const addServiceOrder = (newOrder: ServiceOrder) => {
      const updated = [newOrder, ...serviceOrders];
      setServiceOrders(updated);
      updateLocalStorage('contractwise-serviceOrders', updated);
  };

  const updateServiceOrder = (updatedOrder: ServiceOrder) => {
      const updated = serviceOrders.map(so => so.id === updatedOrder.id ? updatedOrder : so);
      setServiceOrders(updated);
      updateLocalStorage('contractwise-serviceOrders', updated);
  }

  const getServiceOrdersByContract = useCallback((contractId: string) => {
    return serviceOrders.filter(so => so.contractId === contractId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [serviceOrders]);
  
  const getServiceOrderById = useCallback((osId: string) => serviceOrders.find(so => so.id === osId), [serviceOrders]);

  // --------- Measurements ---------
  const addMeasurement = (newMeasurement: Measurement) => {
      const updated = [...measurements, newMeasurement];
      setMeasurements(updated);
      updateLocalStorage('contractwise-measurements', updated);
  }

  const updateMeasurement = (updatedMeasurement: Measurement) => {
      const updated = measurements.map(m => m.id === updatedMeasurement.id ? updatedMeasurement : m);
      setMeasurements(updated);
      updateLocalStorage('contractwise-measurements', updated);
  }
  
  const getMeasurementsByContract = useCallback((contractId: string) => {
      const contractServiceOrderIds = new Set(getServiceOrdersByContract(contractId).map(so => so.id));
      return measurements.filter(m => contractServiceOrderIds.has(m.serviceOrderId));
  }, [measurements, getServiceOrdersByContract]);

  // --------- Bulletins ---------
   const addBulletin = (newBulletin: MeasurementBulletin) => {
    const updated = [newBulletin, ...bulletins];
    setBulletins(updated);
    updateLocalStorage('contractwise-bulletins', updated);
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
    getBulletinsByContract
  };
}
