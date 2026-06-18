'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';
import { 
  TrendingUp, TrendingDown, PiggyBank, Wallet as WalletIcon, 
  AlertTriangle, CheckCircle, Sparkles, ChevronRight, ArrowUpRight 
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export const DashboardView: React.FC<{ setActiveTab: (tab: string) => void }> = ({ setActiveTab }) => {
  const { user, wallets, transactions, budgets, savingGoals, categories, theme } = useApp();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // 1. Calculations
  const totalBalance = wallets.reduce((sum, w) => sum + w.currentBalance, 0);

  // Current Month Expenses & Income
  const thisMonthTxs = transactions.filter(t => {
    const d = new Date(t.transactionDate);
    return (d.getMonth() + 1) === currentMonth && d.getFullYear() === currentYear;
  });

  const monthlyIncome = thisMonthTxs
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyExpense = thisMonthTxs
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlySavings = thisMonthTxs
    .filter(t => t.type === 'savings')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavingsRate = monthlyIncome > 0 ? ((monthlySavings / monthlyIncome) * 100).toFixed(0) : '0';

  // 2. Budget Alert Calculation
  const monthlyExpensesByCat = thisMonthTxs
    .filter(t => t.type === 'expense' && t.categoryId)
    .reduce((acc: Record<string, number>, t) => {
      const catId = t.categoryId!;
      acc[catId] = (acc[catId] || 0) + t.amount;
      return acc;
    }, {});

  const budgetStats = budgets
    .filter(b => b.month === currentMonth && b.year === currentYear)
    .map(b => {
      let spent = 0;
      let name = 'งบประมาณรวม';
      if (b.categoryId) {
        const cat = categories.find(c => c.id === b.categoryId);
        name = cat ? cat.name : 'หมวดหมู่';
        
        // Include subcategories in budget spent calculation
        const subCatIds = categories.filter(c => c.parentId === b.categoryId).map(c => c.id);
        const targetIds = [b.categoryId, ...subCatIds];
        spent = thisMonthTxs
          .filter(t => t.type === 'expense' && t.categoryId && targetIds.includes(t.categoryId))
          .reduce((sum, t) => sum + t.amount, 0);
      } else {
        spent = monthlyExpense;
      }
      
      const percent = b.amount > 0 ? (spent / b.amount) * 100 : 0;
      return { id: b.id, name, spent, amount: b.amount, percent };
    });

  const criticalBudgets = budgetStats.filter(b => b.percent >= 85);

  // 3. Goals Progress
  const activeGoals = savingGoals.map(g => {
    const percent = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
    return { ...g, percent };
  }).sort((a, b) => b.percent - a.percent);

  // 4. Expense Pie Chart Data
  const expensesByCategory = thisMonthTxs
    .filter(t => t.type === 'expense' && t.categoryId)
    .reduce((acc: Record<string, { name: string, value: number, color: string }>, t) => {
      const cat = categories.find(c => c.id === t.categoryId);
      // Find parent category if it's a subcategory
      const rootCat = cat?.parentId ? categories.find(c => c.id === cat.parentId) : cat;
      const catId = rootCat?.id || 'other';
      const catName = rootCat?.name || 'อื่นๆ';
      const catColor = rootCat?.color || '#94a3b8';

      if (!acc[catId]) {
        acc[catId] = { name: catName, value: 0, color: catColor };
      }
      acc[catId].value += t.amount;
      return acc;
    }, {});

  const pieData = Object.values(expensesByCategory);

  // 5. Area Chart Data (Daily Trend of Current Month)
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
  const dailyChartData = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const dateString = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const dayTxs = thisMonthTxs.filter(t => t.transactionDate === dateString);
    const expense = dayTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const income = dayTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);

    return {
      day: `${day}`,
      'รายจ่าย': expense,
      'รายรับ': income
    };
  });

  // 6. Messages based on rate
  const getMotivationalMessage = () => {
    const rate = parseFloat(netSavingsRate);
    if (monthlyExpense === 0) return 'เริ่มต้นบันทึกรายการแรกของเดือนนี้กันเถอะ!';
    if (rate >= 20) return 'คุณออมเงินได้ดีมากในเดือนนี้! ตั้งใจออมเพื่ออนาคตต่อไปครับ 🎉';
    if (rate >= 10) return 'เยี่ยมมาก! คุณเริ่มมีเงินออมสะสมแล้ว รักษาวินัยต่อไปนะครับ 👍';
    if (monthlyIncome > monthlyExpense) return 'ยอดใช้จ่ายยังควบคุมได้ดี พยายามเพิ่มเงินออมให้มากขึ้นอีกนิดนะครับ';
    return 'เดือนนี้ใช้จ่ายค่อนข้างเยอะ ลองเปิดดูรายงานวิเคราะห์เพื่อหาจุดที่ปรับลดงบประมาณได้ดูนะ 💡';
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* User Profile Header Card */}
      {user && (
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm flex flex-col md:flex-row items-center md:justify-between gap-4 bg-gradient-to-br from-white/60 to-white/40 dark:from-slate-900/60 dark:to-slate-900/40">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left w-full md:w-auto">
            {/* Profile Picture */}
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-brand-500/30 shadow-md flex items-center justify-center bg-slate-100 dark:bg-slate-850">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-extrabold text-brand-500 uppercase">
                    {user.name ? user.name.charAt(0) : 'U'}
                  </span>
                )}
              </div>
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" />
            </div>
            
            {/* User Info */}
            <div className="space-y-1">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 justify-center sm:justify-start">
                <h2 className="text-lg font-black text-slate-800 dark:text-slate-100">
                  สวัสดีครับ, คุณ {user.name}
                </h2>
                {user.username && (
                  <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-semibold rounded-full self-center">
                    @{user.username}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                {new Date().toLocaleDateString('th-TH', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 w-full md:w-auto">
            <div className="px-4 py-2 bg-slate-100/50 dark:bg-slate-800/45 rounded-2xl border border-slate-200/20 text-center min-w-[90px]">
              <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">กระเป๋าเงิน</p>
              <p className="text-xs font-black text-brand-500">{wallets.length} บัญชี</p>
            </div>
            <div className="px-4 py-2 bg-slate-100/50 dark:bg-slate-800/45 rounded-2xl border border-slate-200/20 text-center min-w-[90px]">
              <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">เป้าหมายการออม</p>
              <p className="text-xs font-black text-purple-500">{savingGoals.length} รายการ</p>
            </div>
            <div className="px-4 py-2 bg-slate-100/50 dark:bg-slate-800/45 rounded-2xl border border-slate-200/20 text-center min-w-[90px]">
              <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">ธุรกรรมเดือนนี้</p>
              <p className="text-xs font-black text-emerald-500">{thisMonthTxs.length} รายการ</p>
            </div>
          </div>
        </div>
      )}

      {/* Motivational Toast */}
      <div className="p-4 bg-gradient-to-r from-brand-500 to-brand-400 text-white rounded-3xl shadow-lg shadow-brand-500/15 flex items-center space-x-3 border border-brand-400">
        <div className="p-2 rounded-2xl bg-white/10">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="flex-1 text-xs md:text-sm font-semibold">
          <p className="opacity-90">สมาร์ทอินไซท์รายวัน</p>
          <p className="font-bold">{getMotivationalMessage()}</p>
        </div>
      </div>

      {/* Grid Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Wallet Balance */}
        <div className="glass-panel p-5 rounded-3xl shadow-sm border border-slate-200/40 relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition duration-300">
            <WalletIcon className="w-24 h-24" />
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            <WalletIcon className="w-4 h-4 text-brand-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider">เงินรวมทุกบัญชี</span>
          </div>
          <p className="text-xl md:text-2xl font-black mt-2.5">
            ฿{totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-brand-500 font-semibold mt-1 inline-flex items-center bg-brand-500/10 px-2 py-0.5 rounded-md">
            กระเป๋าเงิน {wallets.length} บัญชี
          </span>
        </div>

        {/* This Month Income */}
        <div className="glass-panel p-5 rounded-3xl shadow-sm border border-slate-200/40 relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition duration-300">
            <TrendingUp className="w-24 h-24 text-emerald-500" />
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider">รายรับเดือนนี้</span>
          </div>
          <p className="text-xl md:text-2xl font-black mt-2.5 text-emerald-500">
            ฿{monthlyIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-emerald-500 font-semibold mt-1 inline-flex items-center bg-emerald-500/10 px-2 py-0.5 rounded-md">
            มีนาคม
          </span>
        </div>

        {/* This Month Expense */}
        <div className="glass-panel p-5 rounded-3xl shadow-sm border border-slate-200/40 relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition duration-300">
            <TrendingDown className="w-24 h-24 text-rose-500" />
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            <TrendingDown className="w-4 h-4 text-rose-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider">รายจ่ายเดือนนี้</span>
          </div>
          <p className="text-xl md:text-2xl font-black mt-2.5 text-rose-500">
            ฿{monthlyExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-rose-500 font-semibold mt-1 inline-flex items-center bg-rose-500/10 px-2 py-0.5 rounded-md">
            เปรียบเทียบงบประมาณ
          </span>
        </div>

        {/* This Month Savings */}
        <div className="glass-panel p-5 rounded-3xl shadow-sm border border-slate-200/40 relative overflow-hidden group">
          <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition duration-300">
            <PiggyBank className="w-24 h-24 text-purple-500" />
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            <PiggyBank className="w-4 h-4 text-purple-500" />
            <span className="text-[10px] font-bold uppercase tracking-wider">ออมเงินสะสม</span>
          </div>
          <p className="text-xl md:text-2xl font-black mt-2.5 text-purple-500">
            ฿{monthlySavings.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-purple-500 font-semibold mt-1 inline-flex items-center bg-purple-500/10 px-2 py-0.5 rounded-md">
            อัตราการออม {netSavingsRate}%
          </span>
        </div>
      </div>

      {/* Cashflow and Category Chart Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend Area Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm md:text-base">แนวโน้มรายรับ-รายจ่าย</h3>
              <p className="text-[10px] text-slate-400">แสดงการใช้จ่ายรายวันในเดือนปัจจุบัน</p>
            </div>
            <button 
              onClick={() => setActiveTab('reports')} 
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 flex items-center"
            >
              <span>ดูสถิติแยกย่อย</span>
              <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
          
          <div className="h-60 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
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
                <Area type="monotone" dataKey="รายรับ" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorInc)" />
                <Area type="monotone" dataKey="รายจ่าย" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorExp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expenses Allocation Pie Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm md:text-base">หมวดหมู่ค่าใช้จ่าย</h3>
            <p className="text-[10px] text-slate-400">สัดส่วนรายจ่ายแบ่งตามหมวดหลัก</p>
          </div>

          <div className="h-44 relative flex items-center justify-center">
            {pieData.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-10">
                ยังไม่มีข้อมูลรายจ่ายเดือนนี้
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry: any, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: 'none', 
                      background: theme === 'dark' ? '#0f172a' : '#ffffff' 
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-1.5 overflow-y-auto max-h-32 no-scrollbar text-xs">
            {pieData.slice(0, 3).map((item: any, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="font-medium">{item.name}</span>
                </div>
                <span className="font-bold">฿{item.value.toLocaleString()}</span>
              </div>
            ))}
            {pieData.length > 3 && (
              <div className="text-center text-[10px] text-slate-400 pt-1">
                และอีก {pieData.length - 3} หมวดหมู่
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Budgets & Saving Goals Status Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Budgets Progress */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm md:text-base">งบประมาณควบคุม</h3>
              <p className="text-[10px] text-slate-400">การควบคุมค่าใช้จ่ายประจำหมวดหมู่</p>
            </div>
            <button 
              onClick={() => setActiveTab('budgets')} 
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 flex items-center"
            >
              <span>ทั้งหมด</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {budgetStats.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-6">
                ยังไม่ได้ตั้งงบประมาณรายเดือน
              </div>
            ) : (
              budgetStats.slice(0, 3).map((b) => {
                let barColor = 'bg-emerald-500';
                if (b.percent >= 90) barColor = 'bg-rose-500';
                else if (b.percent >= 70) barColor = 'bg-amber-500';
                
                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{b.name}</span>
                      <span className="text-slate-400">
                        ฿{b.spent.toLocaleString()} / <span className="text-slate-800 dark:text-slate-200">฿{b.amount.toLocaleString()}</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${barColor} transition-all duration-500`} 
                        style={{ width: `${Math.min(b.percent, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] text-slate-400">
                      <span>ใช้ไปแล้ว {b.percent.toFixed(0)}%</span>
                      {b.percent >= 90 && (
                        <span className="text-rose-500 font-bold flex items-center">
                          <AlertTriangle className="w-3 h-3 mr-0.5" /> ใกล้เต็มงบ
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Savings Goals Status */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200/30 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm md:text-base">เป้าหมายเงินออม</h3>
              <p className="text-[10px] text-slate-400">ความก้าวหน้าสู่เป้าหมายความฝัน</p>
            </div>
            <button 
              onClick={() => setActiveTab('savings')} 
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 flex items-center"
            >
              <span>ทั้งหมด</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {activeGoals.length === 0 ? (
              <div className="text-center text-xs text-slate-400 py-6">
                ยังไม่ได้สร้างเป้าหมายการออม
              </div>
            ) : (
              activeGoals.slice(0, 3).map((g) => (
                <div key={g.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="flex items-center">
                      <span className="mr-1.5">{g.icon || '🎯'}</span>
                      {g.name}
                    </span>
                    <span className="text-slate-400">
                      ฿{g.currentAmount.toLocaleString()} / <span className="text-slate-800 dark:text-slate-200">฿{g.targetAmount.toLocaleString()}</span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-purple-500 transition-all duration-500" 
                      style={{ width: `${Math.min(g.percent, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-400">
                    <span>ความก้าวหน้า {g.percent.toFixed(0)}%</span>
                    {g.percent >= 100 ? (
                      <span className="text-emerald-500 font-bold flex items-center">
                        <CheckCircle className="w-3 h-3 mr-0.5" /> สำเร็จแล้ว
                      </span>
                    ) : (
                      <span>เหลืออีก ฿{(g.targetAmount - g.currentAmount).toLocaleString()}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
