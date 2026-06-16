'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Plus, Target, DollarSign, Calendar, Sparkles, AlertCircle, X, Trash2, Edit } from 'lucide-react';
import Swal from 'sweetalert2';

export const BudgetsView: React.FC = () => {
  const { budgets, transactions, categories, saveBudget, deleteBudget, theme } = useApp();
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [amount, setAmount] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);

  // Filter transactions for this month and expenses
  const thisMonthExpenses = transactions.filter(t => {
    if (t.type !== 'expense') return false;
    const d = new Date(t.transactionDate);
    return (d.getMonth() + 1) === currentMonth && d.getFullYear() === currentYear;
  });

  const totalSpent = thisMonthExpenses.reduce((s, t) => s + t.amount, 0);

  // Compile stats
  const budgetStats = budgets
    .filter(b => b.month === currentMonth && b.year === currentYear)
    .map(b => {
      let spent = 0;
      let name = 'งบประมาณรวมทั้งเดือน';
      let color = '#0ea5e9'; // sky

      if (b.categoryId) {
        const cat = categories.find(c => c.id === b.categoryId);
        name = cat ? `งบหมวด ${cat.name}` : 'หมวดหมู่';
        color = cat ? cat.color : '#94a3b8';

        // Calculate spent including subcategories
        const subCatIds = categories.filter(c => c.parentId === b.categoryId).map(c => c.id);
        const targetIds = [b.categoryId, ...subCatIds];
        spent = thisMonthExpenses
          .filter(t => t.categoryId && targetIds.includes(t.categoryId))
          .reduce((sum, t) => sum + t.amount, 0);
      } else {
        spent = totalSpent;
      }

      const remaining = b.amount - spent;
      const percent = b.amount > 0 ? (spent / b.amount) * 100 : 0;
      // Daily average calculation based on remaining budget
      const dailyAverage = remainingDays > 0 ? Math.max(0, remaining / remainingDays) : 0;

      return {
        id: b.id,
        categoryId: b.categoryId,
        name,
        color,
        amount: b.amount,
        spent,
        remaining,
        percent,
        dailyAverage
      };
    });

  // Global Budget (if any)
  const globalBudget = budgetStats.find(b => !b.categoryId);
  const globalRemaining = globalBudget ? globalBudget.remaining : 0;
  const globalDailyAverage = remainingDays > 0 ? Math.max(0, globalRemaining / remainingDays) : 0;

  const handleEditClick = (b: any) => {
    setEditingBudgetId(b.id);
    setCategoryId(b.categoryId || '');
    setAmount(b.amount.toString());
    setShowAddForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      Swal.fire('จำนวนเงินไม่ถูกต้อง', '', 'error');
      return;
    }

    try {
      await saveBudget(amt, categoryId || undefined, editingBudgetId || undefined);
      Swal.fire({
        icon: 'success',
        title: editingBudgetId ? 'แก้ไขงบประมาณสำเร็จ' : 'บันทึกงบประมาณสำเร็จ',
        timer: 1000,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
      });
      setAmount('');
      setCategoryId('');
      setEditingBudgetId(null);
      setShowAddForm(false);
    } catch (err: any) {
      Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
    }
  };

  const handleDelete = (id: string, bName: string) => {
    Swal.fire({
      title: `ลบ ${bName}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      confirmButtonText: 'ยืนยันลบ',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteBudget(id);
        Swal.fire({
          icon: 'success',
          title: 'ลบสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      }
    });
  };

  const getProgressBarColor = (percent: number) => {
    if (percent > 90) return 'bg-rose-500';
    if (percent > 70) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getStatusBgColor = (percent: number) => {
    if (percent > 90) return 'bg-rose-500/10 text-rose-500';
    if (percent > 70) return 'bg-amber-500/10 text-amber-500';
    return 'bg-emerald-500/10 text-emerald-500';
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Overview header cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Remaining Days */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">จำนวนวันคงเหลือในเดือนนี้</span>
          <p className="text-2xl font-black mt-2">{remainingDays} วัน</p>
          <span className="text-[10px] text-slate-400 block mt-1">จากทั้งหมด {daysInMonth} วัน</span>
        </div>

        {/* Global budget status */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">งบประมาณรวมคงเหลือ</span>
          <p className="text-2xl font-black mt-2 text-brand-500">
            {globalBudget ? `฿${globalRemaining.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : 'ไม่ได้ระบุ'}
          </p>
          <span className="text-[10px] text-slate-400 block mt-1">
            {globalBudget ? `งบรวม ฿${globalBudget.amount.toLocaleString()}` : 'ตั้งค่าเพื่อติดตามงบรวม'}
          </span>
        </div>

        {/* Average Daily Spent limit */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 relative overflow-hidden">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">ค่าเฉลี่ยที่ใช้จ่ายได้ต่อวัน</span>
          <p className="text-2xl font-black mt-2 text-emerald-500">
            ฿{globalDailyAverage.toLocaleString(undefined, { maximumFractionDigits: 0 })} / วัน
          </p>
          <span className="text-[10px] text-slate-400 block mt-1">คำนวณจากงบประมาณคงเหลือ</span>
        </div>

      </div>

      {/* Action panel */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-sm md:text-base">งบประมาณรายเดือนควบคุม</h3>
          <p className="text-[10px] text-slate-400">กำหนดเป้าหมายเพื่อป้องกันกระเป๋าเงินรั่วไหล</p>
        </div>
        <button
          onClick={() => {
            if (showAddForm) {
              setAmount('');
              setCategoryId('');
              setEditingBudgetId(null);
            }
            setShowAddForm(!showAddForm);
          }}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'ปิดฟอร์ม' : 'ตั้งค่างบประมาณ'}</span>
        </button>
      </div>

      {/* Add / Update form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-3xl border border-slate-200/45 dark:border-slate-800/80 space-y-4 animate-scale-in">
          <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest">
            {editingBudgetId ? 'แก้ไขข้อมูลตั้งค่างบประมาณ' : 'ข้อมูลตั้งค่างบประมาณ'}
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Category selection */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">งบสำหรับหมวดหมู่</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              >
                <option value="">-- งบรวมทั้งเดือน (งบหลัก) --</option>
                {categories.filter(c => !c.parentId && c.type === 'expense').map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Budget Amount */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">จำนวนงบประมาณ (บาท)</label>
              <input
                type="number"
                required
                placeholder="เช่น 10000, 5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

          </div>

          <div className="pt-2 flex space-x-2">
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl text-xs transition cursor-pointer"
            >
              {editingBudgetId ? 'บันทึกการแก้ไข' : 'บันทึกงบประมาณ'}
            </button>
            {editingBudgetId && (
              <button
                type="button"
                onClick={() => {
                  setAmount('');
                  setCategoryId('');
                  setEditingBudgetId(null);
                  setShowAddForm(false);
                }}
                className="px-6 py-3 bg-slate-400 hover:bg-slate-500 text-white font-bold rounded-2xl text-xs transition cursor-pointer"
              >
                ยกเลิก
              </button>
            )}
          </div>
        </form>
      )}

      {/* Budgets Progress List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {budgetStats.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-3xl text-slate-400 text-sm border border-slate-200/30 md:col-span-2">
            คุณยังไม่ได้ระบุงบประมาณรายเดือน คลิกปุ่ม "ตั้งค่างบประมาณ" ด้านบนเพื่อเริ่มคุมการใช้จ่าย
          </div>
        ) : (
          budgetStats.map((b) => (
            <div 
              key={b.id} 
              className="glass-panel p-5 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm space-y-4 relative overflow-hidden"
            >
              
              {/* Header */}
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-2">
                  <span 
                    className="w-3.5 h-3.5 rounded-full" 
                    style={{ backgroundColor: b.color }}
                  />
                  <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                    {b.name}
                  </h4>
                </div>
                
                <div className="flex space-x-1">
                  <button
                    onClick={() => handleEditClick(b)}
                    className="p-1.5 text-slate-400 hover:text-brand-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition cursor-pointer"
                    title="แก้ไขงบประมาณ"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(b.id, b.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition cursor-pointer"
                    title="ลบงบประมาณ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress visual */}
              <div className="space-y-1.5">
                <div className="w-full h-3 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${getProgressBarColor(b.percent)} transition-all duration-500`}
                    style={{ width: `${Math.min(b.percent, 100)}%` }}
                  />
                </div>

                <div className="flex justify-between text-[10px] font-bold text-slate-400">
                  <span>ใช้ไป {b.percent.toFixed(0)}%</span>
                  <span>
                    ฿{b.spent.toLocaleString()} / <span className="text-slate-800 dark:text-slate-200">฿{b.amount.toLocaleString()}</span>
                  </span>
                </div>
              </div>

              {/* Status info bar */}
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs border-t border-slate-100 dark:border-slate-800/80">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">คงเหลือ</span>
                  <p className={`font-black ${b.remaining < 0 ? 'text-rose-500' : 'text-slate-800 dark:text-slate-200'}`}>
                    ฿{b.remaining.toLocaleString()}
                  </p>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">จำกัดใช้วันละ</span>
                  <p className="font-black text-emerald-500">
                    ฿{b.dailyAverage.toLocaleString(undefined, { maximumFractionDigits: 0 })} / วัน
                  </p>
                </div>
              </div>

              {/* Status label badge */}
              <div className="absolute right-4 bottom-14">
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${getStatusBgColor(b.percent)}`}>
                  {b.percent > 90 ? 'อันตราย' : b.percent > 70 ? 'เฝ้าระวัง' : 'ปกติ'}
                </span>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
};
