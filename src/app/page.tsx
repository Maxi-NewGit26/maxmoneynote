'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { AuthScreen } from '@/components/AuthScreen';
import { Layout } from '@/components/Layout';
import { DashboardView } from '@/components/views/DashboardView';
import { TransactionsView } from '@/components/views/TransactionsView';
import { WalletsView } from '@/components/views/WalletsView';
import { CategoriesView } from '@/components/views/CategoriesView';
import { BudgetsView } from '@/components/views/BudgetsView';
import { SavingGoalsView } from '@/components/views/SavingGoalsView';
import { ReportsView } from '@/components/views/ReportsView';
import { CalendarView } from '@/components/views/CalendarView';
import { RecurringView } from '@/components/views/RecurringView';
import { SettingsView } from '@/components/views/SettingsView';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const { user, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="relative flex items-center justify-center">
          <Loader2 className="w-10 h-10 text-brand-500 animate-spin shrink-0" />
          <div className="absolute w-14 h-14 bg-brand-500/10 rounded-full animate-ping" />
        </div>
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 animate-pulse tracking-wide uppercase">
          กำลังเตรียมความพร้อมของข้อมูล...
        </p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <Layout>
      {({ activeTab, setActiveTab }) => {
        switch (activeTab) {
          case 'dashboard':
            return <DashboardView setActiveTab={setActiveTab} />;
          case 'transactions':
            return <TransactionsView />;
          case 'savings':
            return <SavingGoalsView />;
          case 'reports':
            return <ReportsView />;
          case 'wallets':
            return <WalletsView />;
          case 'categories':
            return <CategoriesView />;
          case 'budgets':
            return <BudgetsView />;
          case 'calendar':
            return <CalendarView />;
          case 'recurring':
            return <RecurringView />;
          case 'settings':
            return <SettingsView />;
          default:
            return <DashboardView setActiveTab={setActiveTab} />;
        }
      }}
    </Layout>
  );
}
