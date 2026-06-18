'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Plus, Target, Calendar, Sparkles, CheckCircle2, Trash2, ArrowUpRight, Coins, X, Edit } from 'lucide-react';
import Swal from 'sweetalert2';

export const SavingGoalsView: React.FC = () => {
  const { savingGoals, wallets, addSavingGoal, updateSavingGoal, deleteSavingGoal, depositSavingGoal, theme } = useApp();
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  
  const [name, setName] = useState<string>('');
  const [targetAmount, setTargetAmount] = useState<string>('');
  const [targetDate, setTargetDate] = useState<string>('');
  const [icon, setIcon] = useState<string>('🎯');
  const [note, setNote] = useState<string>('');

  const emojis = ['🎯', '✈️', '🏠', '🚗', '💻', '📱', '💍', '🎓', '💰', '🎁'];

  const handleEditClick = (g: any) => {
    setEditingGoalId(g.id);
    setName(g.name);
    setTargetAmount(g.targetAmount !== undefined && g.targetAmount !== null ? g.targetAmount.toString() : '0');
    setTargetDate(g.targetDate);
    setIcon(g.icon || '🎯');
    setNote(g.note || '');
    setShowAddForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    if (!name) {
      Swal.fire('กรุณาระบุชื่อเป้าหมาย', '', 'warning');
      return;
    }
    if (isNaN(target) || target <= 0) {
      Swal.fire('ยอดเงินเป้าหมายไม่ถูกต้อง', '', 'error');
      return;
    }
    if (!targetDate) {
      Swal.fire('กรุณาระบุวันกำหนดสำเร็จ', '', 'warning');
      return;
    }

    try {
      if (!editingGoalId) {
        await addSavingGoal({
          name,
          targetAmount: target,
          targetDate,
          icon,
          note
        });

        Swal.fire({
          icon: 'success',
          title: 'สร้างเป้าหมายการออมสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      } else {
        await updateSavingGoal(editingGoalId, {
          name,
          targetAmount: target,
          targetDate,
          icon,
          note
        });

        Swal.fire({
          icon: 'success',
          title: 'แก้ไขเป้าหมายการออมสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      }

      // Reset
      setName('');
      setTargetAmount('');
      setTargetDate('');
      setIcon('🎯');
      setNote('');
      setEditingGoalId(null);
      setShowAddForm(false);
    } catch (err: any) {
      Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
    }
  };

  const handleDepositClick = (goalId: string, goalName: string) => {
    if (wallets.length === 0) {
      Swal.fire('ไม่มีบัญชีปลายทาง', 'กรุณาสร้างกระเป๋าเงินก่อนเพิ่มเงินออม', 'warning');
      return;
    }

    // Build options for select wallet
    const walletOptions = wallets
      .map(w => `<option value="${w.id}">${w.name} (คงเหลือ ฿${w.currentBalance.toLocaleString()})</option>`)
      .join('');

    Swal.fire({
      title: `ออมเงินเข้าเป้าหมาย: ${goalName}`,
      html: `
        <div class="text-left space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-400 mb-1">จำนวนเงิน (บาท)</label>
            <input id="swal-amount" type="number" class="w-full p-2.5 border rounded-xl" placeholder="ระบุจำนวนเงินที่ออม" required />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-400 mb-1">จ่ายจากกระเป๋าเงิน</label>
            <select id="swal-wallet" class="w-full p-2.5 border rounded-xl">
              ${walletOptions}
            </select>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'บันทึกเงินออม',
      cancelButtonText: 'ยกเลิก',
      focusConfirm: false,
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      preConfirm: () => {
        const amount = (document.getElementById('swal-amount') as HTMLInputElement).value;
        const walletId = (document.getElementById('swal-wallet') as HTMLSelectElement).value;
        if (!amount || parseFloat(amount) <= 0) {
          Swal.showValidationMessage('กรุณากรอกจำนวนเงินเก็บที่ถูกต้อง');
        }
        return { amount: parseFloat(amount), walletId };
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        const { amount, walletId } = result.value;
        
        // Find wallet to make sure it has enough balance
        const w = wallets.find(wal => wal.id === walletId);
        if (w && w.currentBalance < amount) {
          Swal.fire('ยอดเงินไม่พอ', 'ยอดเงินในกระเป๋าไม่เพียงพอสำหรับการออมรายการนี้', 'error');
          return;
        }

        await depositSavingGoal(goalId, amount, walletId);
      }
    });
  };

  const handleDelete = (id: string, name: string) => {
    Swal.fire({
      title: `ลบเป้าหมาย "${name}"?`,
      text: "ยอดเงินที่ถูกออมแล้วจะไม่ถูกยกเลิก แต่อุปสรรคการติดตามจะหายไป",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      confirmButtonText: 'ยืนยันลบ',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteSavingGoal(id);
        Swal.fire({
          icon: 'success',
          title: 'ลบเป้าหมายสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      }
    });
  };

  // Helper to calculate monthly target speed
  const getRequiredSavingsRate = (goal: any) => {
    const left = goal.targetAmount - goal.currentAmount;
    if (left <= 0) return 'สำเร็จแล้ว! 🎉';

    const today = new Date();
    const deadline = new Date(goal.targetDate);
    
    // Difference in months
    let months = (deadline.getFullYear() - today.getFullYear()) * 12 + (deadline.getMonth() - today.getMonth());
    if (months <= 0) months = 1;

    const rate = left / months;
    return `ต้องออมเฉลี่ยเดือนละ ฿${rate.toLocaleString(undefined, { maximumFractionDigits: 0 })} / เดือน`;
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Top Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-sm md:text-base">เป้าหมายเงินออมและความฝัน</h3>
          <p className="text-[10px] text-slate-400">สะสมพลังความสำเร็จผ่านการบันทึกเงินฝากอย่างมีระเบียบ</p>
        </div>
        
        <button
          onClick={() => {
            if (showAddForm) {
              setName('');
              setTargetAmount('');
              setTargetDate('');
              setIcon('🎯');
              setNote('');
              setEditingGoalId(null);
            }
            setShowAddForm(!showAddForm);
          }}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'ปิดฟอร์ม' : 'เพิ่มเป้าหมายใหม่'}</span>
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-3xl border border-slate-200/45 dark:border-slate-800/80 space-y-4 animate-scale-in">
          <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest">
            {editingGoalId ? 'แก้ไขข้อมูลเป้าหมาย' : 'ข้อมูลเป้าหมายใหม่'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Goal Name */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ชื่อเป้าหมาย</label>
              <input
                type="text"
                required
                placeholder="เช่น เที่ยวญี่ปุ่น, ดาวน์คอนโด"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

            {/* Target Amount */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ยอดเป้าหมาย (บาท)</label>
              <input
                type="number"
                required
                placeholder="เช่น 50000, 100000"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

            {/* Target Date */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">กำหนดวันที่ต้องการสำเร็จ</label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

          </div>

          {/* Emoji selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">ไอคอนเป้าหมาย</label>
            <div className="flex flex-wrap gap-2">
              {emojis.map(e => (
                <button
                  type="button"
                  key={e}
                  onClick={() => setIcon(e)}
                  className={`w-9 h-9 rounded-xl transition text-lg flex items-center justify-center cursor-pointer ${
                    icon === e ? 'bg-brand-500 shadow-md scale-110' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          {/* Goal note */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">หมายเหตุ / แรงบันดาลใจ</label>
            <textarea
              placeholder="เป้าหมายนี้สัญญากับตัวเองว่า..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none h-16 resize-none"
            />
          </div>

          <div className="pt-2 flex space-x-2">
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl text-xs transition cursor-pointer"
            >
              {editingGoalId ? 'บันทึกการแก้ไข' : 'สร้างเป้าหมาย'}
            </button>
            {editingGoalId && (
              <button
                type="button"
                onClick={() => {
                  setName('');
                  setTargetAmount('');
                  setTargetDate('');
                  setIcon('🎯');
                  setNote('');
                  setEditingGoalId(null);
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

      {/* Grid list of goals */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {savingGoals.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-3xl text-slate-400 text-sm border border-slate-200/30 md:col-span-2">
            ไม่มีเป้าหมายการออมเงินในขณะนี้ คลิกปุ่ม "เพิ่มเป้าหมายใหม่" เพื่อสร้างเป้าหมายแรกและเริ่มต้นออมความฝันให้เป็นจริง
          </div>
        ) : (
          savingGoals.map((g) => {
            const percent = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
            const leftAmount = Math.max(0, g.targetAmount - g.currentAmount);

            return (
              <div 
                key={g.id} 
                className="glass-panel p-5 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm space-y-4 relative overflow-hidden"
              >
                
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-3">
                    <span className="w-10 h-10 rounded-2xl bg-brand-500/10 text-xl flex items-center justify-center">
                      {g.icon || '🎯'}
                    </span>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">{g.name}</h4>
                      <p className="text-[10px] text-slate-450 italic truncate max-w-xs">{g.note || 'ออมเงินเพื่อเป้าหมาย'}</p>
                    </div>
                  </div>

                  <div className="flex space-x-1">
                    <button
                      onClick={() => handleEditClick(g)}
                      className="p-1.5 text-slate-400 hover:text-brand-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition cursor-pointer"
                      title="แก้ไขเป้าหมาย"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(g.id, g.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition cursor-pointer"
                      title="ลบเป้าหมาย"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>ความก้าวหน้า {percent.toFixed(0)}%</span>
                    <span className="text-slate-400">
                      ฿{g.currentAmount.toLocaleString()} / <span className="text-slate-800 dark:text-slate-200">฿{g.targetAmount.toLocaleString()}</span>
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-purple-500 transition-all duration-500"
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Dates & Speed Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center text-slate-500 dark:text-slate-400">
                    <Calendar className="w-3.5 h-3.5 mr-1" />
                    <span>สำเร็จภายใน: {new Date(g.targetDate).toLocaleDateString('th-TH', { month: 'short', year: '2-digit', day: 'numeric' })}</span>
                  </div>
                  <div className="text-brand-500 font-bold text-right sm:text-right text-xs">
                    {getRequiredSavingsRate(g)}
                  </div>
                </div>

                {/* Deposit action button */}
                <div className="pt-2 flex justify-between items-center">
                  <span className="text-[10px] text-slate-400">
                    {leftAmount > 0 ? `ขาดอีก ฿${leftAmount.toLocaleString()}` : 'ออมครบตามเป้าหมายสำเร็จ! 🎉'}
                  </span>
                  
                  {leftAmount > 0 && (
                    <button
                      onClick={() => handleDepositClick(g.id, g.name)}
                      className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-2xl text-xs font-semibold flex items-center space-x-1 transition cursor-pointer shadow-md shadow-purple-500/10"
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>ออมเงินเพิ่ม</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
