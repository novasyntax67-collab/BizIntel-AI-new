'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import type { BusinessInputs, DashboardData } from './types';
import { getCurrencyFromLocation, type CurrencyInfo } from './currency';
import { generateDashboardFallback } from './dashboard-data';

interface DashboardContextType {
  step: 'form' | 'loading' | 'dashboard';
  setStep: (step: 'form' | 'loading' | 'dashboard') => void;
  formData: Partial<BusinessInputs>;
  setFormData: (data: Partial<BusinessInputs>) => void;
  dashboardData: DashboardData | null;
  setDashboardData: (data: DashboardData | null) => void;
  generateReport: (inputs: BusinessInputs) => Promise<void>;
  currency: CurrencyInfo;
  setCurrency: (currency: CurrencyInfo) => void;
}

const DashboardContext = createContext<DashboardContextType | null>(null);

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboard must be used within DashboardProvider');
  }
  return context;
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<'form' | 'loading' | 'dashboard'>('form');
  const [formData, setFormData] = useState<Partial<BusinessInputs>>({});
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [currency, setCurrency] = useState<CurrencyInfo>({ symbol: '$', code: 'USD', name: 'US Dollar' });

  const generateReport = async (inputs: BusinessInputs) => {
    setStep('loading');
    
    // Get currency based on location
    const detectedCurrency = getCurrencyFromLocation(inputs.location);
    setCurrency(detectedCurrency);
    
    // Simulate API call delay for realistic loading experience
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const data = generateDashboardFallback(inputs);
    setDashboardData(data);
    setStep('dashboard');
  };

  return (
    <DashboardContext.Provider
      value={{
        step,
        setStep,
        formData,
        setFormData,
        dashboardData,
        setDashboardData,
        generateReport,
        currency,
        setCurrency,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}
