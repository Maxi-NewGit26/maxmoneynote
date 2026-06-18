'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Plus, Trash2, Coins, CreditCard, Smartphone, Wallet as WalletIcon, Check, X, Edit } from 'lucide-react';
import Swal from 'sweetalert2';

export const WalletsView: React.FC = () => {
  const { wallets, addWallet, updateWallet, deleteWallet, theme } = useApp();
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null);
  const [name, setName] = useState<string>('');
  const [type, setType] = useState<string>('bank');
  const [initialBalance, setInitialBalance] = useState<string>('');
  const [color, setColor] = useState<string>('#0ea5e9');
  const [icon, setIcon] = useState<string>('CreditCard');

  const walletTypes = [
    { id: 'cash', label: 'เงินสด', icon: Coins },
    { id: 'bank', label: 'บัญชีธนาคาร', icon: CreditCard },
    { id: 'credit', label: 'บัตรเครดิต', icon: CreditCard },
    { id: 'wallet', label: 'E-wallet / ดิจิทัล', icon: Smartphone },
  ];

  const colors = [
    '#0ea5e9', // Sky
    '#10b981', // Emerald
    '#8b5cf6', // Violet
    '#f59e0b', // Amber
    '#f43f5e', // Rose
    '#3b82f6', // Blue
    '#14b8a6', // Teal
    '#ff5722', // Orange
  ];

  const handleEditClick = (w: any) => {
    setEditingWalletId(w.id);
    setName(w.name);
    setType(w.type);
    setColor(w.color || '#0ea5e9');
    setIcon(w.icon || 'CreditCard');
    setInitialBalance(w.currentBalance !== undefined && w.currentBalance !== null ? w.currentBalance.toString() : '0');
    setShowAddForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      Swal.fire('กรุณาระบุชื่อบัญชี', '', 'warning');
      return;
    }

    if (!editingWalletId) {
      const balance = parseFloat(initialBalance);
      if (isNaN(balance)) {
        Swal.fire('ยอดเงินเริ่มต้นไม่ถูกต้อง', '', 'error');
        return;
      }

      try {
        await addWallet({
          name,
          type,
          initialBalance: balance,
          icon,
          color
        });

        Swal.fire({
          icon: 'success',
          title: 'สร้างกระเป๋าเงินสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });

        // Reset
        setName('');
        setInitialBalance('');
        setShowAddForm(false);
      } catch (err: any) {
        Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
      }
    } else {
      const balance = parseFloat(initialBalance);
      if (isNaN(balance)) {
        Swal.fire('จำนวนเงินไม่ถูกต้อง', '', 'error');
        return;
      }

      try {
        await updateWallet(editingWalletId, {
          name,
          type,
          color,
          icon,
          currentBalance: balance
        });

        Swal.fire({
          icon: 'success',
          title: 'แก้ไขกระเป๋าเงินสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });

        // Reset
        setName('');
        setInitialBalance('');
        setEditingWalletId(null);
        setShowAddForm(false);
      } catch (err: any) {
        Swal.fire('เกิดข้อผิดพลาด', err.message, 'error');
      }
    }
  };

  const handleDelete = (id: string, wName: string) => {
    Swal.fire({
      title: `ลบกระเป๋าเงิน "${wName}"?`,
      text: "ธุรกรรมที่เชื่อมโยงกับกระเป๋าเงินนี้จะยังคงอยู่ในประวัติ แต่อาจส่งผลต่อยอดดุลรวม",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      confirmButtonText: 'ยืนยันลบ',
      cancelButtonText: 'ยกเลิก',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteWallet(id);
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

  const getWalletIcon = (iconName: string) => {
    switch (iconName) {
      case 'Coins': return <Coins className="w-5 h-5" />;
      case 'Smartphone': return <Smartphone className="w-5 h-5" />;
      default: return <CreditCard className="w-5 h-5" />;
    }
  };

  return (
    <>
      <div className="space-y-6 animate-slide-up pb-10">
        
        {/* Action Header */}
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-extrabold text-sm md:text-base">กระเป๋าเงินและบัญชีทั้งหมด</h3>
            <p className="text-[10px] text-slate-400">จัดการช่องทางรายรับรายจ่ายเงินเก็บของคุณ</p>
          </div>
          <button
            onClick={() => {
              if (showAddForm) {
                setName('');
                setInitialBalance('');
                setEditingWalletId(null);
              }
              setShowAddForm(!showAddForm);
            }}
            className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer shadow-md shadow-brand-500/10"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{showAddForm ? 'ปิดฟอร์ม' : 'เพิ่มบัญชีใหม่'}</span>
          </button>
        </div>

        {/* Grid List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wallets.map((w) => (
            <div
              key={w.id}
              className="p-5 rounded-3xl border border-slate-200/30 dark:border-slate-800/80 shadow-sm relative overflow-hidden group text-white flex flex-col justify-between h-44"
              style={{ 
                background: `linear-gradient(135deg, ${w.color || '#0ea5e9'} 0%, ${w.color}dd 100%)`,
                boxShadow: `0 10px 20px -10px ${w.color}50`
              }}
            >
              {/* Top Row: Icon & Actions */}
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-white/15 backdrop-blur-md rounded-2xl">
                  {getWalletIcon(w.icon)}
                </div>
                
                <div className="flex space-x-1 transition duration-200 relative z-10">
                  <button
                    onClick={() => handleEditClick(w)}
                    className="p-1.5 bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-sm rounded-xl transition cursor-pointer"
                    title="แก้ไขกระเป๋าเงิน"
                  >
                    <Edit className="w-4 h-4 text-white" />
                  </button>
                  {/* Avoid deleting the last wallet */}
                  {wallets.length > 1 && (
                    <button
                      onClick={() => handleDelete(w.id, w.name)}
                      className="p-1.5 bg-white/20 hover:bg-white/30 active:bg-white/40 backdrop-blur-sm rounded-xl transition cursor-pointer"
                      title="ลบกระเป๋าเงิน"
                    >
                      <Trash2 className="w-4 h-4 text-white" />
                    </button>
                  )}
                </div>
              </div>

              {/* Bottom Row: Balance & Name */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                  {walletTypes.find(t => t.id === w.type)?.label || 'กระเป๋าเงิน'}
                </span>
                <h4 className="text-sm font-black truncate">{w.name}</h4>
                <p className="text-xl md:text-2xl font-black mt-1">
                  ฿{w.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              
              {/* Subtle background circles for card feel */}
              <div className="absolute right-0 top-0 w-28 h-28 bg-white/5 rounded-full -mr-6 -mt-6 pointer-events-none" />
              <div className="absolute right-8 top-12 w-16 h-16 bg-white/5 rounded-full pointer-events-none" />
            </div>
          ))}
        </div>

      </div>

      {/* Add/Edit Form Modal Overlay (Moved outside animate-slide-up wrapper to avoid fixed positioning bugs inside CSS transforms) */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form 
            onSubmit={handleSubmit} 
            className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-scale-in p-6 space-y-5 relative"
          >
            {/* Close X Button */}
            <button
              type="button"
              onClick={() => {
                setName('');
                setInitialBalance('');
                setEditingWalletId(null);
                setShowAddForm(false);
              }}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
              {editingWalletId ? 'แก้ไขข้อมูลกระเป๋าเงิน' : 'ข้อมูลบัญชีเงินใหม่'}
            </h4>
            
            <div className="space-y-4">
              {/* Account Name */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ชื่อกระเป๋า/บัญชี</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น เงินสด, ธนาคารกสิกร"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              {/* Account Type */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ประเภทกระเป๋า</label>
                <select
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value);
                    if (e.target.value === 'cash') setIcon('Coins');
                    else if (e.target.value === 'wallet') setIcon('Smartphone');
                    else setIcon('CreditCard');
                  }}
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  {walletTypes.map(t => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>

              {/* Initial or Current Balance */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                  {editingWalletId ? 'ยอดเงินปัจจุบัน (บาท)' : 'ยอดเริ่มต้น (บาท)'}
                </label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value)}
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>

              {/* Color selector */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">เลือกโทนสีประจำกระเป๋า</label>
                <div className="flex flex-wrap gap-2">
                  {colors.map(c => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setColor(c)}
                      className={`w-8 h-8 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                        color === c ? 'scale-110 shadow-md ring-2 ring-white dark:ring-slate-900' : 'opacity-85'
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {color === c && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex space-x-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setName('');
                  setInitialBalance('');
                  setEditingWalletId(null);
                  setShowAddForm(false);
                }}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-250 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-2xl text-xs transition cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl text-xs transition cursor-pointer shadow-md shadow-emerald-500/10"
              >
                {editingWalletId ? 'บันทึกการแก้ไข' : 'สร้างกระเป๋าเงิน'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
