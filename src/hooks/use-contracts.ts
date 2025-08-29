'use client';

import { useState, useEffect } from 'react';
import { Contract } from '@/lib/types';
import { contracts as initialContracts } from '@/lib/data';

const CONTRACTS_STORAGE_KEY = 'contractwise-contracts';

export function useContracts() {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const storedContracts = localStorage.getItem(CONTRACTS_STORAGE_KEY);
      if (storedContracts) {
        setContracts(JSON.parse(storedContracts));
      } else {
        // Se não houver nada no localStorage, inicializa com os dados mockados
        setContracts(initialContracts);
        localStorage.setItem(CONTRACTS_STORAGE_KEY, JSON.stringify(initialContracts));
      }
    } catch (error) {
      console.error("Failed to access localStorage or parse contracts", error);
      // Em caso de erro (ex: SSR, localStorage desabilitado), usa os dados iniciais
      setContracts(initialContracts);
    } finally {
        setLoading(false);
    }
  }, []);

  const addContract = (newContract: Contract) => {
    const updatedContracts = [newContract, ...contracts];
    setContracts(updatedContracts);
    try {
        localStorage.setItem(CONTRACTS_STORAGE_KEY, JSON.stringify(updatedContracts));
    } catch (error) {
        console.error("Failed to save new contract to localStorage", error);
    }
  };

  const getContractById = (id: string): Contract | undefined => {
    return contracts.find(c => c.id === id);
  }

  return { contracts, addContract, getContractById, loading };
}
