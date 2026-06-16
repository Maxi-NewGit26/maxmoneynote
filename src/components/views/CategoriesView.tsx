'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Category } from '../../types';
import {
  Plus, Trash2, Check, X, Search, Edit,
  // Expense icons
  Utensils, Coffee, ShoppingBag, ShoppingCart, Car, Bus, Fuel, Home,
  Zap, Wifi, Phone, Smartphone, Monitor, Gamepad2, Film, Music,
  HeartPulse, Pill, Stethoscope, GraduationCap, BookOpen, Baby,
  Shirt, Scissors, Dog, Plane, UtensilsCrossed, Wine, Pizza,
  Gift, PartyPopper, Dumbbell, Bike, ParkingCircle,
  Receipt, Wrench, Paintbrush, Hammer, Droplets, Flame,
  // Income icons
  Wallet, Briefcase, Building2, Laptop, DollarSign, Coins, Banknote,
  TrendingUp, Award, Crown, Star, Gem, HandCoins,
  // Savings icons
  PiggyBank, Target, Shield, Lock, Landmark, Vault, CircleDollarSign,
  // General
  Tag, Heart, Sparkles, Package, Truck, MapPin, Clock,
  Users, UserPlus, Globe, Sun, Moon, Cloud, Umbrella,
  type LucideIcon
} from 'lucide-react';
import Swal from 'sweetalert2';

// ──────────────────────────────────────────────────────────────
// Icon Registry: maps string name → Lucide component
// ──────────────────────────────────────────────────────────────
const ICON_MAP: Record<string, LucideIcon> = {
  // Food & Drink
  Utensils, Coffee, UtensilsCrossed, Wine, Pizza,
  // Shopping
  ShoppingBag, ShoppingCart, Gift, Shirt, Scissors, Package,
  // Transport
  Car, Bus, Fuel, Bike, Plane, Truck, ParkingCircle,
  // Home & Bills
  Home, Zap, Wifi, Droplets, Flame, Wrench, Hammer, Paintbrush,
  // Tech
  Phone, Smartphone, Monitor, Laptop, Gamepad2,
  // Entertainment
  Film, Music, PartyPopper,
  // Health
  HeartPulse, Pill, Stethoscope, Dumbbell,
  // Education
  GraduationCap, BookOpen,
  // Family
  Baby, Dog, Users, UserPlus,
  // Finance - Income
  Wallet, Briefcase, Building2, DollarSign, Coins, Banknote,
  TrendingUp, HandCoins, Receipt,
  // Rewards
  Award, Crown, Star, Gem, Sparkles,
  // Savings
  PiggyBank, Target, Shield, Lock, Landmark, Vault, CircleDollarSign,
  // General
  Tag, Heart, MapPin, Clock, Globe, Sun, Moon, Cloud, Umbrella,
};

// ──────────────────────────────────────────────────────────────
// Curated icon groups per category type
// ──────────────────────────────────────────────────────────────
interface IconGroup {
  label: string;
  icons: string[];
}

const EXPENSE_ICON_GROUPS: IconGroup[] = [
  { label: '🍔 อาหาร', icons: ['Utensils', 'Coffee', 'UtensilsCrossed', 'Wine', 'Pizza', 'Flame'] },
  { label: '🛍️ ช้อปปิ้ง', icons: ['ShoppingBag', 'ShoppingCart', 'Gift', 'Shirt', 'Scissors', 'Package'] },
  { label: '🚗 เดินทาง', icons: ['Car', 'Bus', 'Fuel', 'Bike', 'Plane', 'Truck', 'ParkingCircle'] },
  { label: '🏠 ที่พัก/บิล', icons: ['Home', 'Zap', 'Wifi', 'Droplets', 'Wrench', 'Hammer', 'Paintbrush'] },
  { label: '📱 เทคโนโลยี', icons: ['Phone', 'Smartphone', 'Monitor', 'Laptop', 'Gamepad2'] },
  { label: '🎬 บันเทิง', icons: ['Film', 'Music', 'PartyPopper'] },
  { label: '❤️ สุขภาพ', icons: ['HeartPulse', 'Pill', 'Stethoscope', 'Dumbbell'] },
  { label: '📚 การศึกษา', icons: ['GraduationCap', 'BookOpen'] },
  { label: '👨‍👩‍👧 ครอบครัว', icons: ['Baby', 'Dog', 'Users', 'UserPlus'] },
  { label: '✨ อื่นๆ', icons: ['Tag', 'Heart', 'MapPin', 'Clock', 'Globe', 'Umbrella'] },
];

