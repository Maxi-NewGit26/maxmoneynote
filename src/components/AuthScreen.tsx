'use client';

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Mail, Lock, User as UserIcon, LogIn, ShieldCheck, Database, Key, ArrowLeft } from 'lucide-react';
import Swal from 'sweetalert2';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider,
  sendPasswordResetEmail
} from 'firebase/auth';
import { auth, db } from '../services/firebase';
import { doc, setDoc } from 'firebase/firestore';

export const AuthScreen: React.FC = () => {
  const { signIn, signUp, isDbLocal, theme } = useApp();
  const [activeView, setActiveView] = useState<'login' | 'register' | 'forgot_password'>('login');
  
  const [username, setUsername] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      Swal.fire('กรุณากรอกอีเมล', '', 'warning');
      return;
    }
    setIsSubmitting(true);
    await signIn(email, name || username || email.split('@')[0]);
    setIsSubmitting(false);
  };

  const handleFirebaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (activeView === 'forgot_password') {
      if (!email) {
        Swal.fire('กรุณากรอกอีเมล', '', 'warning');
        return;
      }
      setIsSubmitting(true);
      try {
        await sendPasswordResetEmail(auth, email);
        Swal.fire({
          icon: 'success',
          title: 'ส่งอีเมลรีเซ็ตรหัสผ่านแล้ว',
          text: 'กรุณาตรวจสอบกล่องข้อความอีเมลของคุณ',
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
        });
        setActiveView('login');
      } catch (err: any) {
        console.error(err);
        Swal.fire('การส่งอีเมลรีเซ็ตรหัสผ่านล้มเหลว', err.message, 'error');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!email || !password) {
      Swal.fire({
        icon: 'warning',
        title: 'กรุณากรอกอีเมลและรหัสผ่าน',
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (activeView === 'register') {
        if (!name || !username) {
          Swal.fire('กรุณากรอกชื่อจริงและ username ให้ครบถ้วน', '', 'warning');
          setIsSubmitting(false);
          return;
        }
        await signUp(email, password, name, username);
      } else {
        // Standard Email Login
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = 'เกิดข้อผิดพลาดในการดำเนินการ';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        errMsg = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
      } else if (err.code === 'auth/email-already-in-use') {
        errMsg = 'อีเมลนี้ถูกใช้งานไปแล้ว';
      } else if (err.code === 'auth/weak-password') {
        errMsg = 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
      }
      // Only show alert if it wasn't already handled inside signUp
      if (activeView !== 'register') {
        Swal.fire({
          icon: 'error',
          title: 'ดำเนินการล้มเหลว',
          text: errMsg,
          background: theme === 'dark' ? '#1e293b' : '#ffffff',
          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isDbLocal) {
      // Mock Google Login
      setIsSubmitting(true);
      await signIn('google_user@gmail.com', 'Google User');
      setIsSubmitting(false);
      return;
    }

    try {
      const provider = new GoogleAuthProvider();
      const userCred = await signInWithPopup(auth, provider);
      await setDoc(doc(db, 'users', userCred.user.uid), {
        name: userCred.user.displayName || 'Google User',
        email: userCred.user.email,
        createdAt: new Date().toISOString()
      }, { merge: true });
      
      Swal.fire({
        icon: 'success',
        title: 'เข้าสู่ระบบสำเร็จ',
        timer: 1500,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1e293b' : '#ffffff',
        color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
      });
    } catch (err: any) {
      console.error(err);
      Swal.fire('เข้าสู่ระบบด้วย Google ล้มเหลว', err.message, 'error');
    }
  };

  const handleLocalForgot = () => {
    if (!email) {
      Swal.fire('กรุณากรอกอีเมลก่อนกู้คืนรหัสผ่าน', '', 'warning');
      return;
    }
    Swal.fire({
      icon: 'info',
      title: 'จำลองการรีเซ็ตรหัสผ่าน (Local DB)',
      text: `ระบบทำการจำลองการส่งลิงก์ตั้งค่าใหม่ไปยังอีเมล ${email} เรียบร้อยแล้ว!`,
      background: theme === 'dark' ? '#1e293b' : '#ffffff',
      color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    });
    setActiveView('login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-tr from-brand-100 via-slate-50 to-brand-50 dark:from-brand-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md animate-scale-in">
        
        {/* App Logo & Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-brand-500 to-brand-400 text-white shadow-lg shadow-brand-500/25 mb-4 border border-brand-300 dark:border-brand-600">
            <span className="font-bold text-2xl tracking-wider">MM</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            Max<span className="text-brand-500">Money</span>Note
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            บันทึกรายรับรายจ่ายและการออมเงินสไตล์ minimal clean
          </p>
        </div>

        {/* Card Form */}
        <div className="glass-panel p-8 rounded-3xl shadow-xl shadow-slate-100 dark:shadow-none border border-slate-200/50 dark:border-slate-800">
          <div className="flex items-center justify-between mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
              {isDbLocal 
                ? (activeView === 'forgot_password' ? 'จำลองกู้รหัสผ่าน' : 'เข้าใช้งานด่วน (Local DB)') 
                : (activeView === 'register' ? 'สมัครสมาชิก' : activeView === 'forgot_password' ? 'ลืมรหัสผ่าน' : 'เข้าสู่ระบบ')}
            </h2>
            
            {/* Database mode indicator */}
            <div className="flex items-center text-xs text-slate-400 dark:text-slate-500">
              {isDbLocal ? (
                <>
                  <Database className="w-3.5 h-3.5 mr-1 text-amber-500" />
                  <span>Offline Mode</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                  <span>Firebase Mode</span>
                </>
              )}
            </div>
          </div>

          <form onSubmit={isDbLocal && activeView !== 'forgot_password' ? handleLocalSubmit : handleFirebaseSubmit} className="space-y-4">
            
            {/* Username Input - Register Mode only */}
            {activeView === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Username</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Key className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="เช่น max_saving"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:focus:ring-brand-400"
                  />
                </div>
              </div>
            )}

            {/* Display Name Input - Register Mode or Local Mode */}
            {(activeView === 'register' || isDbLocal) && activeView !== 'forgot_password' && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">ชื่อจริง / ชื่อที่ต้องการแสดง</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <UserIcon className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="กรอกชื่อของคุณ"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:focus:ring-brand-400"
                  />
                </div>
              </div>
            )}

            {/* Email input - All modes */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">อีเมล</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:focus:ring-brand-400"
                />
              </div>
            </div>

            {/* Password input - Login & Register modes (Not in Local Mode or Forgot Password) */}
            {activeView !== 'forgot_password' && (!isDbLocal || activeView === 'register') && (
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">รหัสผ่าน</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    required
                    placeholder="รหัสผ่านอย่างน้อย 6 ตัวอักษร"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 dark:focus:ring-brand-400"
                  />
                </div>
              </div>
            )}

            {/* Forgot password link - Login mode only */}
            {activeView === 'login' && !isDbLocal && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setActiveView('forgot_password')}
                  className="text-xs font-semibold text-slate-400 hover:text-brand-500 transition"
                >
                  ลืมรหัสผ่าน?
                </button>
              </div>
            )}

            {/* Forgot password link - Local mode */}
            {activeView === 'login' && isDbLocal && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => setActiveView('forgot_password')}
                  className="text-xs font-semibold text-slate-400 hover:text-brand-500 transition"
                >
                  ลืมรหัสผ่าน? (จำลอง)
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white font-semibold rounded-2xl text-sm flex items-center justify-center space-x-2 transition shadow-md shadow-brand-500/10 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>กำลังส่งคำขอ...</span>
              ) : activeView === 'forgot_password' ? (
                isDbLocal ? (
                  <button type="button" onClick={handleLocalForgot} className="w-full">จำลองรีเซ็ตรหัสผ่าน</button>
                ) : (
                  <span>ส่งลิงก์รีเซ็ตรหัสผ่าน</span>
                )
              ) : (
                <>
                  <span>{isDbLocal ? 'เข้าใช้งานทันที' : activeView === 'register' ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</span>
                  <LogIn className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Social Logins - Not in Forgot Password mode */}
          {activeView !== 'forgot_password' && (
            <>
              <div className="relative flex items-center justify-center my-5 border-t border-slate-100 dark:border-slate-800 pt-5">
                <span className="absolute bg-white dark:bg-slate-950 px-3 text-xs text-slate-400">
                  หรือเข้าใช้งานด้วย
                </span>
              </div>

              <button
                onClick={handleGoogleLogin}
                disabled={isSubmitting}
                className="w-full py-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-semibold rounded-2xl text-sm flex items-center justify-center transition cursor-pointer"
              >
                <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Google Account</span>
              </button>
            </>
          )}

          {/* Form navigation controls */}
          <div className="mt-6 text-center">
            {activeView === 'forgot_password' ? (
              <button
                type="button"
                onClick={() => setActiveView('login')}
                className="text-xs font-semibold text-slate-450 hover:text-brand-500 transition flex items-center justify-center mx-auto space-x-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>ย้อนกลับไปหน้าเข้าสู่ระบบ</span>
              </button>
            ) : !isDbLocal ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeView === 'register' ? 'มีบัญชีอยู่แล้ว?' : 'ยังไม่มีบัญชีใช่หรือไม่?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveView(activeView === 'register' ? 'login' : 'register');
                  }}
                  className="text-brand-500 hover:underline font-semibold"
                >
                  {activeView === 'register' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกฟรี'}
                </button>
              </p>
            ) : (
              // In local mode, let users toggle to Register mock to test Username inputs
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeView === 'register' ? 'ต้องการสลับไปเข้าใช้งานทั่วไป?' : 'ต้องการจำลองสมัครสมาชิกด้วย Username?'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveView(activeView === 'register' ? 'login' : 'register');
                  }}
                  className="text-brand-500 hover:underline font-semibold"
                >
                  {activeView === 'register' ? 'เข้าใช้งานแบบด่วน' : 'ลองสมัครสมาชิก (Mock)'}
                </button>
              </p>
            )}
          </div>

          {/* Local Mode explanation info */}
          {isDbLocal && (
            <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-start space-x-2.5">
              <Database className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold mb-0.5">ระบบรันแบบออฟไลน์ (Local Storage)</p>
                <p className="opacity-90 leading-relaxed">
                  เนื่องจากไม่ได้ตั้งค่าคีย์ Firebase ข้อมูลทั้งหมดจะเซฟที่เครื่องนี้ สามารถแบคอัปหรือกู้คืนเป็นไฟล์ได้ในหน้าตั้งค่า
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
