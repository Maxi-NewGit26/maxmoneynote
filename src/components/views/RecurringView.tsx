'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Plus, RefreshCw, Trash2, Calendar, Wallet, Tags, Check, X, ToggleLeft, ToggleRight } from 'lucide-react';
import Swal from 'sweetalert2';

export const RecurringView: React.FC = () => {
  const { recurringTransactions, wallets, categories, addRecurringTransaction, updateRecurringTransaction, deleteRecurringTransaction, theme } = useApp();
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  
  const [note, setNote] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [walletId, setWalletId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>('');
  const [type, setType] = useState<'expense' | 'income'>('expense');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!note) {
      Swal.fire('กรุณาระบุคำอธิบายรายการ', '', 'warning');
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      Swal.fire('จำนวนเงินไม่ถูกต้อง', '', 'error');
      return;
    }
    if (!walletId) {
      Swal.fire('กรุณาเลือกกระเป๋าเงิน', '', 'warning');
      return;
    }

    try {
      await addRecurringTransaction({
        type,
        amount: amt,
        walletId,
        categoryId: categoryId || undefined,
        frequency,
        startDate,
        endDate: endDate || undefined,
        note
      });

      Swal.fire({
        icon: 'success',
        title: 'สร้างรายการประจำสำเร็จ',
        timer: 1000,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
      });

      // Reset
      setNote('');
      setAmount('');
      setCategoryId('');
      setEndDate('');
      setShowAddForm(false);
    } catch (err: any) {
      Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    await updateRecurringTransaction(id, { isActive: !currentStatus });
    Swal.fire({
      icon: 'success',
      title: !currentStatus ? 'เปิดใช้งานสำเร็จ' : 'ปิดใช้งานสำเร็จ',
      timer: 800,
      showConfirmButton: false,
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
    });
  };

  const handleDelete = (id: string, name: string) => {
    Swal.fire({
      title: `ลบรายการประจำ "${name}"?`,
      text: "ระบบจะไม่สร้างรายการดังกล่าวในรอบถัดไปโดยอัตโนมัติอีก",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      confirmButtonText: 'ยืนยันลบ',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteRecurringTransaction(id);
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

  const getFreqThai = (freq: string) => {
    switch (freq) {
      case 'daily': return 'ทุกวัน';
      case 'weekly': return 'ทุกสัปดาห์';
      case 'monthly': return 'ทุกเดือน';
      case 'yearly': return 'ทุกปี';
      default: return freq;
    }
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Top Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-sm md:text-base">ตั้งค่ารายการอัตโนมัติประจำรอบ</h3>
          <p className="text-[10px] text-slate-400">ระบบจะทำการสแกนเพื่อบันทึกรายการเหล่านี้โดยอัตโนมัติเมื่อครบกำหนด</p>
        </div>
        
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'ปิดฟอร์ม' : 'เพิ่มรายการประจำ'}</span>
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-3xl border border-slate-200/45 dark:border-slate-800/80 space-y-4 animate-scale-in">
          <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest">ข้อมูลรายการประจำรอบใหม่</h4>

          <div className="grid grid-cols-3 gap-2.5 mb-2">
            <button
              type="button"
              onClick={() => { setType('expense'); setCategoryId(''); }}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition cursor-pointer ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
              }`}
            >
              รายจ่ายประจำ
            </button>
            <button
              type="button"
              onClick={() => { setType('income'); setCategoryId(''); }}
              className={`py-2 px-4 rounded-xl text-xs font-bold transition cursor-pointer ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-md'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
              }`}
            >
              รายรับประจำ
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Description */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">คำอธิบาย/รายการ</label>
              <input
                type="text"
                required
                placeholder="เช่น ค่าเช่าห้อง, เงินเดือน, Netflix"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

            {/* Amount */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">จำนวนเงิน (บาท)</label>
              <input
                type="number"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

            {/* Wallet */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">กระเป๋าเงินบันทึก</label>
              <select
                required
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              >
                <option value="">-- เลือกกระเป๋าเงิน --</option>
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">หมวดหมู่</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              >
                <option value="">-- เลือกหมวดหมู่ --</option>
                {categories.filter(c => !c.parentId && c.type === (type === 'expense' ? 'expense' : 'income')).map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Frequency */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ความถี่การเกิดรายการ</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as any)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              >
                <option value="daily">รายวัน (ทุกวัน)</option>
                <option value="weekly">รายสัปดาห์ (ทุก 7 วัน)</option>
                <option value="monthly">รายเดือน (ทุกเดือน)</option>
                <option value="yearly">รายปี (ทุกปี)</option>
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">วันที่เริ่มทำงานรอบแรก</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none"
              />
            </div>

          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl text-xs transition cursor-pointer"
            >
              บันทึกรายการประจำ
            </button>
          </div>
        </form>
      )}

      {/* Grid of Recurring Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recurringTransactions.length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-3xl text-slate-400 text-sm border border-slate-200/30 md:col-span-2">
            คุณยังไม่ได้ตั้งค่ารายการใช้จ่ายประจำ คลิกปุ่ม "เพิ่มรายการประจำ" เพื่อบันทึกค่าสมาชิก Netflix หรือเงินเดิอนรับรายเดือน
          </div>
        ) : (
          recurringTransactions.map((r) => {
            const wallet = wallets.find(w => w.id === r.walletId);
            const cat = categories.find(c => c.id === r.categoryId);

            return (
              <div 
                key={r.id} 
                className={`glass-panel p-5 rounded-3xl border shadow-sm space-y-3 relative overflow-hidden transition ${
                  r.isActive ? 'border-slate-200/40 dark:border-slate-800' : 'opacity-60 border-slate-200/20'
                }`}
              >
                
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-2.5">
                    <span className={`p-1.5 rounded-xl text-xs font-bold ${
                      r.type === 'income' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      <RefreshCw className="w-4 h-4 animate-spin-slow" />
                    </span>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">{r.note}</h4>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        {getFreqThai(r.frequency)} • ยอด ฿{r.amount.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    {/* Toggle Button */}
                    <button
                      onClick={() => handleToggleActive(r.id, r.isActive)}
                      className="text-slate-400 hover:text-brand-500 cursor-pointer"
                    >
                      {r.isActive ? (
                        <ToggleRight className="w-6.5 h-6.5 text-emerald-500" />
                      ) : (
                        <ToggleLeft className="w-6.5 h-6.5 text-slate-400" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDelete(r.id, r.note || 'รายการประจำ')}
                      className="p-1 text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details info */}
                <div className="grid grid-cols-2 gap-3 pt-2 text-[11px] border-t border-slate-100 dark:border-slate-800/80 text-slate-500">
                  <div className="flex items-center">
                    <Wallet className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    <span>กระเป๋า: {wallet?.name}</span>
                  </div>
                  <div className="flex items-center justify-end">
                    <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    <span>รันถัดไป: {new Date(r.nextRunDate).toLocaleDateString('th-TH', { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
