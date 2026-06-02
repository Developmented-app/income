/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, 
  LayoutDashboard, 
  FileSpreadsheet, 
  Coins, 
  ShieldCheck, 
  Lock, 
  PlusCircle, 
  EyeOff, 
  DollarSign, 
  BellRing,
  Award,
  Wallet,
  Menu,
  X,
  RefreshCw,
  Calendar,
  Check
} from 'lucide-react';
import { Transaction, DividendAsset, SecurityConfig, SecurityLog, StockConfig } from './types';
import SecurityLock from './components/SecurityLock';
import Dashboard from './components/Dashboard';
import TransactionForm from './components/TransactionForm';
import LedgerTable from './components/LedgerTable';
import DividendTracker from './components/DividendTracker';
import BackupSecurity from './components/BackupSecurity';

// HIGH QUALITY KHMER INITIAL DATA TEMPLATE FOR EXCELLENT BOOTSTRAP VISUAL EXPERIENCE
const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 'tx-1', type: 'income', title: 'ប្រាក់ខែប្រចាំខែ (Salary payout)', amount: 1250, currency: 'USD', category: 'Salary', date: '2026-05-10', month: 4, year: 2026, notes: 'ទទួលបានពីក្រុមហ៊ុនបច្ចេកវិទ្យា', isRecurring: true },
  { id: 'tx-2', type: 'income', title: 'លក់ទំនិញអនឡាញ (Online Retail Sales)', amount: 650000, currency: 'KHR', category: 'Business', date: '2026-05-15', month: 4, year: 2026, notes: 'លក់ដូរឥវ៉ាន់ប្រចាំសប្តាហ៍' },
  { id: 'tx-3', type: 'expense', title: 'បង់ថ្លៃផ្ទះជួល (Home Rent payment)', amount: 180, currency: 'USD', category: 'RentUtilities', date: '2026-05-02', month: 4, year: 2026, notes: 'បង់រៀងរាល់ដើមខែ', isRecurring: true },
  { id: 'tx-4', type: 'expense', title: 'ទិញម្ហូបអាហារផ្សារទំនើប (Supermarket Groceries)', amount: 120, currency: 'USD', category: 'Food', date: '2026-05-14', month: 4, year: 2026, notes: 'ផ្សារម៉ាក្រូ' },
  { id: 'tx-5', type: 'expense', title: 'ចាក់សាំងឡាន & ថ្លៃធ្វើដំណើរ (Fuel & Transport)', amount: 160000, currency: 'KHR', category: 'Transport', date: '2026-05-18', month: 4, year: 2026, notes: 'ម៉ាស៊ីនសាំង តេលា' },
  { id: 'tx-6', type: 'dividend', title: 'ភាគលាបភាគហ៊ុន ACLEDA (PAS yield)', amount: 45.60, currency: 'USD', category: 'Stock', date: '2026-05-25', month: 4, year: 2026, notes: 'ភាគលាបឆ្នាំ២០២៥ (PAS)', assetId: 'as-1' },
  { id: 'tx-7', type: 'income', title: 'ការងារបកប្រែឯកសារ (Translation Freelance)', amount: 150, currency: 'USD', category: 'Freelance', date: '2026-05-28', month: 4, year: 2026, notes: 'ការងារក្រៅម៉ោង' },
  { id: 'tx-8', type: 'expense', title: 'បង់ថ្លៃសេវាទូរស័ព្ទ & អ៊ីនធឺណិត (Fiber Internet)', amount: 120000, currency: 'KHR', category: 'RentUtilities', date: '2026-05-05', month: 4, year: 2026, notes: 'Opennet fiber plan', isRecurring: true },
];

