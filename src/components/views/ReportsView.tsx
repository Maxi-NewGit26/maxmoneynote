'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  BarChart3, PieChart as PieIcon, LineChart as LineIcon, 
  ArrowUpRight, ArrowDownRight, Sparkles, TrendingUp, HelpCircle 
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend,
  PieChart, Pie, Cell, LineChart, Line 
} from 'recharts';

export const ReportsView: React.FC = () => {
  const { transactions, categories, theme } = useApp();
  const [reportRange, setReportRange] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // 1. Filter Transactions for Analysis
  const expenses = transactions.filter(t => t.type === 'expense');
  const income = transactions.filter(t => t.type === 'income');
  const savings = transactions.filter(t => t.type === 'savings');

  // CURRENT MONTH
  const thisMonthExpenses = expenses.filter(t => {
    const d = new Date(t.transactionDate);
    return (d.getMonth() + 1) === currentMonth && d.getFullYear() === currentYear;
  });
  const thisMonthIncome = income.filter(t => {
    const d = new Date(t.transactionDate);
    return (d.getMonth() + 1) === currentMonth && d.getFullYear() === currentYear;
  });
  const thisMonthSavings = savings.filter(t => {
    const d = new Date(t.transactionDate);
    return (d.getMonth() + 1) === currentMonth && d.getFullYear() === currentYear;
  });

  const totalThisMonthExp = thisMonthExpenses.reduce((s, t) => s + t.amount, 0);
  const totalThisMonthInc = thisMonthIncome.reduce((s, t) => s + t.amount, 0);
  const totalThisMonthSav = thisMonthSavings.reduce((s, t) => s + t.amount, 0);

  // PREVIOUS MONTH
  const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

  const lastMonthExpenses = expenses.filter(t => {
    const d = new Date(t.transactionDate);
    return (d.getMonth() + 1) === prevMonth && d.getFullYear() === prevYear;
  });
  const totalLastMonthExp = lastMonthExpenses.reduce((s, t) => s + t.amount, 0);

  // 2. Daily Average Calculations
  const daysPassed = now.getDate();
  const averageDailySpend = daysPassed > 0 ? (totalThisMonthExp / daysPassed) : 0;

  // Savings rate
  const savingsRate = totalThisMonthInc > 0 ? ((totalThisMonthSav / totalThisMonthInc) * 100) : 0;

  // 3. MoM comparison rate
  const momExpenseChange = totalLastMonthExp > 0 
    ? ((totalThisMonthExp - totalLastMonthExp) / totalLastMonthExp) * 100 
    : 0;

  // 4. Top 5 Categories list
  const categoryExpensesMap = thisMonthExpenses.reduce((acc: Record<string, number>, t) => {
    if (t.categoryId) {
      const cat = categories.find(c => c.id === t.categoryId);
      const rootCat = cat?.parentId ? categories.find(c => c.id === cat.parentId) : cat;
      const catId = rootCat?.id || 'other';
      acc[catId] = (acc[catId] || 0) + t.amount;
    }
    return acc;
  }, {});

  const topCategories = Object.entries(categoryExpensesMap)
    .map(([id, val]) => {
      const cat = categories.find(c => c.id === id);
      return {
        id,
        name: cat ? cat.name : 'อื่นๆ',
        amount: val,
        color: cat ? cat.color : '#94a3b8',
        percent: totalThisMonthExp > 0 ? (val / totalThisMonthExp) * 100 : 0
      };
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  // 5. Recharts Bar Data: Last 6 Months Comparison
  const monthsThai = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const barChartData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(now.getMonth() - 5 + i);
    const m = d.getMonth() + 1;
    const y = d.getFullYear();

    const mExp = expenses.filter(t => {
      const txD = new Date(t.transactionDate);
      return (txD.getMonth() + 1) === m && txD.getFullYear() === y;
    }).reduce((sum, t) => sum + t.amount, 0);

    const mInc = income.filter(t => {
      const txD = new Date(t.transactionDate);
      return (txD.getMonth() + 1) === m && txD.getFullYear() === y;
    }).reduce((sum, t) => sum + t.amount, 0);

    return {
      name: `${monthsThai[m - 1]}`,
      'รายรับ': mInc,
      'รายจ่าย': mExp
    };
  });

  // Pie chart data
  const pieChartData = topCategories.map(c => ({
    name: c.name,
    value: c.amount,
    color: c.color
  }));

  // 6. Cumulative Spending Line Chart Data
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  let cumulativeSum = 0;
  const lineChartData = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const dateString = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayExpenses = thisMonthExpenses
      .filter(t => t.transactionDate === dateString)
      .reduce((sum, t) => sum + t.amount, 0);
    
    cumulativeSum += dayExpenses;

    return {
      day: `${day}`,
      'ยอดสะสม': cumulativeSum
    };
  });

  // 7. Dynamic smart insights
  const getSmartInsights = () => {
    const list = [];
    if (momExpenseChange > 0) {
      list.push(`เดือนนี้คุณมียอดรายจ่ายเพิ่มขึ้นจากเดือนก่อนหน้า ${momExpenseChange.toFixed(0)}% ลองทบทวนการช้อปปิ้งที่ไม่จำเป็นครับ`);
    } else if (momExpenseChange < 0) {
      list.push(`ยอดเยี่ยม! คุณควบคุมรายจ่ายได้ดีมาก ลดลงจากเดือนที่แล้ว ${Math.abs(momExpenseChange).toFixed(0)}% รักษามาตรฐานนี้นะครับ`);
    }

    if (savingsRate >= 10) {
      list.push(`คุณมีอัตราการออมอยู่ที่ ${savingsRate.toFixed(0)}% ของรายได้ ถือว่ารักษาระเบียบวินัยการออมได้น่าประทับใจ`);
    } else {
      list.push(`อัตราการออมอยู่ที่ ${savingsRate.toFixed(0)}% ลองท้าทายตนเองโดยการแบ่งออม 10% ทันทีที่เงินเดือนออกนะครับ`);
    }

    // High food expenses check
    const foodExp = topCategories.find(c => c.name === 'อาหาร');
    if (foodExp && foodExp.percent > 40) {
      list.push(`สัดส่วนค่าอาหารสูงถึง ${foodExp.percent.toFixed(0)}% ของรายจ่ายทั้งหมด ลองทำอาหารทานเองในบางมื้อเพื่อเซฟงบเพิ่ม`);
    }

    return list;
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Report Range selector */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-sm md:text-base">รายงานวิเคราะห์ทางการเงิน</h3>
          <p className="text-[10px] text-slate-400">เปรียบเทียบพฤติกรรมการใช้จ่ายและติดตามเป้าหมายการออมเงิน</p>
        </div>
        
        <div className="flex space-x-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setReportRange(range)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-bold capitalize transition cursor-pointer ${
                reportRange === range 
                  ? 'bg-white dark:bg-slate-800 text-brand-500 shadow-sm' 
                  : 'text-slate-500 dark:text-slate-450'
              }`}
            >
              {range === 'daily' ? 'รายวัน' : range === 'weekly' ? 'รายสัปดาห์' : range === 'monthly' ? 'รายเดือน' : 'รายปี'}
            </button>
          ))}
        </div>
      </div>

      {/* MoM and Daily stats panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Month on month comparisons */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 relative overflow-hidden flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">เปรียบเทียบเดือนก่อนหน้า</span>
          <p className="text-2xl font-black mt-2">
            ฿{totalThisMonthExp.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
          <div className="mt-2.5 flex items-center text-xs font-semibold">
            {momExpenseChange >= 0 ? (
              <span className="text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-md flex items-center">
                <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                ใช้จ่ายเพิ่มขึ้น {momExpenseChange.toFixed(0)}%
              </span>
            ) : (
              <span className="text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md flex items-center">
                <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />
                ใช้จ่ายลดลง {Math.abs(momExpenseChange).toFixed(0)}%
              </span>
            )}
          </div>
        </div>

        {/* Average Daily Spent */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 relative overflow-hidden flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ค่าใช้จ่ายเฉลี่ยรายวัน</span>
          <p className="text-2xl font-black mt-2 text-slate-800 dark:text-slate-200">
            ฿{averageDailySpend.toLocaleString(undefined, { maximumFractionDigits: 0 })} / วัน
          </p>
          <span className="text-[10px] text-slate-400 mt-2.5 block">คำนวณจาก {daysPassed} วันที่ผ่านมาของเดือนนี้</span>
        </div>

        {/* Savings Rate progress */}
        <div className="glass-panel p-5 rounded-3xl border border-slate-200/40 relative overflow-hidden flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">อัตราส่วนการออมเงิน</span>
          <p className="text-2xl font-black mt-2 text-purple-500">
            {savingsRate.toFixed(0)}%
          </p>
          <span className="text-[10px] text-slate-400 mt-2.5 block">
            เงินออมทั้งหมด ฿{totalThisMonthSav.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
        </div>

      </div>

      {/* Visual Chart Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Double Bar Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 lg:col-span-2 space-y-4">
          <div>
            <h4 className="font-extrabold text-sm md:text-base">เปรียบเทียบรายรับ-รายจ่ายย้อนหลัง</h4>
            <p className="text-[10px] text-slate-400">ประวัติเปรียบเทียบรายได้และรายจ่ายสะสมในรอบ 6 เดือนที่ผ่านมา</p>
          </div>
          
          <div className="h-60 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 4px 20px -2px rgba(0,0,0,0.1)',
                    background: theme === 'dark' ? '#0f172a' : '#ffffff',
                    color: theme === 'dark' ? '#f1f5f9' : '#0f172a'
                  }} 
                />
                <Legend iconType="circle" fontSize={10} />
                <Bar dataKey="รายรับ" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="รายจ่าย" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Categories Progress bar listing */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div>
            <h4 className="font-extrabold text-sm md:text-base">5 อันดับรายจ่ายสูงสุด</h4>
            <p className="text-[10px] text-slate-400">หมวดหมู่ที่คุณใช้จ่ายเยอะที่สุดเดือนนี้</p>
          </div>

          <div className="space-y-4 my-2 flex-1 flex flex-col justify-center">
            {topCategories.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-10">
                ยังไม่มีข้อมูลรายจ่ายประจำเดือนนี้
              </div>
            ) : (
              topCategories.map((c) => (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{c.name}</span>
                    <span className="text-slate-400">
                      ฿{c.amount.toLocaleString()} ({c.percent.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-850 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500"
                      style={{ 
                        width: `${c.percent}%`,
                        backgroundColor: c.color 
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Cumulative trend and smart insights row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Cumulative Line Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 lg:col-span-2 space-y-4">
          <div>
            <h4 className="font-extrabold text-sm md:text-base">ยอดสะสมการใช้เงินรายวัน</h4>
            <p className="text-[10px] text-slate-400">กราฟความเร็วในการไหลออกของยอดสะสมรายวันตลอดเดือนนี้</p>
          </div>

          <div className="h-60 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    background: theme === 'dark' ? '#0f172a' : '#ffffff',
                    color: theme === 'dark' ? '#f1f5f9' : '#0f172a'
                  }} 
                />
                <Line type="monotone" dataKey="ยอดสะสม" stroke="#8b5cf6" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Smart Advisor AI Insights list */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 space-y-4">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-xl bg-brand-500/10 text-brand-500">
              <Sparkles className="w-4 h-4" />
            </span>
            <h4 className="font-extrabold text-sm md:text-base">Smart Insights</h4>
          </div>

          <div className="space-y-3">
            {getSmartInsights().map((insight, i) => (
              <div 
                key={i} 
                className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200/30 dark:border-slate-800 rounded-2xl text-xs leading-relaxed flex items-start space-x-2.5 animate-scale-in"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                <p className="text-slate-600 dark:text-slate-350">{insight}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
