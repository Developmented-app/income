/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Cloud, 
  CloudRain, 
  CloudLightning,
  RefreshCw, 
  Database, 
  FileSpreadsheet, 
  UserCheck, 
  LogOut, 
  CheckCircle, 
  PlusCircle, 
  ExternalLink,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { 
  googleSignIn, 
  logout, 
  initAuth, 
  createDatabaseSpreadsheet, 
  syncDatabaseToSheets, 
  loadDatabaseFromSheets,
  getCachedAccessToken
} from '../lib/sheetsService';
import { Transaction, DividendAsset } from '../types';
import { User } from 'firebase/auth';

interface GoogleSheetsSyncProps {
  transactions: Transaction[];
  dividendAssets: DividendAsset[];
  onRestoreData: (restoredTransactions: Transaction[], restoredAssets: DividendAsset[]) => void;
  onAddLog: (event: string, status: 'info' | 'warning' | 'critical') => void;
}

export default function GoogleSheetsSync({
  transactions,
  dividendAssets,
  onRestoreData,
  onAddLog
}: GoogleSheetsSyncProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);

  // Db state stored in localstorage
  const [sheetId, setSheetId] = useState<string>(() => localStorage.getItem('fin_sec_sheet_id') || '');
  const [sheetUrl, setSheetUrl] = useState<string>(() => localStorage.getItem('fin_sec_sheet_url') || '');
  const [autoSync, setAutoSync] = useState<boolean>(() => localStorage.getItem('fin_sec_sheet_autosync') === 'true');

  // Operation loader states
  const [isCreatingSheet, setIsCreatingSheet] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // 1. Listen for user auth on mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (firebaseUser, accessToken) => {
        setUser(firebaseUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsLoadingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsLoadingAuth(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const showToast = (text: string, isError: boolean = false) => {
    setStatusMessage({ text, isError });
    setTimeout(() => setStatusMessage(null), 5000);
  };

  // 2. Auth handlers
  const handleLogin = async () => {
    try {
      setIsLoadingAuth(true);
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setNeedsAuth(false);
        onAddLog(`បានភ្ជាប់គណនីរក្សាទុកទិន្នន័យ (Google Sheet Integration Connected: ${res.user.email})`, 'info');
        showToast('បានភ្ជាប់ជាមួយគណនី Google ជោគជ័យ! (Logged in successfully!)');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      showToast('បរាជ័យក្នុងការចូល (Login failed): ' + (err.message || ''), true);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleLogout = async () => {
    const confirmation = window.confirm('តើអ្នកចង់ផ្តាច់គណនី Google Sheets មែនទេ? (Disconnect Google account?)');
    if (!confirmation) return;

    try {
      await logout();
      setUser(null);
      setToken(null);
      setNeedsAuth(true);
      onAddLog('បានផ្តាច់ការភ្ជាប់ជាមួយ Google Sheets', 'warning');
      showToast('បានផ្តាច់គណនីជោគជ័យ (Disconnected!)');
    } catch (err: any) {
      showToast('ការផ្តាច់បរាជ័យ (Disconnect failed)', true);
    }
  };

  // Save changes to Sheet configs
  const handleSaveSheetId = (newId: string) => {
    const cleaned = newId.trim();
    setSheetId(cleaned);
    localStorage.setItem('fin_sec_sheet_id', cleaned);

    // Extract spreadsheet URL if they pasted complete url
    if (cleaned.includes('docs.google.com/spreadsheets')) {
      const match = cleaned.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (match && match[1]) {
        const idParsed = match[1];
        setSheetId(idParsed);
        localStorage.setItem('fin_sec_sheet_id', idParsed);
        const derivedUrl = `https://docs.google.com/spreadsheets/d/${idParsed}`;
        setSheetUrl(derivedUrl);
        localStorage.setItem('fin_sec_sheet_url', derivedUrl);
        onAddLog(`បានភ្ជាប់លេខសម្រង់សៀវភៅបញ្ជី (Set sheet ID: ${idParsed})`, 'info');
        showToast('បានដំឡើង ID សន្លឹកកិច្ចការរួចរាល់! (Sheet ID Saved!)');
        return;
      }
    }

    if (cleaned) {
      const derivedUrl = `https://docs.google.com/spreadsheets/d/${cleaned}`;
      setSheetUrl(derivedUrl);
      localStorage.setItem('fin_sec_sheet_url', derivedUrl);
    } else {
      setSheetUrl('');
      localStorage.removeItem('fin_sec_sheet_url');
    }
    showToast('បានដំឡើង ID សន្លឹកកិច្ចការរួចរាល់! (Sheet ID Saved!)');
  };

  // 3. Create active spreadsheet database
  const handleCreateNewDatabase = async () => {
    const activeToken = token || getCachedAccessToken();
    if (!activeToken) {
      showToast('សូមចូលគណនី Google សិនមុននឹងបង្កើត (Please login first)', true);
      return;
    }

    setIsCreatingSheet(true);
    try {
      const res = await createDatabaseSpreadsheet(activeToken);
      setSheetId(res.spreadsheetId);
      localStorage.setItem('fin_sec_sheet_id', res.spreadsheetId);
      setSheetUrl(res.spreadsheetUrl);
      localStorage.setItem('fin_sec_sheet_url', res.spreadsheetUrl);
      
      onAddLog('បានបង្កើតសៀវភៅបញ្ជីគណនេយ្យថ្មីលើ Google Sheets (Created new database sheet)', 'info');
      showToast('សៀវភៅបញ្ជីថ្មីត្រូវបានបង្កើតដោយជោគជ័យ! (Sheet created successfully!)');
    } catch (err: any) {
      console.error(err);
      showToast('មានបញ្ហាក្នុងការបង្កើត (Failed creating sheet): ' + (err.message || ''), true);
    } finally {
      setIsCreatingSheet(false);
    }
  };

  // 4. Overwrite Sync TO cloud
  const handleSyncToCloud = async () => {
    const activeToken = token || getCachedAccessToken();
    if (!activeToken) {
      showToast('សូមចូលគណនី Google ជាមុនសិន (Please login first)', true);
      return;
    }
    if (!sheetId) {
      showToast('សូមកំណត់ ឬបង្កើត សៀវភៅបញ្ជីជាមុនសិន (Specify spreadsheet first)', true);
      return;
    }

    const conf = window.confirm('ការណ៍នេះនឹងជំនួស/លុបបន្ទាត់ចាស់ៗ ទាំងអស់លើសៀវភៅបញ្ជីរបស់អ្នក។ តើអ្នកចង់បន្តមែនទេ? (This will overwrite remote values on Google Sheet. Continue?)');
    if (!conf) return;

    setIsExporting(true);
    try {
      await syncDatabaseToSheets(sheetId, activeToken, transactions, dividendAssets);
      onAddLog('បានចម្លងទិន្នន័យបញ្ចូលសៀវភៅបញ្ជី Google Sheets រួចរាល់ (Exported to Google Sheets)', 'info');
      showToast('បានបញ្ជូនទិន្នន័យទៅ Google Sheets ជោគជ័យពេញលេញ! (Successfully synced to cloud!)');
    } catch (err: any) {
      console.error(err);
      showToast('បរាជ័យក្នុងការបញ្ជូន (Sync failed): ' + (err.message || ''), true);
    } finally {
      setIsExporting(false);
    }
  };

  // 5. Restore Sync FROM cloud
  const handleLoadFromCloud = async () => {
    const activeToken = token || getCachedAccessToken();
    if (!activeToken) {
      showToast('សូមចូលគណនី Google ជាមុនសិន (Please login first)', true);
      return;
    }
    if (!sheetId) {
      showToast('សូមដំឡើង ID សន្លឹកកិច្ចការជាមុនសិន (Specify sheet ID first)', true);
      return;
    }

    const conf = window.confirm('ការណ៍នេះនឹងជំនួសទិន្នន័យក្នុងកម្មវិធីនេះទាំងអស់ ជាមួយទិន្នន័យពី Google Sheet។ តើអ្នកបន្តមែនទេ? (This will overwrite all local entries inside this app. Continue?)');
    if (!conf) return;

    setIsImporting(true);
    try {
      const db = await loadDatabaseFromSheets(sheetId, activeToken);
      onRestoreData(db.transactions, db.dividendAssets);
      onAddLog(`បានស្តារឡើងវិញទិន្នន័យពី Google Sheets (Restored ${db.transactions.length} entries & ${db.dividendAssets.length} assets)`, 'info');
      showToast(`ជោគជ័យ! បាននាំចូល ${db.transactions.length} ប្រតិបត្តិការ និង ${db.dividendAssets.length} ភាគលាបរួចរាល់។`);
    } catch (err: any) {
      console.error(err);
      showToast('មិនអាចទាញទិន្នន័យមកវិញទេ៖ ' + (err.message || ''), true);
    } finally {
      setIsImporting(false);
    }
  };

  // 6. Handle Auto-Sync toggle
  const handleToggleAutoSync = () => {
    const nextVal = !autoSync;
    setAutoSync(nextVal);
    localStorage.setItem('fin_sec_sheet_autosync', String(nextVal));
    if (nextVal) {
      onAddLog('បានបើកដំណើរការរក្សាទុកស្វ័យប្រវត្ត (Auto-Sync to Google Sheets activated)', 'info');
    } else {
      onAddLog('បានបិទដំណើរការរក្សាទុកស្វ័យប្រវត្ត (Auto-Sync deactivated)', 'warning');
    }
  };

  // 7. Auto-Sync Trigger on transactions change
  useEffect(() => {
    if (autoSync && sheetId && token) {
      // Trigger background update silently WITHOUT interrupting block
      syncDatabaseToSheets(sheetId, token, transactions, dividendAssets)
        .then(() => {
          console.log('Background Auto-Sync saved changes successfully.');
        })
        .catch(err => {
          console.warn('Background Auto-Sync warning:', err);
        });
    }
  }, [transactions, dividendAssets, autoSync, sheetId, token]);

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-5">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Cloud className="w-5 h-5 text-sky-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-200">ឃ្លាំងទិន្នន័យលើពពក (Google Sheets Cloud Database)</h3>
            <p className="text-[10px] text-slate-500 font-light mt-0.5">
              រក្សាទុក និងសង្គ្រោះគណនេយ្យរបស់អ្នកឡើងវិញដោយស្វ័យប្រវត្តតាមរយៈគណនី Google Drive
            </p>
          </div>
        </div>
        
        {/* Connection status pills */}
        {user ? (
          <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded-md border border-emerald-500/15 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
            បានភ្ជាប់រួចរាល់ (Connected)
          </span>
        ) : (
          <span className="text-[9px] bg-slate-800 text-slate-400 font-bold px-2 py-0.5 rounded-md border border-slate-700">
            មិនទាន់ភ្ជាប់ (Offline Profile)
          </span>
        )}
      </div>

      {/* Main Toast Alerts */}
      {statusMessage && (
        <div className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
          statusMessage.isError 
            ? 'bg-rose-500/10 text-rose-400 border-rose-500/15'
            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
        }`}>
          <AlertCircle className="w-4 h-4 shrink-0" />
          <p>{statusMessage.text}</p>
        </div>
      )}

      {/* Authentication Section */}
      {needsAuth ? (
        <div className="p-4 bg-slate-950/30 border border-slate-800/60 rounded-xl flex flex-col items-center justify-center text-center space-y-4">
          <Database className="w-10 h-10 text-slate-600 stroke-[1.5]" />
          <div>
            <p className="text-xs font-semibold text-slate-300">ចូលគណនី Google របស់អ្នកដើម្បីបើកការរក្សាទុក</p>
            <p className="text-[10px] text-slate-500 font-light mt-1 max-w-sm">
              កម្មវិធីនឹងបង្កើត និងសរសេរសៀវភៅបញ្ជីរបស់អ្នកដោយផ្ទាល់ទៅ Google Sheets ផ្ទាល់ខ្លួនរបស់អ្នក។
            </p>
          </div>

          <button
            onClick={handleLogin}
            disabled={isLoadingAuth}
            className="px-5 py-2.5 bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-2 shadow-md hover:scale-[1.01] active:scale-[0.99] disabled:opacity-55"
          >
            {isLoadingAuth ? (
              <RefreshCw className="w-4 h-4 text-slate-900 animate-spin" />
            ) : (
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4.5 h-4.5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
            )}
            <span>ភ្ជាប់គណនី Google (Sign in with Google)</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          
          {/* Authenticated user banner */}
          <div className="p-3 bg-slate-950/30 border border-slate-800/80 rounded-xl flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              {user?.photoURL ? (
                <img 
                  src={user.photoURL} 
                  referrerPolicy="no-referrer" 
                  alt="Avatar" 
                  className="w-8 h-8 rounded-full border border-slate-700" 
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-sky-400">
                  {user?.displayName?.[0] || 'G'}
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-slate-200">{user?.displayName}</p>
                <p className="text-[10px] text-slate-500 font-mono">{user?.email}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="text-[10.5px] font-bold text-rose-400 border border-rose-500/10 hover:border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              ផ្តាច់ការភ្ជាប់ (Logout)
            </button>
          </div>

          {/* Database Spreadsheet choice */}
          <div className="p-4 bg-slate-950/15 border border-slate-800/60 rounded-xl space-y-4">
            
            {/* Spreadsheet configuration row */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-300 flex items-center justify-between gap-2">
                <span>ដំឡើងអត្តសញ្ញាណសន្លឹកកិច្ចការ (Spreadsheet ID or complete link)</span>
                {sheetUrl && (
                  <a 
                    href={sheetUrl} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-[10px] text-sky-400 hover:underline flex items-center gap-0.5 font-normal"
                  >
                    បើកឯកសារ (Open Sheet)
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Paste Google Sheet URL or database spreadsheet ID here..."
                  value={sheetId}
                  onChange={(e) => handleSaveSheetId(e.target.value)}
                  className="flex-1 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                />
                
                <button
                  onClick={handleCreateNewDatabase}
                  disabled={isCreatingSheet}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-750 hover:text-sky-400 border border-slate-700/80 text-[10px] font-bold rounded-xl transition cursor-pointer flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                  title="Create new sheet automatically"
                >
                  {isCreatingSheet ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                  ) : (
                    <PlusCircle className="w-3.5 h-3.5 text-sky-400" />
                  )}
                  <span>បង្កើតថ្មី (Create New)</span>
                </button>
              </div>
            </div>

            {/* Sync actions row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              
              <button
                onClick={handleSyncToCloud}
                disabled={isExporting || !sheetId}
                className="py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:brightness-105 rounded-xl text-xs font-bold transition disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex justify-center items-center gap-1.5"
              >
                {isExporting ? (
                  <RefreshCw className="w-4 h-4 text-slate-950 animate-spin" />
                ) : (
                  <CloudLightning className="w-4 h-4 text-slate-950" />
                )}
                <span>បញ្ជូនទៅ Google Sheets (Sync OUT)</span>
              </button>

              <button
                onClick={handleLoadFromCloud}
                disabled={isImporting || !sheetId}
                className="py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-xl text-xs font-bold transition disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex justify-center items-center gap-1.5"
              >
                {isImporting ? (
                  <RefreshCw className="w-4 h-4 text-slate-950 animate-spin" />
                ) : (
                  <CloudRain className="w-4 h-4 text-slate-950" />
                )}
                <span>ទាញយកពី Google Sheets (Sync IN)</span>
              </button>

            </div>

            {/* Auto Saving / Auto synchronization Toggle */}
            <div className="pt-2 flex items-center justify-between border-t border-slate-800/60">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                  <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${autoSync ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
                  <span>រក្សាទុកស្វ័យប្រវត្ត (Realtime Auto-Sync Cloud)</span>
                </span>
                <p className="text-[10px] text-slate-500 font-light max-w-md">
                  រាល់ការបង្កើត កែសម្រួល ឬលុបនឹងធ្វើបច្ចុប្បន្នភាពឡើងពពកស្វ័យប្រវត្តក្នុងផ្ទៃខាងក្រោយ។
                </p>
              </div>

              <button
                type="button"
                onClick={handleToggleAutoSync}
                id="autosync-toggle-btn"
                className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-1 shrink-0 cursor-pointer ${
                  autoSync ? 'bg-sky-500' : 'bg-slate-800'
                }`}
              >
                <div 
                  className={`w-4 h-4 rounded-full bg-slate-950 transition-all ${
                    autoSync ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