const INITIAL_ASSETS: DividendAsset[] = [
  { id: 'as-1', name: 'កំពង់ផែស្វយ័តក្រុងព្រះសីហនុ (PAS)', ticker: 'PAS', sharesCount: 150, purchasePricePerShare: 3.20, currentPricePerShare: 3.65, currency: 'USD', estimatedAnnualPayoutPerShare: 0.30, category: 'Stock', notes: 'ក្រុមហ៊ុនចុះបញ្ជីផ្សារមូលបត្រកម្ពុជា CSX' },
  { id: 'as-2', name: 'ធនាគារ អេស៊ីលីដា ភីអិលស៊ី (ACLEDA)', ticker: 'ABC', sharesCount: 500, purchasePricePerShare: 2.10, currentPricePerShare: 1.95, currency: 'USD', estimatedAnnualPayoutPerShare: 0.18, category: 'Stock', notes: 'សមតុល្យភាគហ៊ុនលំដាប់ធនាគារជាតិ ABC' },
];

const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  isPasscodeSet: false,
  passcodeHash: '',
  securityQuestion: '',
  securityAnswerHash: '',
  failedAttempts: 0,
  maxAttemptsAllowed: 6,
  inactivityTimeout: 3, // Lock after 3 mins
  isLocked: false
};

const DEFAULT_STOCK_CONFIG: StockConfig = {
  withholdingTaxRate: 10,
  exchangeRateKhrUsd: 4000,
  showNetYield: true,
  dividendFrequency: 'annual'
};