const INCOME_ICON_GROUPS: IconGroup[] = [
  { label: '💼 รายได้หลัก', icons: ['Wallet', 'Briefcase', 'Building2', 'Laptop'] },
  { label: '💰 การเงิน', icons: ['DollarSign', 'Coins', 'Banknote', 'TrendingUp', 'HandCoins', 'Receipt'] },
  { label: '🏆 รางวัล', icons: ['Award', 'Crown', 'Star', 'Gem', 'Sparkles', 'Gift'] },
];

const SAVINGS_ICON_GROUPS: IconGroup[] = [
  { label: '🐷 การออม', icons: ['PiggyBank', 'Vault', 'CircleDollarSign', 'Coins'] },
  { label: '🎯 เป้าหมาย', icons: ['Target', 'Shield', 'Lock', 'Landmark'] },
  { label: '📈 การลงทุน', icons: ['TrendingUp', 'Banknote', 'DollarSign', 'Gem'] },
];

// Helper to render a Lucide icon from its string name
export const renderIcon = (iconName: string, className: string = 'w-4 h-4') => {
  const IconComp = ICON_MAP[iconName];
  if (!IconComp) return <Tag className={className} />;
  return <IconComp className={className} />;
};

export const CategoriesView: React.FC = () => {
  const { categories, addCategory, updateCategory, deleteCategory, theme } = useApp();
  const [activeType, setActiveType] = useState<'expense' | 'income' | 'savings'>('expense');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  
  const [name, setName] = useState<string>('');
  const [parentId, setParentId] = useState<string>('');
  const [color, setColor] = useState<string>('#f43f5e');
  const [icon, setIcon] = useState<string>('Utensils');
  const [iconSearch, setIconSearch] = useState<string>('');

  const colors = [
    '#f43f5e', // Rose
    '#ef4444', // Red
    '#f97316', // Orange
    '#f59e0b', // Amber
    '#eab308', // Yellow
    '#84cc16', // Lime
    '#10b981', // Emerald
    '#14b8a6', // Teal
    '#06b6d4', // Cyan
    '#0ea5e9', // Sky
    '#3b82f6', // Blue
    '#6366f1', // Indigo
    '#8b5cf6', // Violet
    '#a855f7', // Purple
    '#d946ef', // Fuchsia
    '#ec4899', // Pink
  ];

  // Get icon groups for current type
  const iconGroups = useMemo(() => {
    switch (activeType) {
      case 'income': return INCOME_ICON_GROUPS;
      case 'savings': return SAVINGS_ICON_GROUPS;
      default: return EXPENSE_ICON_GROUPS;
    }
  }, [activeType]);

  // Filtered icons based on search
  const filteredIconGroups = useMemo(() => {
    if (!iconSearch.trim()) return iconGroups;
    const term = iconSearch.toLowerCase();
    return iconGroups
      .map(group => ({
        ...group,
        icons: group.icons.filter(name => name.toLowerCase().includes(term))
      }))
      .filter(group => group.icons.length > 0);
  }, [iconGroups, iconSearch]);

  const parentCategories = categories.filter(c => c.type === activeType && !c.parentId);

  // Set default icon when switching type
  const handleTypeChange = (type: 'expense' | 'income' | 'savings') => {
    setActiveType(type);
    setShowAddForm(false);
    setEditingCategoryId(null);
    // Set default icon for each type
    if (type === 'expense') setIcon('Utensils');
    else if (type === 'income') setIcon('Wallet');
    else setIcon('PiggyBank');
  };

  const handleEditClick = (c: Category) => {
    setEditingCategoryId(c.id);
    setName(c.name);
    setParentId(c.parentId || '');
    setIcon(c.icon);
    setColor(c.color || '#f43f5e');
    setShowAddForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      Swal.fire('กรุณาระบุชื่อหมวดหมู่', '', 'warning');
      return;
    }

    try {
      if (!editingCategoryId) {
        await addCategory({
          name,
          type: activeType,
          parentId: parentId || undefined,
          icon: icon,
          color: parentId ? '#cbd5e1' : color,
        });

        Swal.fire({
          icon: 'success',
          title: 'สร้างหมวดหมู่สำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      } else {
        await updateCategory(editingCategoryId, {
          name,
          parentId: parentId || undefined,
          icon: icon,
          color: parentId ? '#cbd5e1' : color,
        });

        Swal.fire({
          icon: 'success',
          title: 'แก้ไขหมวดหมู่สำเร็จ',
          timer: 1000,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      }

      setName('');
      setParentId('');
      setIconSearch('');
      setEditingCategoryId(null);
      setShowAddForm(false);
    } catch (err: any) {
      Swal.fire('ล้มเหลว', err.message, 'error');
    }
  };

  const handleDelete = (id: string, cName: string) => {
    Swal.fire({
      title: `ลบหมวดหมู่ "${cName}"?`,
      text: "หมวดหมู่ย่อยและธุรกรรมในประวัติที่ใช้หมวดหมู่นี้จะได้รับผลกระทบ",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      confirmButtonText: 'ยืนยันลบ',
      cancelButtonText: 'ยกเลิก',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then(async (result) => {
      if (result.isConfirmed) {
        await deleteCategory(id);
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

  return (
    <div className="space-y-6 animate-slide-up pb-10">
      
      {/* Tab select & Add action */}
      <div className="flex justify-between items-center">
        <div className="flex space-x-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl">
          <button
            onClick={() => handleTypeChange('expense')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeType === 'expense' 
                ? 'bg-white dark:bg-slate-800 text-rose-500 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            รายจ่าย
          </button>
          <button
            onClick={() => handleTypeChange('income')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeType === 'income' 
                ? 'bg-white dark:bg-slate-800 text-emerald-500 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            รายรับ
          </button>
          <button
            onClick={() => handleTypeChange('savings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeType === 'savings' 
                ? 'bg-white dark:bg-slate-800 text-purple-500 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            การออม
          </button>
        </div>

        <button
          onClick={() => {
            if (showAddForm) {
              setName('');
              setParentId('');
              setEditingCategoryId(null);
            }
            setShowAddForm(!showAddForm);
          }}
          className="px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-2xl text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAddForm ? 'ปิดฟอร์ม' : 'เพิ่มหมวดหมู่'}</span>
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="glass-panel p-6 rounded-3xl border border-slate-200/45 dark:border-slate-800/80 space-y-5 animate-scale-in">
          <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest">
            {editingCategoryId ? 'แก้ไขข้อมูลหมวดหมู่' : 'ข้อมูลหมวดหมู่'} ({activeType === 'expense' ? 'รายจ่าย' : activeType === 'income' ? 'รายรับ' : 'การออม'})
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Category Name */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">ชื่อหมวดหมู่</label>
              <input
                type="text"
                required
                placeholder="เช่น อาหารกลางวัน, ค่าของเล่น"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition"
              />
            </div>

            {/* Parent Category (Optional) */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">หมวดหมู่หลัก (เว้นว่างหากเป็นหมวดหมู่หลัก)</label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full p-3 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition"
              >
                <option value="">-- เป็นหมวดหมู่หลัก --</option>
                {parentCategories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

          </div>

          {/* ──────── Icon Picker ──────── */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
              เลือกไอคอน
            </label>

            {/* Selected icon preview */}
            <div className="flex items-center gap-3 mb-3">
              <div 
                className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300"
                style={{ 
                  backgroundColor: parentId ? '#cbd5e1' : color,
                  boxShadow: `0 8px 20px -6px ${parentId ? '#cbd5e1' : color}80`
                }}
              >
                {renderIcon(icon, 'w-6 h-6 text-white')}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">{icon}</p>
                <p className="text-[10px] text-slate-400">ไอคอนที่เลือก</p>
              </div>
            </div>

            {/* Search icons */}
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="ค้นหาไอคอน..."
                value={iconSearch}
                onChange={(e) => setIconSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-100/50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 transition"
              />
            </div>

            {/* Icon groups */}
            <div className="max-h-56 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
              {filteredIconGroups.map((group) => (
                <div key={group.label}>
                  <p className="text-[10px] font-bold text-slate-400 mb-1.5">{group.label}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.icons.map((iconName) => {
                      const isSelected = icon === iconName;
                      return (
                        <button
                          type="button"
                          key={iconName}
                          onClick={() => setIcon(iconName)}
                          title={iconName}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                            isSelected 
                              ? 'text-white scale-110 shadow-lg ring-2 ring-white/50 dark:ring-slate-700/50' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 hover:scale-105'
                          }`}
                          style={isSelected ? { 
                            backgroundColor: parentId ? '#94a3b8' : color,
                            boxShadow: `0 4px 12px -2px ${parentId ? '#94a3b8' : color}60`
                          } : undefined}
                        >
                          {renderIcon(iconName, 'w-4 h-4')}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {filteredIconGroups.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">ไม่พบไอคอนที่ค้นหา</p>
              )}
            </div>
          </div>

          {/* Color - Only for main categories */}
          {!parentId && (
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">สีประจำหมวดหมู่</label>
              <div className="flex flex-wrap gap-2">
                {colors.map(c => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-7 h-7 rounded-full transition-all duration-200 cursor-pointer flex items-center justify-center ${
                      color === c ? 'scale-110 shadow-md ring-2 ring-white dark:ring-slate-900' : 'opacity-85 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ 
                      backgroundColor: c,
                      boxShadow: color === c ? `0 4px 12px -2px ${c}80` : undefined
                    }}
                  >
                    {color === c && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex space-x-2">
            <button
              type="submit"
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl text-xs transition cursor-pointer shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30"
            >
              {editingCategoryId ? 'บันทึกการแก้ไข' : 'เพิ่มหมวดหมู่'}
            </button>
            {editingCategoryId && (
              <button
                type="button"
                onClick={() => {
                  setName('');
                  setParentId('');
                  setEditingCategoryId(null);
                  setShowAddForm(false);
                }}
                className="px-6 py-3 bg-slate-400 hover:bg-slate-500 text-white font-bold rounded-2xl text-xs transition cursor-pointer shadow-md"
              >
                ยกเลิก
              </button>
            )}
          </div>
        </form>
      )}

      {/* Categories Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {parentCategories.map((cat) => {
          const subCats = categories.filter(c => c.parentId === cat.id);

          return (
            <div 
              key={cat.id} 
              className="glass-panel p-5 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm space-y-4 hover:shadow-md transition-shadow duration-300"
            >
              
              {/* Parent Category Header */}
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div 
                    className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-md transition-transform duration-200 hover:scale-105" 
                    style={{ 
                      backgroundColor: cat.color,
                      boxShadow: `0 6px 16px -4px ${cat.color}50`
                    }}
                  >
                    {renderIcon(cat.icon || 'Tag', 'w-5 h-5 text-white')}
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                    {cat.name}
                  </h4>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => handleEditClick(cat)}
                    className="p-1.5 text-slate-400 hover:text-brand-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition cursor-pointer"
                    title="แก้ไขหมวดหมู่หลัก"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id, cat.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/50 transition cursor-pointer"
                    title="ลบหมวดหมู่หลัก"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Subcategories list */}
              <div className="space-y-2">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">หมวดหมู่ย่อย</p>
                {subCats.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">ไม่มีหมวดหมู่ย่อย</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {subCats.map(sub => (
                      <span 
                        key={sub.id} 
                        className="inline-flex items-center pl-2 pr-1 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full text-[10px] font-semibold text-slate-600 dark:text-slate-300 transition"
                      >
                        <span className="mr-1 opacity-60">
                          {renderIcon(sub.icon || 'Tag', 'w-3 h-3')}
                        </span>
                        {sub.name}
                        <button
                          onClick={() => handleEditClick(sub)}
                          className="ml-1.5 text-slate-400 hover:text-brand-500 cursor-pointer"
                          title="แก้ไขหมวดหมู่ย่อย"
                        >
                          ✎
                        </button>
                        <button 
                          onClick={() => handleDelete(sub.id, sub.name)}
                          className="ml-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="ลบหมวดหมู่ย่อย"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>

      {parentCategories.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <div className="w-16 h-16 mx-auto mb-4 rounded-3xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            {renderIcon(activeType === 'expense' ? 'ShoppingBag' : activeType === 'income' ? 'Wallet' : 'PiggyBank', 'w-8 h-8')}
          </div>
          <p className="text-sm font-bold mb-1">ยังไม่มีหมวดหมู่{activeType === 'expense' ? 'รายจ่าย' : activeType === 'income' ? 'รายรับ' : 'การออม'}</p>
          <p className="text-xs">กดปุ่ม &quot;เพิ่มหมวดหมู่&quot; เพื่อเริ่มสร้างหมวดหมู่แรกของคุณ</p>
        </div>
      )}

    </div>
  );
};
