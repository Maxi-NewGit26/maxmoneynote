'use client';

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, ListOrdered, PiggyBank, BarChart3, Plus, 
  Menu, X, Bell, Moon, Sun, LogOut, Wallet, Tags, 
  Target, Calendar, Sliders, Settings, CalendarDays, RefreshCw
} from 'lucide-react';
import { TransactionModal } from './TransactionModal';

interface LayoutProps {
  children: (props: { 
    activeTab: string; 
    setActiveTab: (tab: string) => void;
  }) => React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, signOutUser, theme, toggleTheme, notifications, markNotificationRead, clearAllNotifications } = useApp();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isNotifOpen, setIsNotifOpen] = useState<boolean>(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState<boolean>(false);

  const unreadNotifCount = notifications.filter(n => !n.isRead).length;

  const mainTabs = [
    { id: 'dashboard', label: 'หน้าแรก', icon: LayoutDashboard },
    { id: 'transactions', label: 'ประวัติ', icon: ListOrdered },
    { id: 'savings', label: 'เป้าหมายออม', icon: PiggyBank },
    { id: 'reports', label: 'รายงาน', icon: BarChart3 },
  ];

  const sideMenuTabs = [
    { id: 'wallets', label: 'กระเป๋าเงิน', icon: Wallet },
    { id: 'categories', label: 'หมวดหมู่', icon: Tags },
    { id: 'budgets', label: 'งบประมาณ', icon: Target },
    { id: 'calendar', label: 'ปฏิทินการเงิน', icon: CalendarDays },
    { id: 'recurring', label: 'รายการประจำ', icon: RefreshCw },
    { id: 'settings', label: 'ตั้งค่า', icon: Settings },
  ];

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 transition-colors duration-200 pb-20 md:pb-0 md:pl-64">
      
      {/* --- DESKTOP SIDEBAR --- */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 w-64 bg-white dark:bg-slate-900 border-r border-slate-200/60 dark:border-slate-800/80 z-30">
        <div className="h-16 flex items-center px-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-brand-500 to-brand-400 text-white flex items-center justify-center font-bold">
              M
            </div>
            <span className="font-extrabold text-xl tracking-tight">
              Max<span className="text-brand-500">Money</span>
            </span>
          </div>
        </div>

        {/* User Profile Info */}
        <div className="p-4 mx-3 my-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200/30 flex items-center space-x-3">
          {user?.photoURL ? (
            <img 
              src={user.photoURL} 
              alt="Profile" 
              className="w-10 h-10 rounded-full object-cover border-2 border-brand-500 shadow-sm"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-500 to-purple-500 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-extrabold truncate text-slate-800 dark:text-slate-200">{user?.name || 'Guest User'}</p>
            <p className="text-[10px] text-slate-450 dark:text-slate-400 truncate mt-0.5">{user?.email}</p>
          </div>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">เมนูหลัก</p>
          {mainTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-sm font-medium transition duration-150 cursor-pointer ${
                  isActive 
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <div className="my-6 border-t border-slate-100 dark:border-slate-800/80" />
          
          <p className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">จัดการการเงิน</p>
          {sideMenuTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-sm font-medium transition duration-150 cursor-pointer ${
                  isActive 
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800">
          <button 
            onClick={signOutUser}
            className="w-full flex items-center space-x-3 px-4 py-3 text-red-500 hover:bg-red-500/5 dark:hover:bg-red-500/10 rounded-2xl text-sm font-medium transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* --- MOBILE NAV DRAWER --- */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40 transition-opacity cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-y-0 left-0 w-72 bg-white dark:bg-slate-900 p-6 flex flex-col h-full animate-fade-in shadow-2xl cursor-default"
          >
            <div className="flex items-center justify-between mb-8">
              <span className="font-extrabold text-xl">
                Max<span className="text-brand-500">Money</span>
              </span>
              <button onClick={() => setIsSidebarOpen(false)} className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Info */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl mb-6 border border-slate-200/30 flex items-center space-x-3">
              {user?.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt="Profile" 
                  className="w-10 h-10 rounded-full object-cover border-2 border-brand-500 shadow-sm"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-500 to-purple-500 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                  {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{user?.name || 'Guest User'}</p>
                <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email}</p>
              </div>
            </div>

            {/* Nav list */}
            <div className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2 mb-2">เมนูจัดการอื่นๆ</p>
              {sideMenuTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-sm font-medium transition cursor-pointer ${
                      isActive 
                        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10' 
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <button 
                onClick={signOutUser}
                className="w-full flex items-center space-x-3 px-4 py-3 text-red-500 hover:bg-red-500/5 rounded-2xl text-sm font-medium transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- TOP HEADER BAR --- */}
      <header className="h-16 flex items-center justify-between px-4 md:px-8 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 sticky top-0 z-20">
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="md:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <h1 className="text-lg font-bold tracking-tight md:text-xl capitalize">
            {activeTab === 'dashboard' ? 'แดชบอร์ดภาพรวม' : 
             activeTab === 'transactions' ? 'ประวัติธุรกรรม' : 
             activeTab === 'savings' ? 'เป้าหมายการออมเงิน' : 
             activeTab === 'reports' ? 'รายงานและสถิติ' : 
             sideMenuTabs.find(t => t.id === activeTab)?.label || 'MaxMoneyNote'}
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          {/* Theme Toggle */}
          <button 
            onClick={toggleTheme}
            className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer"
            aria-label="เปลี่ยนโหมดสี"
          >
            {theme === 'light' ? <Moon className="w-4 h-4 text-slate-700" /> : <Sun className="w-4 h-4 text-yellow-400" />}
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button 
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer"
              aria-label="การแจ้งเตือน"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[9px] font-bold text-white leading-none">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {isNotifOpen && (
              <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-xl z-50 p-4 animate-scale-in">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5 mb-2.5">
                  <h3 className="font-bold text-sm">การแจ้งเตือน ({unreadNotifCount})</h3>
                  <button 
                    onClick={clearAllNotifications}
                    className="text-[11px] font-semibold text-slate-400 hover:text-brand-500"
                  >
                    ลบทั้งหมด
                  </button>
                </div>
                
                <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1 no-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      ไม่มีการแจ้งเตือนใหม่
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id} 
                        onClick={() => markNotificationRead(notif.id)}
                        className={`p-3 rounded-2xl text-xs border transition cursor-pointer ${
                          notif.isRead 
                            ? 'bg-slate-50/50 dark:bg-slate-800/20 border-slate-100 dark:border-slate-800/50 opacity-60' 
                            : 'bg-brand-50/50 border-brand-100 dark:bg-brand-950/20 dark:border-brand-900/30'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-0.5">
                          <span className="font-bold truncate pr-2">{notif.title}</span>
                          <span className="text-[9px] text-slate-400 shrink-0">
                            {new Date(notif.createdAt).toLocaleDateString('th-TH', { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{notif.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* --- MAIN PAGE CONTENT --- */}
      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
        {children({ activeTab, setActiveTab })}
      </main>

      {/* --- MOBILE BOTTOM NAV BAR --- */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/60 dark:border-slate-800/80 z-30 flex items-center justify-around px-2">
        {mainTabs.slice(0, 2).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex flex-col items-center justify-center w-14 h-full space-y-1 transition ${
                isActive ? 'text-brand-500' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}

        {/* Center ProminentFloating Button (+) */}
        <div className="relative -top-4">
          <button 
            onClick={() => setIsTxModalOpen(true)}
            className="w-14 h-14 bg-gradient-to-tr from-brand-500 to-brand-400 hover:from-brand-600 hover:to-brand-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-brand-500/30 border-4 border-slate-50 dark:border-slate-950 transition cursor-pointer hover:scale-105 active:scale-95"
            aria-label="บันทึกรายการด่วน"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {mainTabs.slice(2).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex flex-col items-center justify-center w-14 h-full space-y-1 transition ${
                isActive ? 'text-brand-500' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Add Button for Desktop (Right side floating or top right) */}
      <button 
        onClick={() => setIsTxModalOpen(true)}
        className="hidden md:flex fixed bottom-8 right-8 w-14 h-14 bg-gradient-to-tr from-brand-500 to-brand-400 hover:from-brand-600 hover:to-brand-500 text-white rounded-full items-center justify-center shadow-lg shadow-brand-500/25 transition cursor-pointer hover:scale-105 active:scale-95 z-40 border border-brand-300 dark:border-brand-600"
        aria-label="บันทึกรายการด่วน"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* --- TRANSACTION POPUP MODAL --- */}
      <TransactionModal 
        isOpen={isTxModalOpen} 
        onClose={() => setIsTxModalOpen(false)} 
      />
    </div>
  );
};