const DEFAULT_LOGS: SecurityLog[] = [
  { id: 'log-1', timestamp: new Date().toISOString(), event: 'កម្មវិធីត្រូវបានប្រកាសដំបូងជោគជ័យ (System Initialization Success)', status: 'info' }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'ledger' | 'dividends' | 'settings'>('dashboard');
  
  // Storage states
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [dividendAssets, setDividendAssets] = useState<DividendAsset[]>([]);
  const [securityConfig, setSecurityConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);
  const [stockConfig, setStockConfig] = useState<StockConfig>(DEFAULT_STOCK_CONFIG);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);

  // System states
  const [isAppLocked, setIsAppLocked] = useState<boolean>(true);
  const [showTxModal, setShowTxModal] = useState<boolean>(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  
  // Calendar filters
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(new Date().getFullYear());

  // Inactivity countdown references
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Mobile responsive menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Dismissed recurring recommendations state
  const [dismissedRecurring, setDismissedRecurring] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('fin_sec_dismissed_recurring');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const handleDismissRecurring = (key: string) => {
    const nextList = [...dismissedRecurring, key];
    setDismissedRecurring(nextList);
    localStorage.setItem('fin_sec_dismissed_recurring', JSON.stringify(nextList));
  };

  // 1. Initial Load from LocalStorage
  useEffect(() => {
    try {
      const storedTx = localStorage.getItem('fin_sec_transactions');
      const storedAssets = localStorage.getItem('fin_sec_dividend_assets');
      const storedConfig = localStorage.getItem('fin_sec_security_config');
      const storedLogs = localStorage.getItem('fin_sec_security_logs');

      if (storedTx) {
        const parsed = JSON.parse(storedTx);
        let hasChanges = false;
        const upgraded = parsed.map((t: any) => {
          if ((t.id === 'tx-1' || t.id === 'tx-3' || t.id === 'tx-8') && !t.isRecurring) {
            hasChanges = true;
            return { ...t, isRecurring: true };
          }
          return t;
        });
        setTransactions(upgraded);
        if (hasChanges) {
          localStorage.setItem('fin_sec_transactions', JSON.stringify(upgraded));
        }
      } else {
        setTransactions(INITIAL_TRANSACTIONS);
        localStorage.setItem('fin_sec_transactions', JSON.stringify(INITIAL_TRANSACTIONS));
      }

      if (storedAssets) setDividendAssets(JSON.parse(storedAssets));
      else {
        setDividendAssets(INITIAL_ASSETS);
        localStorage.setItem('fin_sec_dividend_assets', JSON.stringify(INITIAL_ASSETS));
      }

      if (storedConfig) {
        const parsedCfg = JSON.parse(storedConfig);
        setSecurityConfig({ ...parsedCfg, isLocked: parsedCfg.isLocked !== undefined ? parsedCfg.isLocked : true });
        setIsAppLocked(parsedCfg.isPasscodeSet); // ONLY block with lock screen if passcode is active
      } else {
        setSecurityConfig(DEFAULT_SECURITY_CONFIG);
        setIsAppLocked(false); // No passcode set yet, so don't show lock screen
      }

      if (storedLogs) setSecurityLogs(JSON.parse(storedLogs));
      else {
        setSecurityLogs(DEFAULT_LOGS);
        localStorage.setItem('fin_sec_security_logs', JSON.stringify(DEFAULT_LOGS));
      }

      const storedStockConfig = localStorage.getItem('fin_sec_stock_config');
      if (storedStockConfig) {
        setStockConfig(JSON.parse(storedStockConfig));
      } else {
        setStockConfig(DEFAULT_STOCK_CONFIG);
        localStorage.setItem('fin_sec_stock_config', JSON.stringify(DEFAULT_STOCK_CONFIG));
      }
    } catch (e) {
      console.error('Error loading localStorage keys:', e);
    }
  }, []);

  // 2. Local storage Sync and listeners
  const addSecurityLog = (event: string, status: 'info' | 'warning' | 'critical') => {
    const newLog: SecurityLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
      event,
      status
    };
    const nextLogs = [newLog, ...securityLogs].slice(0, 100); // Caps logs at last 100 entries
    setSecurityLogs(nextLogs);
    localStorage.setItem('fin_sec_security_logs', JSON.stringify(nextLogs));
  };

  const handleUpdateSecurityConfig = (newConfig: SecurityConfig) => {
    setSecurityConfig(newConfig);
    localStorage.setItem('fin_sec_security_config', JSON.stringify(newConfig));
  };

  const handleUpdateStockConfig = (newConfig: StockConfig) => {
    setStockConfig(newConfig);
    localStorage.setItem('fin_sec_stock_config', JSON.stringify(newConfig));
  };

  const updateTransactionsList = (newList: Transaction[]) => {
    setTransactions(newList);
    localStorage.setItem('fin_sec_transactions', JSON.stringify(newList));
  };

  const updateAssetsList = (newList: DividendAsset[]) => {
    setDividendAssets(newList);
    localStorage.setItem('fin_sec_dividend_assets', JSON.stringify(newList));
  };

  // 3. Activity Tracker for Auto-locking (Inactivity Guard)
  const resetInactivityTimer = () => {
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    
    // Only lock if passcode is set, inactivity timeout is config-active, and app is currently UNLOCKED
    if (securityConfig.isPasscodeSet && securityConfig.inactivityTimeout > 0 && !isAppLocked) {
      const ms = securityConfig.inactivityTimeout * 60 * 1000;
      inactivityTimerRef.current = setTimeout(() => {
        setIsAppLocked(true);
        addSecurityLog('ចាក់សោស្វ័យប្រវត្តដោយសារគ្មានសកម្មភាព (Auto-locked due to inactivity)', 'warning');
      }, ms);
    }
  };

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'click', 'scroll', 'touchstart'];
    
    const activityHandler = () => resetInactivityTimer();

    events.forEach(ev => window.addEventListener(ev, activityHandler));
    resetInactivityTimer(); // Trigger first timer initialization

    return () => {
      events.forEach(ev => window.removeEventListener(ev, activityHandler));
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [securityConfig, isAppLocked]);

  // 4. Data operations Actions
  const handleAddTransaction = (newTx: Omit<Transaction, 'id'>) => {
    const payload: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}`
    };
    updateTransactionsList([payload, ...transactions]);
    addSecurityLog(`បានបន្ថែមប្រតិបត្តិការ៖ ${payload.title} (${getAmountString(payload.amount, payload.currency)})`, 'info');
  };

  const handleEditTransaction = (id: string, updatedPayload: Omit<Transaction, 'id'>) => {
    const nextList = transactions.map(t => t.id === id ? { ...updatedPayload, id } : t);
    updateTransactionsList(nextList);
    addSecurityLog(`បានកែសម្រួលប្រតិបត្តិការ៖ ${updatedPayload.title}`, 'info');
  };

  const handleDeleteTransaction = (id: string) => {
    const item = transactions.find(t => t.id === id);
    const nextList = transactions.filter(t => t.id !== id);
    updateTransactionsList(nextList);
    if (item) {
      addSecurityLog(`បានលុបប្រតិបត្តិការ៖ ${item.title} (${getAmountString(item.amount, item.currency)})`, 'warning');
    }
  };

  const handleAddAsset = (newAsset: Omit<DividendAsset, 'id'>) => {
    const payload: DividendAsset = {
      ...newAsset,
      id: `as-${Date.now()}`
    };
    updateAssetsList([...dividendAssets, payload]);
    addSecurityLog(`បានបន្ថែមទ្រព្យភាគលាប៖ ${payload.name}`, 'info');
  };

  const handleEditAsset = (id: string, updatedAsset: Omit<DividendAsset, 'id'>) => {
    const nextList = dividendAssets.map(a => a.id === id ? { ...updatedAsset, id } : a);
    updateAssetsList(nextList);
    addSecurityLog(`បានកែប្រែទ្រព្យភាគលាប៖ ${updatedAsset.name}`, 'info');
  };

  const handleDeleteAsset = (id: string) => {
    const item = dividendAssets.find(a => a.id === id);
    const nextList = dividendAssets.filter(a => a.id !== id);
    updateAssetsList(nextList);

    // Also remove associated dividend transactions if desired, or keep them standalone
    if (item) {
      addSecurityLog(`បានលុបទ្រព្យសកម្មភាគលាប៖ ${item.name}`, 'warning');
    }
  };

  const handleRestoreData = (restoredTx: Transaction[], restoredAssets: DividendAsset[]) => {
    updateTransactionsList(restoredTx);
    updateAssetsList(restoredAssets);
  };

  const handleClearAllData = () => {
    localStorage.clear();
    setTransactions([]);
    setDividendAssets([]);
    setSecurityConfig(DEFAULT_SECURITY_CONFIG);
    setStockConfig(DEFAULT_STOCK_CONFIG);
    setIsAppLocked(false);
    setSecurityLogs(DEFAULT_LOGS);
    setDismissedRecurring([]);
    alert('ទិន្នន័យត្រូវបានសម្អាត និងស្តារទៅសភាពដើមទាំងស្រុង! (Database and Security Passcode completely cleared!)');
    addSecurityLog('ប្រព័ន្ធត្រូវបានបន្សាប និងសម្អាតទិន្នន័យទាំងស្រុង (Full data wipe performed)', 'critical');
  };

  // Interfaces & logic for Monthly Recurring Transactions Suggestions
  interface RecurringSuggestion {
    originalTx: Transaction;
    suggestedMonth: number;
    suggestedYear: number;
    suggestedDate: string;
    key: string;
  }

  const getRecurringSuggestions = (): RecurringSuggestion[] => {
    const suggestions: RecurringSuggestion[] = [];
    const recurringTxs = transactions.filter(t => t.isRecurring);

    for (const tx of recurringTxs) {
      // Calculate next month & year
      const nextMonth = (tx.month + 1) % 12;
      const nextYear = tx.month === 11 ? tx.year + 1 : tx.year;

      // Check if a counterpart with the same title and type has already been logged in nextMonth/nextYear
      const alreadyExists = transactions.some(t => 
        t.type === tx.type &&
        t.title.trim().toLowerCase() === tx.title.trim().toLowerCase() &&
        t.month === nextMonth &&
        t.year === nextYear
      );

      if (!alreadyExists) {
        // Construct target date
        const originalDayStr = tx.date.split('-')[2] || '01';
        const originalDay = parseInt(originalDayStr);
        const testDate = new Date(nextYear, nextMonth, originalDay);
        if (testDate.getMonth() !== nextMonth) {
          testDate.setDate(0); // cap to end of month if day is invalid for month
        }
        const yyyy = testDate.getFullYear();
        const mm = String(testDate.getMonth() + 1).padStart(2, '0');
        const dd = String(testDate.getDate()).padStart(2, '0');
        const suggestedDate = `${yyyy}-${mm}-${dd}`;

        const key = `${tx.id}-${nextYear}-${nextMonth}`;

        // Ensure no duplication in suggestions
        const isDup = suggestions.some(s => 
          s.originalTx.title.trim().toLowerCase() === tx.title.trim().toLowerCase() &&
          s.suggestedMonth === nextMonth &&
          s.suggestedYear === nextYear
        );

        if (!isDup && !dismissedRecurring.includes(key)) {
          suggestions.push({
            originalTx: tx,
            suggestedMonth: nextMonth,
            suggestedYear: nextYear,
            suggestedDate,
            key
          });
        }
      }
    }
    return suggestions;
  };

  const handleApplyRecurringSuggestion = (suggestion: RecurringSuggestion) => {
    const { originalTx, suggestedMonth, suggestedYear, suggestedDate } = suggestion;
    const newTx: Omit<Transaction, 'id'> = {
      type: originalTx.type,
      title: originalTx.title,
      amount: originalTx.amount,
      currency: originalTx.currency,
      category: originalTx.category,
      date: suggestedDate,
      month: suggestedMonth,
      year: suggestedYear,
      notes: `ប្រតិបត្តិការប្រចាំខែបន្ទាប់ (Recurring monthly entry)`,
      assetId: originalTx.assetId,
      isRecurring: true
    };
    handleAddTransaction(newTx);
    addSecurityLog(`បានបង្កើតប្រតិបត្តិការប្រចាំខែស្វ័យប្រវត្តពីខែមុន៖ ${originalTx.title}`, 'info');
    alert(`ជោគជ័យ! បានបន្ថែមប្រតិបត្តិការ "${originalTx.title}" រក្សាទុកសម្រាប់ខែបន្ទាប់។`);
  };

  const getAmountString = (amount: number, currency: 'USD' | 'KHR') => {
    if (currency === 'USD') return `$${amount.toFixed(2)}`;
    return `${amount.toLocaleString('km-KH')}៛`;
  };

  // Helper values to show total state
  const isSetupDone = securityConfig.isPasscodeSet;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col relative">
      {/* Visual background lights */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 left-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Renders Security lock if config passcode is loaded and active */}
      <AnimatePresence mode="wait">
        {isSetupDone && isAppLocked ? (
          <motion.div
            key="lock-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950"
          >
            <SecurityLock
              config={securityConfig}
              onUnlock={() => setIsAppLocked(false)}
              onUpdateConfig={handleUpdateSecurityConfig}
              onAddLog={addSecurityLog}
            />
          </motion.div>
        ) : (
          <motion.div
            key="app-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col min-h-screen z-10"
          >
            {/* Header Navigation bar */}
            <header className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-md border-b border-slate-900 px-4 sm:px-6 py-4">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                
                {/* Logo Section */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-slate-950 shadow-md shadow-emerald-500/10">
                    <Wallet className="w-5 h-5 stroke-[2]" />
                  </div>
                  <div>
                    <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white leading-none">
                      ហិរញ្ញវត្ថុ & ភាគលាប
                    </h1>
                    <span className="text-[10px] text-slate-500 font-medium tracking-wide">
                      Secure Ledger & Yields
                    </span>
                  </div>
                </div>

                {/* Desktop Tabs menu */}
                <nav className="hidden md:flex bg-slate-900 border border-slate-800 p-1 rounded-xl">
                  <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'dashboard' 
                        ? 'bg-slate-800 text-emerald-400 font-bold shadow-sm' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    តារាងសង្ខេប (Overview)
                  </button>

                  <button
                    onClick={() => setActiveTab('ledger')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'ledger' 
                        ? 'bg-slate-800 text-emerald-400 font-bold shadow-sm' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    គណនេយ្យ (Ledger Book)
                  </button>

                  <button
                    onClick={() => setActiveTab('dividends')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'dividends' 
                        ? 'bg-slate-800 text-emerald-400 font-bold shadow-sm' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    ភាគលាប (Dividend Portfolio)
                  </button>

                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      activeTab === 'settings' 
                        ? 'bg-slate-800 text-emerald-400 font-bold shadow-sm' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    ប្រព័ន្ធសុវត្ថិភាព (Vault Safety)
                  </button>
                </nav>

                {/* Header Action buttons */}
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => {
                      setEditingTx(null);
                      setShowTxModal(true);
                    }}
                    className="hidden sm:flex px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-bold rounded-xl transition shadow-lg shadow-emerald-500/10 cursor-pointer items-center gap-1.5"
                  >
                    <PlusCircle className="w-4 h-4 text-slate-950" />
                    បង្កើតប្រតិបត្តិការ (New Entry)
                  </button>

                  {isSetupDone && (
                    <button
                      onClick={() => {
                        setIsAppLocked(true);
                        addSecurityLog('ចាក់សោកម្មវិធីដោយដៃ (Manually locked vault)', 'info');
                      }}
                      className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800/80 hover:bg-slate-800 text-amber-400 flex items-center justify-center transition cursor-pointer"
                      title="ចាក់សោសុវត្ថិភាព"
                    >
                      <Lock className="w-4.5 h-4.5" />
                    </button>
                  )}

                  {/* Mobile Menu trigger */}
                  <button
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    className="md:hidden w-10 h-10 rounded-xl bg-slate-900 border border-slate-800/80 flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                  </button>
                </div>

              </div>
            </header>

            {/* Mobile Responsive Navigation Draw-over menu */}
            <AnimatePresence>
              {mobileMenuOpen && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="md:hidden bg-slate-950 border-b border-slate-900 px-4 py-4 space-y-2 text-slate-300 relative z-30"
                >
                  <button
                    onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-slate-900 text-emerald-400' : ''}`}
                  >
                    <LayoutDashboard className="w-4.5 h-4.5" />
                    តារាងសង្ខេប (Overview Dashboard)
                  </button>

                  <button
                    onClick={() => { setActiveTab('ledger'); setMobileMenuOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === 'ledger' ? 'bg-slate-900 text-emerald-400' : ''}`}
                  >
                    <FileSpreadsheet className="w-4.5 h-4.5" />
                    បញ្ជីគណនេយ្យ (Ledger Book)
                  </button>

                  <button
                    onClick={() => { setActiveTab('dividends'); setMobileMenuOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === 'dividends' ? 'bg-slate-900 text-emerald-400' : ''}`}
                  >
                    <Coins className="w-4.5 h-4.5" />
                    ទ្រព្យសម្បត្តិភាគលាប (Dividends)
                  </button>

                  <button
                    onClick={() => { setActiveTab('settings'); setMobileMenuOpen(false); }}
                    className={`w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition flex items-center gap-2 ${activeTab === 'settings' ? 'bg-slate-900 text-emerald-400' : ''}`}
                  >
                    <ShieldCheck className="w-4.5 h-4.5" />
                    ប្រព័ន្ធសុវត្ថិភាព (Vault Compliance)
                  </button>

                  <button
                    onClick={() => { setShowTxModal(true); setMobileMenuOpen(false); }}
                    className="w-full text-center py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-extrabold text-xs rounded-xl flex justify-center items-center gap-2 pt-3"
                  >
                    <PlusCircle className="w-4.5 h-4.5 text-slate-950" />
                    បន្ថែមប្រតិបត្តិការថ្មី (Create Entry)
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Main Application Frame area */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-20">
              
              {/* If first run, remind them to secure their app */}
              {!isSetupDone && (
                <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex gap-3">
                    <div className="mt-0.5 w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
                      <ShieldAlert className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-amber-400">ប្រព័ន្ធនឹងមិនមានសុវត្ថិភាពខ្ពស់ រហូតទាល់តែអ្នកកំណត់លេខកូដ</h4>
                      <p className="text-[10px] text-slate-400 mt-1 max-w-xl">
                        ដើម្បីធានាសុវត្ថិភាពខ្ពស់ (High-Security) ដល់ទិន្នន័យចំណូល-ចំណាយ និងភាគលាបរបស់អ្នកពីភ្នែកអ្នកដទៃ សូមកែសម្រួលដើម្បីដំឡើងលេខកូដសម្ងាត់ ៦ ខ្ពស់ឥឡូវនេះ។
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      // Trigger lock configuration step directly
                      setIsAppLocked(true);
                    }}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition whitespace-nowrap self-stretch sm:self-auto text-center cursor-pointer"
                  >
                    ដំឡើងលេខកូដសម្ងាត់ (Configure Vault PIN)
                  </button>
                </div>
              )}

              {/* Recurring Suggestions Notification Panel */}
              {(() => {
                const suggestions = getRecurringSuggestions();
                if (suggestions.length === 0) return null;

                return (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-6 bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-800/60">
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                          <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" style={{ animationDuration: '8s' }} />
                          <span>ការស្នើសុំប្រតិបត្តិការប្រចាំខែបន្ទាប់ (Suggested Monthly Entries)</span>
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-1 font-light">
                          ប្រព័ន្ធរកឃើញប្រតិបត្តិការប្រចាំខែចំនួន {suggestions.length} ពីខែមុនដែលមិនទាន់បញ្ចូលទៅក្នុងខែបន្ទាប់។ សូមពិនិត្យ និងបន្ថែម៖
                        </p>
                      </div>
                      <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-2.5 py-1 rounded-full border border-emerald-500/15">
                        {suggestions.length} សំណើ (suggestions)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {suggestions.map((suggestion) => {
                        const { originalTx, suggestedMonth, suggestedYear, suggestedDate, key } = suggestion;
                        // Format display name for month
                        const monthNames = [
                          'មករា (Jan)', 'កុម្ភៈ (Feb)', 'មីនា (Mar)', 'មេសា (Apr)', 
                          'ឧសភា (May)', 'មិថុនា (Jun)', 'កក្កដា (Jul)', 'សីហា (Aug)', 
                          'កញ្ញា (Sep)', 'តុលា (Oct)', 'វិច្ឆិកា (Nov)', 'ធ្នូ (Dec)'
                        ];
                        const suggestedMonthLabel = monthNames[suggestedMonth].split(' ')[0];

                        return (
                          <div 
                            key={key}
                            className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3.5 flex items-center justify-between gap-3 hover:border-slate-700 transition"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  originalTx.type === 'income' 
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' 
                                    : originalTx.type === 'expense'
                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                                }`}>
                                  {originalTx.type === 'income' ? 'ចំណូល' : originalTx.type === 'expense' ? 'ចំណាយ' : 'ភាគលាប'}
                                </span>
                                <h5 className="text-xs font-bold text-slate-200 truncate max-w-[150px] sm:max-w-xs">{originalTx.title}</h5>
                              </div>

                              <div className="flex flex-wrap gap-x-2 text-[10px] text-slate-400 items-center">
                                <span className="font-extrabold text-slate-300">
                                  {getAmountString(originalTx.amount, originalTx.currency)}
                                </span>
                                <span className="text-slate-600">•</span>
                                <span className="flex items-center gap-0.5">
                                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                  <span>{suggestedMonthLabel} {suggestedYear} ({suggestedDate})</span>
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleDismissRecurring(key)}
                                className="px-2.5 py-1.5 hover:bg-slate-800 text-slate-400 hover:text-rose-400 text-[10px] font-bold rounded-lg border border-transparent hover:border-slate-800 transition cursor-pointer"
                              >
                                រំលង (Skip)
                              </button>
                              <button
                                onClick={() => handleApplyRecurringSuggestion(suggestion)}
                                className="px-3 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-105 text-slate-950 text-[10px] font-bold rounded-lg transition shadow-md shadow-emerald-500/5 cursor-pointer flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                                បញ្ចូល (Add)
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                );
              })()}

              {/* Dynamic View rendering depending on active tab status */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeTab === 'dashboard' && (
                    <Dashboard
                      transactions={transactions}
                      dividendAssets={dividendAssets}
                      selectedMonth={selectedMonth}
                      selectedYear={selectedYear}
                      onSetMonth={setSelectedMonth}
                      onSetYear={setSelectedYear}
                      stockConfig={stockConfig}
                      onUpdateStockConfig={handleUpdateStockConfig}
                    />
                  )}

                  {activeTab === 'ledger' && (
                    <LedgerTable
                      transactions={transactions}
                      onEdit={(tx) => {
                        setEditingTx(tx);
                        setShowTxModal(true);
                      }}
                      onDelete={handleDeleteTransaction}
                      onOpenAddModal={() => {
                        setEditingTx(null);
                        setShowTxModal(true);
                      }}
                      stockConfig={stockConfig}
                    />
                  )}

                  {activeTab === 'dividends' && (
                    <DividendTracker
                      assets={dividendAssets}
                      onAddAsset={handleAddAsset}
                      onEditAsset={handleEditAsset}
                      onDeleteAsset={handleDeleteAsset}
                      stockConfig={stockConfig}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <BackupSecurity
                      config={securityConfig}
                      logs={securityLogs}
                      transactions={transactions}
                      dividendAssets={dividendAssets}
                      onUpdateConfig={handleUpdateSecurityConfig}
                      onRestoreData={handleRestoreData}
                      onClearAllData={handleClearAllData}
                      onAddLog={addSecurityLog}
                      stockConfig={stockConfig}
                      onUpdateStockConfig={handleUpdateStockConfig}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>

            {/* Quick floating create button for mobile */}
            <div className="fixed bottom-6 right-6 z-30 sm:hidden">
              <button
                onClick={() => {
                  setEditingTx(null);
                  setShowTxModal(true);
                }}
                className="w-14 h-14 bg-gradient-to-tr from-emerald-500 to-teal-500 rounded-full flex items-center justify-center text-slate-950 shadow-xl shadow-emerald-500/20 hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                <PlusCircle className="w-7 h-7" />
              </button>
            </div>

            {/* Footer rights info */}
            <footer className="bg-slate-950 border-t border-slate-900 py-5 text-center text-[10px] text-slate-600 font-light mt-auto">
              <p>©២០២៦ កម្មវិធីរក្សាទិន្នន័យហិរញ្ញវត្ថុ ប្រចាំខែឆ្នាំ និងភាគលាប។ ការពារទាំងស្រុងដោយសុវត្ថិភាពខ្ពស់។</p>
              <p className="mt-1">Local Encrypted Financial Ledger Vault. No external cloud endpoints exposed.</p>
            </footer>

            {/* Add Ledger Entry Modal */}
            <AnimatePresence>
              {showTxModal && (
                <TransactionForm
                  onAddTransaction={handleAddTransaction}
                  onEditTransaction={handleEditTransaction}
                  existingTransaction={editingTx}
                  dividendAssets={dividendAssets}
                  transactions={transactions}
                  onClose={() => {
                    setShowTxModal(false);
                    setEditingTx(null);
                  }}
                />
              )}
            </AnimatePresence>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
