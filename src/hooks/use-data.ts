'use client';

import { useState, useEffect, useCallback } from 'react';
import { Contract, ServiceOrder, Measurement, MeasurementBulletin } from '@/lib/types';
import { 
  contracts as initialContracts,
  serviceOrders as initialServiceOrders,
  measurements as initialMeasurements,
  bulletins as initialBulletins
} from '@/lib/data';

const createStorageHook = <T>(key: string, initialData: T[]) => {
  try {
    if (typeof window !== 'undefined') {
      const storedValue = localStorage.getItem(key);
      if (!storedValue) {
        localStorage.setItem(key, JSON.stringify(initialData));
        return initialData;
      }
      return JSON.parse(storedValue);
    }
  } catch (error) {
    console.error(`Error with localStorage for key "${key}":`, error);
  }
  return initialData;
};

export function useData() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [bulletins, setBulletins] = useState<MeasurementBulletin[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setContracts(createStorageHook<Contract>('contractwise-contracts', initialContracts));
    setServiceOrders(createStorageHook<ServiceOrder>('contractwise-serviceOrders', initialServiceOrders));
    setMeasurements(createStorageHook<Measurement>('contractwise-measurements', initialMeasurements));
    setBulletins(createStorageHook<MeasurementBulletin>('contractwise-bulletins', initialBulletins));
    setLoading(false);
  }, []);
  
  const updateLocalStorage = <T>(key: string, data: T[]) => {
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch (error) {
        console.error(`Failed to save to localStorage for key ${key}`, error);
      }
  }
  
  // --------- Contracts ---------
  const addContract = (newContract: Contract) => {
    const updated = [newContract, ...contracts];
    setContracts(updated);
    updateLocalStorage('contractwise-contracts', updated);
  };
  
  const getContractById = useCallback((id: string) => contracts.find(c => c.id === id), [contracts]);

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

  const getServiceOrdersByContract = useCallback((contractId: string) => serviceOrders.filter(so => so.contractId === contractId), [serviceOrders]);
  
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
      const contractServiceOrderIds = getServiceOrdersByContract(contractId).map(so => so.id);
      return measurements.filter(m => contractServiceOrderIds.includes(m.serviceOrderId));
  }, [measurements, getServiceOrdersByContract]);

  // --------- Bulletins ---------
   const addBulletin = (newBulletin: MeasurementBulletin) => {
    const updated = [...bulletins, newBulletin];
    setBulletins(updated);
    updateLocalStorage('contractwise-bulletins', updated);
  };

  const getBulletinsByContract = useCallback((contractId: string) => bulletins.filter(b => b.contractId === contractId), [bulletins]);


  return {
    contracts,
    serviceOrders,
    measurements,
    bulletins,
    loading,
    addContract,
    getContractById,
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
