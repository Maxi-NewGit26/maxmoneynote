'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, Calendar, Clock, DollarSign, Wallet, FileText, Image as ImageIcon, 
  Tag, Plus, Check, ArrowRight, Loader2, Sparkles 
} from 'lucide-react';
import { renderIcon } from './views/CategoriesView';
import Swal from 'sweetalert2';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, onClose }) => {
  const { 
    wallets, categories, addTransaction, theme 
  } = useApp();

  const [type, setType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [amount, setAmount] = useState<string>('');
  const [walletId, setWalletId] = useState<string>('');
  const [toWalletId, setToWalletId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [subCategoryId, setSubCategoryId] = useState<string>('');
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string>('');
  
  // OCR states
  const [isOcrScanning, setIsOcrScanning] = useState<boolean>(false);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Suggested tags
  const popularTags = ['ของกิน', 'งาน', 'บ้าน', 'ท่องเที่ยว', 'ครอบครัว', 'สุขภาพ'];

  // Initialize dates
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      setDate(today.toISOString().split('T')[0]);
      setTime(today.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false }));
      
      // Select default wallet if available
      if (wallets.length > 0) {
        setWalletId(wallets[0].id);
        if (wallets.length > 1) {
          setToWalletId(wallets[1].id);
        }
      }
      
      // Clear inputs
      setAmount('');
      setCategoryId('');
      setSubCategoryId('');
      setNote('');
      setTags([]);
      setReceiptPreview(null);
    }
  }, [isOpen, wallets]);

  // Select first category based on type
  useEffect(() => {
    const typeCats = categories.filter(c => c.type === type && !c.parentId);
    if (typeCats.length > 0 && !categoryId) {
      setCategoryId(typeCats[0].id);
    }
  }, [type, categories, categoryId]);

  if (!isOpen) return null;

  const parentCategories = categories.filter(c => c.type === (type === 'transfer' ? 'expense' : type) && !c.parentId);
  const subCategories = categories.filter(c => c.parentId === categoryId);

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = tagInput.trim().replace(',', '');
      if (val && !tags.includes(val)) {
        setTags([...tags, val]);
      }
      setTagInput('');
    }
  };

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      setTags(tags.filter(t => t !== tag));
    } else {
      setTags([...tags, tag]);
    }
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      Swal.fire('ไฟล์ใหญ่เกินไป', 'กรุณาเลือกไฟล์ที่มีขนาดไม่เกิน 10MB', 'warning');
      return;
    }

    // Show preview and trigger OCR
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Result = reader.result as string;
      setReceiptPreview(base64Result);
      triggerOcrScan(base64Result, file.type);
    };
    reader.readAsDataURL(file);
  };

  const triggerOcrScan = async (imageBase64: string, mimeType: string) => {
    setIsOcrScanning(true);
    
    try {
      const response = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType }),
      });

      const result = await response.json();
      setIsOcrScanning(false);

      if (!result.success) {
        Swal.fire({
          icon: 'warning',
          title: 'ไม่สามารถอ่านใบเสร็จได้',
          text: result.error || 'กรุณาลองถ่ายรูปใหม่ให้ชัดเจนขึ้น',
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
        });
        return;
      }

      // Build detail HTML for SweetAlert
      const detailParts: string[] = [];
      if (result.amount) detailParts.push(`<p><strong>💰 จำนวนเงิน:</strong> ${Number(result.amount).toLocaleString()} บาท</p>`);
      if (result.merchant) detailParts.push(`<p><strong>🏪 ร้านค้า/ผู้รับเงิน:</strong> ${result.merchant}</p>`);
      if (result.categoryGuess) detailParts.push(`<p><strong>📂 หมวดหมู่แนะนำ:</strong> ${result.categoryGuess}</p>`);
      if (result.date) detailParts.push(`<p><strong>📅 วันที่:</strong> ${result.date}</p>`);
      if (result.time) detailParts.push(`<p><strong>🕐 เวลา:</strong> ${result.time}</p>`);
      if (result.items && result.items.length > 0) {
        detailParts.push(`<p><strong>📋 รายการ:</strong></p><ul class="text-xs text-left pl-4" style="list-style:disc">${result.items.slice(0, 5).map((item: string) => `<li>${item}</li>`).join('')}${result.items.length > 5 ? `<li>...และอีก ${result.items.length - 5} รายการ</li>` : ''}</ul>`);
      }
      if (result.note) detailParts.push(`<p><strong>📝 หมายเหตุ:</strong> ${result.note}</p>`);

      const typeLabel = result.type === 'income' ? '💵 รายรับ' : result.type === 'transfer' ? '🔄 โอนเงิน' : '💸 รายจ่าย';
      detailParts.push(`<p><strong>📊 ประเภท:</strong> ${typeLabel}</p>`);

      Swal.fire({
        title: 'AI สแกนใบเสร็จสำเร็จ! 🎉',
        html: `<div class="text-left space-y-1.5 text-sm">${detailParts.join('')}</div>`,
        icon: 'success',
        showCancelButton: true,
        confirmButtonText: '✨ กรอกข้อมูลอัตโนมัติ',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#0ea5e9',
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      }).then((dialogResult) => {
        if (dialogResult.isConfirmed) {
          // Auto-fill amount
          if (result.amount) {
            setAmount(String(result.amount));
          }

          // Auto-fill type
          if (result.type === 'income' || result.type === 'expense' || result.type === 'transfer') {
            setType(result.type);
          }

          // Auto-fill date
          if (result.date) {
            setDate(result.date);
          }

          // Auto-fill time
          if (result.time) {
            setTime(result.time);
          }

          // Auto-fill note
          if (result.note || result.merchant) {
            setNote(result.note || result.merchant);
          }

          // Smart category matching — find best match from user's existing categories
          if (result.categoryGuess) {
            const guess = result.categoryGuess.toLowerCase();
            const categoryType = result.type === 'transfer' ? 'expense' : (result.type || 'expense');
            
            // Try exact match first, then partial match
            const exactMatch = categories.find(
              c => c.name.toLowerCase() === guess && c.type === categoryType
            );
            const partialMatch = !exactMatch && categories.find(
              c => (c.name.toLowerCase().includes(guess) || guess.includes(c.name.toLowerCase())) && c.type === categoryType
            );
            
            const matchedCat = exactMatch || partialMatch;
            if (matchedCat) {
              // If it's a subcategory, set parent and sub
              if (matchedCat.parentId) {
                setCategoryId(matchedCat.parentId);
                setSubCategoryId(matchedCat.id);
              } else {
                setCategoryId(matchedCat.id);
                setSubCategoryId('');
              }
            }
          }
        }
      });
    } catch (error: any) {
      setIsOcrScanning(false);
      console.error('OCR Error:', error);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: 'ไม่สามารถเชื่อมต่อกับระบบ AI ได้ กรุณาตรวจสอบการเชื่อมต่อและลองใหม่',
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Swal.fire('จำนวนเงินไม่ถูกต้อง', 'กรุณาระบุจำนวนเงินที่เป็นตัวเลขมากกว่า 0', 'error');
      return;
    }

    if (!walletId) {
      Swal.fire('กรุณาเลือกกระเป๋าเงิน', '', 'warning');
      return;
    }

    if (type === 'transfer' && walletId === toWalletId) {
      Swal.fire('โอนเงินล้มเหลว', 'กระเป๋าต้นทางและปลายทางต้องไม่ซ้ำกัน', 'warning');
      return;
    }

    try {
      const selectedCategory = type === 'transfer' ? undefined : (subCategoryId || categoryId);
      
      await addTransaction({
        type,
        amount: parsedAmount,
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : undefined,
        categoryId: selectedCategory,
        transactionDate: date,
        time,
        note,
        receiptImage: receiptPreview || undefined,
        tags
      });

      Swal.fire({
        icon: 'success',
        title: 'บันทึกรายการสำเร็จ',
        timer: 1000,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
      
      onClose();
    } catch (err: any) {
      Swal.fire('บันทึกผิดพลาด', err.message, 'error');
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm z-50 animate-fade-in">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden animate-scale-in max-h-[90vh] flex flex-col border border-slate-200/50 dark:border-slate-800">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg bg-brand-500/10 text-brand-500">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="font-extrabold text-base">บันทึกธุรกรรมด่วน</h2>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 no-scrollbar">
          
          {/* Big Type Buttons (Expense, Income, Transfer) */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => { setType('expense'); setCategoryId(''); }}
              className={`py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer text-center ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200/60'
              }`}
            >
              รายจ่าย
            </button>
            <button
              type="button"
              onClick={() => { setType('income'); setCategoryId(''); }}
              className={`py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer text-center ${
                type === 'income'
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200/60'
              }`}
            >
              รายรับ
            </button>
            <button
              type="button"
              onClick={() => setType('transfer')}
              className={`py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer text-center ${
                type === 'transfer'
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200/60'
              }`}
            >
              โอนเงิน
            </button>
          </div>

          {/* Amount input */}
          <div className="relative bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">จำนวนเงิน (บาท)</span>
            <div className="flex items-center">
              <span className={`text-2xl font-black mr-2 ${
                type === 'income' ? 'text-emerald-500' : type === 'expense' ? 'text-rose-500' : 'text-blue-500'
              }`}>
                {type === 'income' ? '+' : type === 'expense' ? '-' : '⇄'}
              </span>
              <input
                type="number"
                pattern="[0-9]*"
                inputMode="decimal"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full text-2xl font-black bg-transparent border-none outline-none focus:ring-0 p-0 text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Wallets Selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center">
                <Wallet className="w-3.5 h-3.5 mr-1" />
                {type === 'transfer' ? 'กระเป๋าต้นทาง' : 'กระเป๋าเงิน'}
              </label>
              <select
                required
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">-- เลือกกระเป๋าเงิน --</option>
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} (฿{w.currentBalance.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            {/* Target Wallet - Only for Transfers */}
            {type === 'transfer' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center">
                  <ArrowRight className="w-3.5 h-3.5 mr-1 text-blue-500" />
                  กระเป๋าปลายทาง
                </label>
                <select
                  required
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">-- เลือกกระเป๋าเงิน --</option>
                  {wallets.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.name} (฿{w.currentBalance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Categories Selector - Omit for transfers */}
          {type !== 'transfer' && (
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">หมวดหมู่หลัก</label>
                <div className="grid grid-cols-4 gap-2">
                  {parentCategories.map((cat) => {
                    const isSelected = categoryId === cat.id;
                    return (
                      <button
                        type="button"
                        key={cat.id}
                        onClick={() => { setCategoryId(cat.id); setSubCategoryId(''); }}
                        className={`p-2 rounded-2xl text-center flex flex-col items-center justify-center border transition-all cursor-pointer ${
                          isSelected 
                            ? 'bg-brand-500 text-white border-brand-500 scale-105 shadow-md shadow-brand-500/10' 
                            : 'bg-slate-50 text-slate-600 dark:bg-slate-950 dark:text-slate-400 border-slate-200/50 dark:border-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span className="mb-1">
                          {renderIcon(cat.icon || 'Tag', `w-5 h-5 ${isSelected ? 'text-white' : ''}`)}
                        </span>
                        <span className="text-[10px] font-bold truncate w-full">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subcategories Selector */}
              {subCategories.length > 0 && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">หมวดหมู่ย่อย</label>
                  <div className="flex flex-wrap gap-1.5">
                    {subCategories.map((sub) => {
                      const isSelected = subCategoryId === sub.id;
                      return (
                        <button
                          type="button"
                          key={sub.id}
                          onClick={() => setSubCategoryId(sub.id)}
                          className={`py-1.5 px-3 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                            isSelected 
                              ? 'bg-slate-800 border-slate-800 text-white dark:bg-slate-100 dark:border-slate-100 dark:text-slate-900' 
                              : 'bg-slate-50 border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          {sub.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Date & Time fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1" />
                วันที่
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1" />
                เวลา
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Receipt Upload & OCR Scanner Layout */}
          <div className="space-y-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center">
              <ImageIcon className="w-3.5 h-3.5 mr-1" />
              แนบรูปใบเสร็จ & สแกนด้วย Gemini AI
            </label>
            <div className="flex items-center space-x-3">
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleReceiptUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-semibold flex items-center space-x-2 transition cursor-pointer"
              >
                <ImageIcon className="w-4 h-4 text-brand-500" />
                <span>แนบรูปใบเสร็จ</span>
              </button>

              {isOcrScanning && (
                <div className="flex items-center space-x-1.5 text-xs text-brand-500 font-semibold animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gemini AI กำลังวิเคราะห์ใบเสร็จ...</span>
                </div>
              )}

              {receiptPreview && !isOcrScanning && (
                <span className="text-[11px] text-emerald-500 font-semibold flex items-center">
                  <Check className="w-4 h-4 mr-0.5" />
                  อัปโหลดใบเสร็จแล้ว
                </span>
              )}
            </div>
            {receiptPreview && (
              <div className="relative mt-2 w-28 h-20 rounded-xl overflow-hidden border border-slate-200/50 shadow-sm">
                <img 
                  src={receiptPreview} 
                  alt="Receipt Preview" 
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setReceiptPreview(null)}
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-950/70 hover:bg-slate-950 text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 flex items-center">
              <Tag className="w-3.5 h-3.5 mr-1" />
              แท็ก (เช่น บ้าน, เที่ยว)
            </label>
            <input
              type="text"
              placeholder="พิมพ์แท็กแล้วกด Enter"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            
            {/* Tag Pills */}
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {tags.map((tag) => (
                <span 
                  key={tag} 
                  className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-500"
                >
                  {tag}
                  <button 
                    type="button" 
                    onClick={() => setTags(tags.filter(t => t !== tag))}
                    className="ml-1 text-brand-400 hover:text-brand-600 focus:outline-none"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            {/* Popular tags recommendation */}
            <div className="mt-2.5">
              <span className="text-[10px] font-semibold text-slate-400">แนะนำ:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {popularTags.map(tag => {
                  const hasTag = tags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition ${
                        hasTag 
                          ? 'bg-brand-500 text-white' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {hasTag ? `✓ ${tag}` : `+ ${tag}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Note input */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center">
              <FileText className="w-3.5 h-3.5 mr-1" />
              หมายเหตุ
            </label>
            <textarea
              placeholder="เขียนรายละเอียดเพิ่มเติม..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full py-3 px-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 h-16 resize-none"
            />
          </div>

          {/* Form Actions */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-2xl text-xs shadow-md shadow-brand-500/10 flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <span>บันทึกรายการ</span>
              <Check className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
