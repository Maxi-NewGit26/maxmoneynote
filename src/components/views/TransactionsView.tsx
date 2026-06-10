'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Search, Filter, Calendar, Tag, Trash2, Edit2, Wallet, 
  ArrowRight, FileText, ChevronDown, ChevronUp, Image as ImageIcon, ArrowLeftRight, Target 
} from 'lucide-react';
import { renderIcon } from './CategoriesView';
import Swal from 'sweetalert2';
import { Transaction } from '../../types';

export const TransactionsView: React.FC = () => {
  const { transactions, wallets, categories, deleteTransaction, updateTransaction, theme } = useApp();
  const [search, setSearch] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterWallet, setFilterWallet] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  
  // Edit States
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState<string>('');
  const [editNote, setEditNote] = useState<string>('');

  // 1. Filter Logic
  const filteredTransactions = transactions.filter(t => {
    // Search
    const searchLower = search.toLowerCase();
    const matchesSearch = 
      t.note?.toLowerCase().includes(searchLower) ||
      t.tags?.some(tag => tag.toLowerCase().includes(searchLower)) ||
      t.amount.toString().includes(searchLower);

    // Type
    const matchesType = filterType === 'all' || t.type === filterType;

    // Wallet
    const matchesWallet = 
      filterWallet === 'all' || 
      t.walletId === filterWallet || 
      t.toWalletId === filterWallet;

    // Category
    const matchesCategory = 
      filterCategory === 'all' || 
      t.categoryId === filterCategory;

    // Date
    const matchesStartDate = !startDate || t.transactionDate >= startDate;
    const matchesEndDate = !endDate || t.transactionDate <= endDate;

    return matchesSearch && matchesType && matchesWallet && matchesCategory && matchesStartDate && matchesEndDate;
  });

  // 2. Grouping by date
  const groupedTransactions: Record<string, Transaction[]> = {};
  filteredTransactions.forEach(t => {
    const dStr = t.transactionDate;
    if (!groupedTransactions[dStr]) {
      groupedTransactions[dStr] = [];
    }
    groupedTransactions[dStr].push(t);
  });

  const getThaiDateLabel = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (dateStr === today) return 'วันนี้';
    if (dateStr === yesterday) return 'เมื่อวาน';

    const d = new Date(dateStr);
    return d.toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const handleDelete = (id: string) => {
    Swal.fire({
      title: 'ต้องการลบรายการนี้?',
      text: "การลบรายการนี้จะปรับปรุงยอดเงินในกระเป๋าของคุณคืนด้วย",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ลบรายการ',
      cancelButtonText: 'ยกเลิก',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteTransaction(id);
        Swal.fire({
          icon: 'success',
          title: 'ลบรายการสำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      }
    });
  };

  const startEdit = (t: Transaction) => {
    setEditingTxId(t.id);
    setEditAmount(t.amount.toString());
    setEditNote(t.note || '');
  };

  const handleSaveEdit = async (id: string) => {
    const amt = parseFloat(editAmount);
    if (isNaN(amt) || amt <= 0) {
      Swal.fire('จำนวนเงินไม่ถูกต้อง', '', 'error');
      return;
    }
    await updateTransaction(id, {
      amount: amt,
      note: editNote
    });
    setEditingTxId(null);
    Swal.fire({
      icon: 'success',
      title: 'แก้ไขข้อมูลสำเร็จ',
      timer: 1000,
      showConfirmButton: false,
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
    });
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Search and Filters Bar */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 space-y-4">
        
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
            <Search className="w-4.5 h-4.5" />
          </span>
          <input
            type="text"
            placeholder="ค้นหาตามบันทึก, แท็ก, จำนวนเงิน..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          
          {/* Filter Type */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ประเภทธุรกรรม</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">ทั้งหมด</option>
              <option value="expense">รายจ่าย</option>
              <option value="income">รายรับ</option>
              <option value="transfer">โอนเงิน</option>
              <option value="savings">การออม</option>
            </select>
          </div>

          {/* Filter Wallet */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">กระเป๋าเงิน</label>
            <select
              value={filterWallet}
              onChange={(e) => setFilterWallet(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">ทั้งหมด</option>
              {wallets.map(w => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>

          {/* Filter Category */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">หมวดหมู่</label>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="all">ทั้งหมด</option>
              {categories.filter(c => !c.parentId).map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ตั้งแต่ปี/เดือน/วัน</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ถึงปี/เดือน/วัน</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

        </div>
      </div>

      {/* Timeline List */}
      <div className="space-y-6">
        {Object.keys(groupedTransactions).length === 0 ? (
          <div className="glass-panel p-10 text-center rounded-3xl text-slate-400 text-sm border border-slate-200/30">
            ไม่พบประวัติรายการที่ตรงตามเงื่อนไข
          </div>
        ) : (
          Object.keys(groupedTransactions)
            .sort((a, b) => b.localeCompare(a))
            .map(dateKey => {
              const dayTxs = groupedTransactions[dateKey];
              const dailyIncome = dayTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
              const dailyExpense = dayTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

              return (
                <div key={dateKey} className="space-y-2.5">
                  {/* Timeline Header */}
                  <div className="flex justify-between items-center px-2">
                    <h4 className="font-extrabold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {getThaiDateLabel(dateKey)}
                    </h4>
                    <div className="flex space-x-2.5 text-[10px] font-extrabold">
                      {dailyIncome > 0 && (
                        <span className="text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md">
                          รับ: +฿{dailyIncome.toLocaleString()}
                        </span>
                      )}
                      {dailyExpense > 0 && (
                        <span className="text-rose-500 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md">
                          จ่าย: -฿{dailyExpense.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* List Rows */}
                  <div className="space-y-2">
                    {dayTxs.map((t) => {
                      const isExpanded = expandedTxId === t.id;
                      const isEditing = editingTxId === t.id;
                      const sourceWallet = wallets.find(w => w.id === t.walletId);
                      const targetWallet = t.toWalletId ? wallets.find(w => w.id === t.toWalletId) : null;
                      const cat = categories.find(c => c.id === t.categoryId);

                      let typeColor = 'text-rose-500 bg-rose-500/10';
                      let amtSign = '-';
                      if (t.type === 'income') {
                        typeColor = 'text-emerald-500 bg-emerald-500/10';
                        amtSign = '+';
                      } else if (t.type === 'transfer') {
                        typeColor = 'text-blue-500 bg-blue-500/10';
                        amtSign = '⇄';
                      } else if (t.type === 'savings') {
                        typeColor = 'text-purple-500 bg-purple-500/10';
                        amtSign = 'ออม';
                      }

                      return (
                        <div 
                          key={t.id}
                          className="glass-panel rounded-2xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm overflow-hidden"
                        >
                          {/* Row Core summary */}
                          <div 
                            onClick={() => setExpandedTxId(isExpanded ? null : t.id)}
                            className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-100/30 dark:hover:bg-slate-800/20 transition"
                          >
                            <div className="flex items-center space-x-3 min-w-0">
                              <div 
                                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base shrink-0`}
                                style={cat ? { backgroundColor: cat.color + '18', color: cat.color } : undefined}
                              >
                                {cat 
                                  ? renderIcon(cat.icon || 'Tag', 'w-4.5 h-4.5')
                                  : t.type === 'transfer' 
                                    ? <ArrowLeftRight className="w-4.5 h-4.5 text-blue-500" />
                                    : <Target className="w-4.5 h-4.5 text-slate-400" />
                                }
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                                  {t.note || cat?.name || (t.type === 'transfer' ? 'โอนเงิน' : 'บันทึกการเงิน')}
                                </p>
                                <div className="flex items-center space-x-2 text-[10px] text-slate-400 mt-0.5">
                                  <span className="font-semibold">{t.time || '00:00'}</span>
                                  <span>•</span>
                                  <span className="flex items-center bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-[9px] font-bold">
                                    <Wallet className="w-2.5 h-2.5 mr-1" />
                                    {sourceWallet?.name}
                                    {targetWallet && ` ➔ ${targetWallet.name}`}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              <p className={`text-sm font-black text-right shrink-0 ${
                                t.type === 'income' ? 'text-emerald-500' : t.type === 'expense' ? 'text-rose-500' : t.type === 'transfer' ? 'text-blue-500' : 'text-purple-500'
                              }`}>
                                {amtSign} ฿{t.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </p>
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                            </div>
                          </div>

                          {/* Expanded detail panel */}
                          {isExpanded && (
                            <div className="px-4 pb-4 pt-1 bg-slate-50/50 dark:bg-slate-900/30 border-t border-slate-100 dark:border-slate-850 space-y-3.5 animate-fade-in">
                              
                              {/* Edit Fields or static text */}
                              {isEditing ? (
                                <div className="space-y-3 p-3 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl">
                                  <div>
                                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">จำนวนเงิน</label>
                                    <input
                                      type="number"
                                      value={editAmount}
                                      onChange={(e) => setEditAmount(e.target.value)}
                                      className="w-full p-2 border border-slate-200 dark:border-slate-850 rounded-xl text-xs"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">หมายเหตุ</label>
                                    <input
                                      type="text"
                                      value={editNote}
                                      onChange={(e) => setEditNote(e.target.value)}
                                      className="w-full p-2 border border-slate-200 dark:border-slate-850 rounded-xl text-xs"
                                    />
                                  </div>
                                  <div className="flex space-x-2 pt-1">
                                    <button 
                                      onClick={() => handleSaveEdit(t.id)}
                                      className="flex-1 py-2 bg-emerald-500 text-white font-bold rounded-xl text-xs"
                                    >
                                      บันทึก
                                    </button>
                                    <button 
                                      onClick={() => setEditingTxId(null)}
                                      className="flex-1 py-2 bg-slate-200 dark:bg-slate-800 text-slate-500 font-bold rounded-xl text-xs"
                                    >
                                      ยกเลิก
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ข้อมูลเพิ่มเติม</p>
                                      <p className="text-xs">{t.note || 'ไม่มีคำอธิบายเพิ่มเติม'}</p>
                                    </div>
                                    
                                    {/* Action Buttons */}
                                    <div className="flex items-center space-x-1">
                                      <button 
                                        onClick={() => startEdit(t)}
                                        className="p-2 text-slate-400 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                                        title="แก้ไขรายการ"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button 
                                        onClick={() => handleDelete(t.id)}
                                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
                                        title="ลบรายการ"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Tags section */}
                                  {t.tags && t.tags.length > 0 && (
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                                        <Tag className="w-3 h-3 mr-1" />
                                        แท็กรายการ
                                      </p>
                                      <div className="flex flex-wrap gap-1.5">
                                        {t.tags.map(tag => (
                                          <span key={tag} className="px-2.5 py-0.5 bg-brand-500/10 text-brand-500 dark:bg-brand-950/20 rounded-full text-[10px] font-semibold">
                                            #{tag}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Receipt attachments */}
                                  {t.receiptImage && (
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                                        <ImageIcon className="w-3.5 h-3.5 mr-1" />
                                        รูปภาพใบเสร็จ
                                      </p>
                                      <div 
                                        onClick={() => {
                                          Swal.fire({
                                            imageUrl: t.receiptImage,
                                            imageAlt: 'Receipt Image',
                                            showConfirmButton: false,
                                            background: theme === 'dark' ? '#0f172a' : '#ffffff',
                                            padding: 0
                                          });
                                        }}
                                        className="w-32 h-20 rounded-xl overflow-hidden border border-slate-200/50 dark:border-slate-800 cursor-zoom-in"
                                      >
                                        <img src={t.receiptImage} alt="Receipt" className="w-full h-full object-cover" />
                                      </div>
                                    </div>
                                  )}
                                </>
                              )}

                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
        )}
      </div>
    </div>
  );
};
