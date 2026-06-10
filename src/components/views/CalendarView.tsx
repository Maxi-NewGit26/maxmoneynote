'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ChevronLeft, ChevronRight, Coins, AlertTriangle, Calendar as CalIcon } from 'lucide-react';

export const CalendarView: React.FC = () => {
  const { transactions, wallets, categories } = useApp();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(new Date().toISOString().split('T')[0]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  // 1. Calendar grid helpers
  const firstDayIndex = new Date(year, month, 1).getDay(); // Day of week (0-6)
  const totalDays = new Date(year, month + 1, 0).getDate(); // Total days in this month
  const prevMonthTotalDays = new Date(year, month, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Compile calendar cells
  const cells: { dateStr: string; dayNum: number; isCurrentMonth: boolean }[] = [];

  // Previous Month padding cells
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const d = prevMonthTotalDays - i;
    const prevM = month === 0 ? 11 : month - 1;
    const prevY = month === 0 ? year - 1 : year;
    const dateStr = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ dateStr, dayNum: d, isCurrentMonth: false });
  }

  // Current Month cells
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ dateStr, dayNum: d, isCurrentMonth: true });
  }

  // Next Month padding cells to complete 6 rows (42 cells)
  const remainingCells = 42 - cells.length;
  for (let d = 1; d <= remainingCells; d++) {
    const nextM = month === 11 ? 0 : month + 1;
    const nextY = month === 11 ? year + 1 : year;
    const dateStr = `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ dateStr, dayNum: d, isCurrentMonth: false });
  }

  // Get daily expenses mapping for coloring
  const dailyExpenses = transactions.reduce((acc: Record<string, number>, t) => {
    if (t.type === 'expense') {
      acc[t.transactionDate] = (acc[t.transactionDate] || 0) + t.amount;
    }
    return acc;
  }, {});

  // Determine background color based on daily spending
  const getDayCellClass = (dateStr: string, isCurrentMonth: boolean) => {
    const isSelected = selectedDateStr === dateStr;
    const expense = dailyExpenses[dateStr] || 0;
    
    let base = 'relative p-2.5 h-16 border border-slate-100 dark:border-slate-800/40 flex flex-col justify-between items-start transition cursor-pointer ';

    if (!isCurrentMonth) {
      base += 'opacity-30 bg-slate-50/50 dark:bg-slate-900/10 ';
    } else if (expense === 0) {
      base += 'bg-white dark:bg-slate-900 ';
    } else if (expense <= 300) {
      base += 'bg-sky-50/70 text-sky-700 dark:bg-sky-950/20 dark:text-sky-400 ';
    } else if (expense <= 1000) {
      base += 'bg-amber-50/70 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 ';
    } else {
      base += 'bg-rose-50/70 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400 ';
    }

    if (isSelected) {
      base += 'ring-2 ring-brand-500 z-10 ';
    }

    return base;
  };

  // Selected date transactions
  const selectedDateTxs = transactions.filter(t => t.transactionDate === selectedDateStr);
  const selectedDateTotalExp = selectedDateTxs
    .filter(t => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const selectedDateTotalInc = selectedDateTxs
    .filter(t => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Calendar Shell */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm space-y-4">
        
        {/* Month Selector header */}
        <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-xl bg-brand-500/10 text-brand-500">
              <CalIcon className="w-4.5 h-4.5" />
            </span>
            <h3 className="font-extrabold text-sm md:text-base">
              {thaiMonths[month]} {year + 543}
            </h3>
          </div>

          <div className="flex space-x-1">
            <button 
              onClick={handlePrevMonth}
              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button 
              onClick={handleNextMonth}
              className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Legend description */}
        <div className="flex flex-wrap gap-4 text-[10px] font-bold text-slate-400">
          <span className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-white dark:bg-slate-900 border mr-1.5" />
            ไม่มีรายจ่าย
          </span>
          <span className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-100 dark:bg-sky-950/50 mr-1.5" />
            ใช้น้อย (฿1 - ฿300)
          </span>
          <span className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-100 dark:bg-amber-950/50 mr-1.5" />
            ใช้ปานกลาง (฿301 - ฿1000)
          </span>
          <span className="flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-100 dark:bg-rose-950/50 mr-1.5" />
            ใช้เยอะ (฿1001+)
          </span>
        </div>

        {/* Week Days Label */}
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest pt-2">
          <div>อา.</div>
          <div>จ.</div>
          <div>อ.</div>
          <div>พ.</div>
          <div>พฤ.</div>
          <div>ศ.</div>
          <div>ส.</div>
        </div>

        {/* Calendar Grid cells */}
        <div className="grid grid-cols-7 gap-1 rounded-2xl overflow-hidden">
          {cells.map((cell, idx) => {
            const exp = dailyExpenses[cell.dateStr] || 0;
            return (
              <div 
                key={idx}
                onClick={() => setSelectedDateStr(cell.dateStr)}
                className={getDayCellClass(cell.dateStr, cell.isCurrentMonth)}
              >
                <span className="text-xs font-bold leading-none">{cell.dayNum}</span>
                {exp > 0 && (
                  <span className="text-[8px] font-extrabold truncate w-full text-right block leading-none">
                    ฿{exp.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </span>
                )}
              </div>
            );
          })}
        </div>

      </div>

      {/* Selected Day details section */}
      <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm space-y-4">
        
        {/* Title details */}
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h4 className="font-extrabold text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              รายการสำหรับวันที่: {new Date(selectedDateStr).toLocaleDateString('th-TH', { dateStyle: 'long' })}
            </h4>
          </div>

          <div className="flex space-x-2 text-[10px] font-bold">
            {selectedDateTotalInc > 0 && (
              <span className="text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                รับ: +฿{selectedDateTotalInc.toLocaleString()}
              </span>
            )}
            {selectedDateTotalExp > 0 && (
              <span className="text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-md">
                จ่าย: -฿{selectedDateTotalExp.toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Transaction list inside selected day */}
        <div className="space-y-2">
          {selectedDateTxs.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              ไม่มีการบันทึกรายการในวันนี้
            </div>
          ) : (
            selectedDateTxs.map((t) => {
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
                  className="flex items-center justify-between p-3 bg-slate-50/50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800/60"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${typeColor}`}>
                      {cat ? '🏷️' : t.type === 'transfer' ? '⇄' : '🎯'}
                    </div>
                    <div className="min-w-0 text-xs">
                      <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {t.note || cat?.name || (t.type === 'transfer' ? 'โอนเงิน' : 'รายการออม')}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {t.time} • {sourceWallet?.name} {targetWallet && ` ➔ ${targetWallet.name}`}
                      </p>
                    </div>
                  </div>

                  <p className={`text-xs font-black shrink-0 ${
                    t.type === 'income' ? 'text-emerald-500' : t.type === 'expense' ? 'text-rose-500' : t.type === 'transfer' ? 'text-blue-500' : 'text-purple-500'
                  }`}>
                    {amtSign} ฿{t.amount.toLocaleString()}
                  </p>
                </div>
              );
            })
          )}
        </div>

      </div>

    </div>
  );
};
