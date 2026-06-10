'use client';

import React, { useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  Sun, Moon, Download, Upload, ShieldCheck, Database, Trash2, 
  Sparkles, Check, HelpCircle, FileJson 
} from 'lucide-react';
import Swal from 'sweetalert2';

export const SettingsView: React.FC = () => {
  const { 
    theme, toggleTheme, isDbLocal, exportLocalData, importLocalData, syncLocalToFirebase 
  } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    try {
      const dataStr = exportLocalData();
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `maxmoneynote_backup_${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      
      Swal.fire({
        icon: 'success',
        title: 'ส่งออกข้อมูลสำเร็จ',
        text: 'ดาวน์โหลดไฟล์สำรองข้อมูลเรียบร้อยแล้ว',
        timer: 1500,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
      });
    } catch (err) {
      Swal.fire('ส่งออกข้อมูลล้มเหลว', '', 'error');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const success = importLocalData(result);
      if (success) {
        Swal.fire({
          icon: 'success',
          title: 'นำเข้าข้อมูลสำเร็จ',
          text: 'แอปได้รับการกู้คืนข้อมูลสำรองของคุณเรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: 'นำเข้าข้อมูลล้มเหลว',
          text: 'รูปแบบไฟล์ข้อมูลสำรองไม่ถูกต้อง',
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
        });
      }
    };
    reader.readAsText(file);
  };

  const handleClearData = () => {
    Swal.fire({
      title: 'คุณต้องการล้างข้อมูลทั้งหมด?',
      text: "ข้อมูลกระเป๋าเงิน ธุรกรรม และเป้าหมายการออมในระบบ Local จะถูกลบถาวร ไม่สามารถกู้คืนได้!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#f43f5e',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ล้างข้อมูล',
      cancelButtonText: 'ยกเลิก',
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    }).then((result) => {
      if (result.isConfirmed) {
        localStorage.clear();
        Swal.fire({
          title: 'ล้างข้อมูลสำเร็จ',
          text: 'ระบบจะทำการรีโหลดแอปพลิเคชัน',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
        }).then(() => {
          window.location.reload();
        });
      }
    });
  };

  return (
    <div className="space-y-6 animate-slide-up pb-10 max-w-2xl mx-auto">
      
      {/* Visual Settings Shell */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-200/40 dark:border-slate-800/80 shadow-sm space-y-6">
        
        {/* Section 1: Appearance */}
        <div className="space-y-3">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">การแสดงผล & ธีม</h4>
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800/60">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">โหมดมืด (Dark Mode)</p>
              <p className="text-[10px] text-slate-400">เปลี่ยนหน้าจอเพื่อถนอมสายตา</p>
            </div>
            <button 
              onClick={toggleTheme}
              className="p-2 bg-slate-100 dark:bg-slate-850 rounded-xl hover:bg-slate-200 transition cursor-pointer"
            >
              {theme === 'light' ? (
                <div className="flex items-center space-x-1.5 text-xs text-slate-700 font-semibold">
                  <Moon className="w-4 h-4" />
                  <span>Light</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1.5 text-xs text-yellow-400 font-semibold">
                  <Sun className="w-4 h-4" />
                  <span>Dark</span>
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Section 2: Backup / Recovery */}
        <div className="space-y-3">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">การสำรองข้อมูล (Local Backup)</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            {/* Export */}
            <div 
              onClick={handleExport}
              className="p-4 bg-slate-50 hover:bg-slate-100/50 dark:bg-slate-900/40 dark:hover:bg-slate-850/50 rounded-2xl border border-slate-100 dark:border-slate-800/60 flex items-center justify-between cursor-pointer transition"
            >
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center">
                  <Download className="w-4 h-4 mr-1.5 text-brand-500" />
                  ส่งออกข้อมูลสำรอง
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">เซฟสถิติการเงินเป็นไฟล์ .json</p>
              </div>
            </div>

            {/* Import */}
            <div 
              onClick={handleImportClick}
              className="p-4 bg-slate-50 hover:bg-slate-100/50 dark:bg-slate-900/40 dark:hover:bg-slate-850/50 rounded-2xl border border-slate-100 dark:border-slate-800/60 flex items-center justify-between cursor-pointer transition"
            >
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center">
                  <Upload className="w-4 h-4 mr-1.5 text-purple-500" />
                  นำเข้าไฟล์กู้คืน
                </p>
                <p className="text-[9px] text-slate-400 mt-0.5">อัปโหลดไฟล์แบคอัปเพื่อเขียนทับ</p>
              </div>
              <input 
                type="file" 
                accept=".json"
                ref={fileInputRef}
                onChange={handleImportFile}
                className="hidden" 
              />
            </div>

          </div>
        </div>

        {/* Section 3: Connection & Migration details */}
        <div className="space-y-3">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">คลาวด์และเซิร์ฟเวอร์ (Firebase)</h4>
          
          <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/60 rounded-2xl space-y-4">
            
            {/* Status indicators */}
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="font-bold">สถานะฐานข้อมูลหลัก</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {isDbLocal ? 'ทำงานแบบตัดการเชื่อมต่อเซิร์ฟเวอร์' : 'เชื่อมต่อกับ Google Firebase Cloud'}
                </p>
              </div>
              <div className="flex items-center">
                {isDbLocal ? (
                  <span className="px-2.5 py-0.5 bg-amber-500/10 text-amber-500 font-bold rounded flex items-center text-[10px]">
                    <Database className="w-3.5 h-3.5 mr-1" /> Offline
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 bg-emerald-500/10 text-emerald-500 font-bold rounded flex items-center text-[10px]">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Firebase Ready
                  </span>
                )}
              </div>
            </div>

            {/* Sync trigger */}
            {isDbLocal && (
              <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl space-y-2.5 text-[11px] text-slate-500 leading-relaxed">
                <p className="font-semibold text-slate-700 dark:text-slate-350">วิธีขยับสเกลขึ้นไปใช้ Firebase Cloud:</p>
                <ol className="list-decimal pl-4 space-y-1">
                  <li>สร้างโปรเจกต์ในเว็บบราวเซอร์ที่ Firebase Console</li>
                  <li>ก๊อปปี้ config API keys</li>
                  <li>สร้างไฟล์ <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">.env.local</code> ในรูทโฟลเดอร์ของเว็บแอปพลิเคชันนี้</li>
                  <li>ระบุตัวแปร <code className="text-brand-500">NEXT_PUBLIC_FIREBASE_API_KEY</code> เป็นต้น</li>
                </ol>
              </div>
            )}
            
            <button
              onClick={syncLocalToFirebase}
              className="w-full py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-xl text-xs transition cursor-pointer flex items-center justify-center space-x-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>ซิงค์ข้อมูลเข้า Firebase Cloud</span>
            </button>
          </div>
        </div>

        {/* Section 4: Factory Reset */}
        <div className="space-y-3 pt-2">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-rose-500">พื้นที่เสี่ยงภัย (Danger Zone)</h4>
          <div className="flex items-center justify-between p-4 bg-rose-500/5 border border-rose-500/10 rounded-2xl">
            <div>
              <p className="text-xs font-bold text-rose-600 dark:text-rose-400">ล้างฐานข้อมูลแอป</p>
              <p className="text-[9px] text-slate-400">รีเซ็ตบัญชีและข้อมูลในเครื่องทั้งหมด</p>
            </div>
            <button 
              onClick={handleClearData}
              className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl text-xs transition cursor-pointer flex items-center space-x-1"
            >
              <Trash2 className="w-4 h-4" />
              <span>ล้างค่า</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
