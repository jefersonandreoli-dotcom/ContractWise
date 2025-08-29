'use client';

import { useState, useEffect } from 'react';
import { Contract } from '@/lib/types';
import { contracts as initialContracts } from '@/lib/data';

const CONTRACTS_STORAGE_KEY = 'contractwise-contracts';

// This function now handles the initialization logic.
const getInitialContracts = (): Contract[] => {
  // This code only runs on the client.
  try {
    const storedContracts = localStorage.getItem(CONTRACTS_STORAGE_KEY);
    // If there are stored contracts, parse and return them.
    if (storedContracts) {
      return JSON.parse(storedContracts);
    } else {
      // If no contracts are stored, initialize localStorage with the empty list from data.ts
      localStorage.setItem(CONTRACTS_STORAGE_KEY, JSON.stringify(initialContracts));
      return initialContracts;
    }
  } catch (error) {
    console.error("Failed to access localStorage. Using initial data as fallback.", error);
    // Fallback to the initial data if localStorage is unavailable.
    return initialContracts;
  }
};


export function useContracts() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // We now call our initialization function.
    // This happens only on the client-side, avoiding SSR issues.
    setContracts(getInitialContracts());
    setLoading(false);
  }, []);

  const addContract = (newContract: Contract) => {
    // We update the state first for immediate UI feedback.
    const updatedContracts = [newContract, ...contracts];
    setContracts(updatedContracts);
    
    // Then, we persist the changes to localStorage.
    try {
        localStorage.setItem(CONTRACTS_STORAGE_KEY, JSON.stringify(updatedContracts));
    } catch (error) {
        console.error("Failed to save new contract to localStorage", error);
        // Here you might want to add some user feedback, e.g., a toast notification.
    }
  };

  const getContractById = (id: string): Contract | undefined => {
    // This function doesn't need to change.
    return contracts.find(c => c.id === id);
  }

  return { contracts, addContract, getContractById, loading };
}
