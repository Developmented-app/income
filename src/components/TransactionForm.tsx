/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, X, Tag, DollarSign, Calendar, Edit3, CircleAlert, Briefcase, Award, RefreshCw } from 'lucide-react';
import { Transaction, TransactionType, CurrencyType, DividendAsset, TRANSACTION_CATEGORIES } from '../types';

interface TransactionFormProps {
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => void;
  onEditTransaction?: (id: string, tx: Omit<Transaction, 'id'>) => void;
  existingTransaction?: Transaction | null;
  dividendAssets: DividendAsset[];
  transactions?: Transaction[];
  onClose: () => void;
}

export default function TransactionForm({
  onAddTransaction,
  onEditTransaction,
  existingTransaction,
  dividendAssets,
  transactions = [],
  onClose
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>('income');
  const [title, setTitle] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyType>('USD');
  const [category, setCategory] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');
  const [assetId, setAssetId] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [suggestion, setSuggestion] = useState<{
    category: string;
    type: TransactionType;
    label: string;
    matchedTitle: string;
    score: number;
  } | null>(null);

  // AI-assisted category auto-suggestion
  useEffect(() => {
    if (!title || title.trim().length < 2 || !transactions || transactions.length === 0) {
      setSuggestion(null);
      return;
    }

    const currentTitleClean = title.toLowerCase().trim();
    
    let bestMatch: {
      category: string;
      type: TransactionType;
      matchedTitle: string;
      score: number;
    } | null = null;

    const calculateScore = (str1: string, str2: string): number => {
      const s1 = str1.toLowerCase().trim();
      const s2 = str2.toLowerCase().trim();
      
      if (!s1 || !s2) return 0;
      if (s1 === s2) return 1.0;
      
      if (s1.includes(s2) || s2.includes(s1)) {
        return 0.7 * (Math.min(s1.length, s2.length) / Math.max(s1.length, s2.length));
      }
      
      const words1 = s1.split(/\s+/).filter(w => w.length > 0);
      const words2 = s2.split(/\s+/).filter(w => w.length > 0);
      
      if (words1.length === 0 || words2.length === 0) return 0;
      
      const set1 = new Set(words1);
      const set2 = new Set(words2);
      
      let intersection = 0;
      for (const w of set1) {
        if (set2.has(w)) {
          intersection++;
        }
      }
      
      const union = new Set([...words1, ...words2]).size;
      return union > 0 ? (intersection / union) * 0.8 : 0;
    };

    const THRESHOLD = 0.25;
    
    for (const tx of transactions) {
      const score = calculateScore(currentTitleClean, tx.title);
      if (score > THRESHOLD) {
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = {
            category: tx.category,
            type: tx.type,
            matchedTitle: tx.title,
            score: score
          };
        }
      }
    }

    if (bestMatch) {
      const categoryObj = TRANSACTION_CATEGORIES[bestMatch.type]?.find(c => c.value === bestMatch!.category);
      if (categoryObj) {
        setSuggestion({
          category: bestMatch.category,
          type: bestMatch.type,
          label: categoryObj.label,
          matchedTitle: bestMatch.matchedTitle,
          score: bestMatch.score
        });
      } else {
        setSuggestion(null);
      }
    } else {
      setSuggestion(null);
    }
  }, [title, transactions]);

  const applySuggestion = () => {
    if (!suggestion) return;
    
    if (suggestion.type !== type) {
      setType(suggestion.type);
      if (suggestion.type !== 'dividend') {
        setAssetId('');
      } else if (dividendAssets.length > 0) {
        setAssetId(dividendAssets[0].id);
      }
    }
    setCategory(suggestion.category);
  };

  // Hydrate if editing
  useEffect(() => {
    if (existingTransaction) {
      setType(existingTransaction.type);
      setTitle(existingTransaction.title);
      setAmount(existingTransaction.amount.toString());
      setCurrency(existingTransaction.currency);
      setCategory(existingTransaction.category);
      setDate(existingTransaction.date);
      setNotes(existingTransaction.notes || '');
      setAssetId(existingTransaction.assetId || '');
      setIsRecurring(existingTransaction.isRecurring || false);
    } else {
      // Default category
      setCategory(TRANSACTION_CATEGORIES.income[0].value);
      setIsRecurring(false);
    }
  }, [existingTransaction]);

  // Sync category defaults when type changes
  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setCategory(TRANSACTION_CATEGORIES[newType][0].value);
    if (newType !== 'dividend') {
      setAssetId('');
    } else if (dividendAssets.length > 0) {
      setAssetId(dividendAssets[0].id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('សូមបញ្ចូលចំណងជើង ឬឈ្មោះប្រតិបត្តិការ (Please enter a name)');
      return;
    }
    const valAmount = parseFloat(amount);
    if (isNaN(valAmount) || valAmount <= 0) {
      setErrorMsg('សូមបញ្ចូលចំនួនទឹកប្រាក់ឲ្យបានត្រឹមត្រូវ (Please enter a valid amount)');
      return;
    }

    const txDate = new Date(date);
    const month = txDate.getMonth(); // 0-11
    const year = txDate.getFullYear();

    const payload: Omit<Transaction, 'id'> = {
      type,
      title: title.trim(),
      amount: valAmount,
      currency,
      category,
      date,
      month,
      year,
      notes: notes.trim() || undefined,
      assetId: type === 'dividend' && assetId ? assetId : undefined,
      isRecurring
    };

    if (existingTransaction && onEditTransaction) {
      onEditTransaction(existingTransaction.id, payload);
    } else {
      onAddTransaction(payload);
    }
    onClose();
  };

  const activeCategories = TRANSACTION_CATEGORIES[type];

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-50 overflow-y-auto max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
              {existingTransaction ? <Edit3 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-200">
                {existingTransaction ? 'កែសម្រួលគណនេយ្យ (Edit Entry)' : 'បន្ថែមប្រតិបត្តិការថ្មី (Add Transaction)'}
              </h2>
              <p className="text-[10px] text-slate-500">Add secure income, expense or dividend flows</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800/40 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Transaction Type Tabs */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">
              ប្រភេទប្រតិបត្តិការ (Type)
            </label>
            <div className="flex bg-slate-950/50 p-1.5 rounded-2xl border border-slate-800">
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                  type === 'income'
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ចំណូល (Income)
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                  type === 'expense'
                    ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ចំណាយ (Spent)
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('dividend')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                  type === 'dividend'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ភាគលាប (Dividend)
              </button>
            </div>
          </div>

          {/* Amount & Currency */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                ចំនួនទឹកប្រាក់ (Amount)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono"
                />
                <div className="absolute right-3 top-3 text-slate-500 pointer-events-none text-xs">
                  {currency}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                រូបីយវត្ថុ (Unit)
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyType)}
                className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-emerald-500 font-bold"
              >
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
              </select>
            </div>
          </div>

          {/* Title or Merchant Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">
              ចំណងជើង/ប្រភព (Title / Narration)
            </label>
            <input
              type="text"
              required
              placeholder={type === 'income' ? 'ឧ. បើកប្រាក់ខែប្រចាំខែ' : type === 'expense' ? 'ឧ. ទិញកាហ្វេប្រចាំថ្ងៃ' : 'ឧ. ចំណូលភាគលាបក្រុមហ៊ុន Acme'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500"
            />
            <AnimatePresence>
              {suggestion && (
                <motion.div
                  initial={{ opacity: 0, y: -4, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  className="mt-2 overflow-hidden"
                >
                  {type === suggestion.type && category === suggestion.category ? (
                    <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 bg-emerald-550/10 border border-emerald-500/20 px-3 py-2 rounded-xl font-medium">
                      <span className="flex h-1.5 w-1.5 relative shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                      </span>
                      <span className="leading-tight">ម៉ាស៊ីន AI បានគ្រប់គ្រងនិងកំណត់ក្រុមរួចរាល់៖ <strong>{suggestion.label}</strong> (ផ្អែកលើ "{suggestion.matchedTitle}")</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 text-[10px] bg-slate-950/40 border border-slate-850 p-2 px-3 rounded-xl">
                      <div className="flex items-center gap-1.5 text-slate-300 min-w-0">
                        <span className="font-bold text-emerald-400 flex items-center gap-0.5 font-mono text-[9px] bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/20 shrink-0">💡 AI SUGGESTION</span>
                        <span className="truncate leading-tight">
                          ក្រុម៖ <strong>{suggestion.label}</strong> {suggestion.type === 'income' ? '(ចំណូល)' : suggestion.type === 'expense' ? '(ចំណាយ)' : '(ភាគលាប)'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={applySuggestion}
                        className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-2.5 py-1 rounded-lg font-extrabold text-[9px] cursor-pointer transition shrink-0 shadow-sm"
                      >
                        យល់ព្រម (Apply)
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dynamic Dividend Asset reference selector */}
          {type === 'dividend' && dividendAssets.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-400" />
                <span>ភ្ជាប់ទៅកាន់ទ្រព្យសកម្ម (Link to Dividend Asset)</span>
              </label>
              <select
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-3 py-3 text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="">ជ្រើសរើសក្រុមហ៊ុន/ទ្រព្យសកម្ម (None / Standalone payout)</option>
                {dividendAssets.map(asset => (
                  <option key={asset.id} value={asset.id}>
                    {asset.name} ({asset.ticker || 'No Ticker'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Category Selector & Date picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                ប្រភេទក្រុម (Category)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-3 py-3 text-xs focus:outline-none focus:border-emerald-500"
              >
                {activeCategories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2">
                កាលបរិច្ឆេទ (Transaction Date)
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-[10px] text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Recurring Option */}
          <div className="p-3 bg-slate-950/40 border border-slate-800 rounded-2xl flex items-center justify-between gap-3">
            <div className="flex-1">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <RefreshCw className={`w-4 h-4 text-emerald-400 ${isRecurring ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
                <span>ប្រតិបត្តិការប្រចាំខែ (Monthly Recurring)</span>
              </label>
              <p className="text-[10px] text-slate-500 mt-0.5 mt-1 font-light">
                សម្គាល់ជាប្រតិបត្តិការប្រចាំខែដើម្បីទទួលបានការស្នើសុំបង្កើតស្វ័យប្រវត្តនៅខែបន្ទាប់។ (Suggest adding next month)
              </p>
            </div>
            <button
              type="button"
              id="recurring-toggle-btn"
              onClick={() => setIsRecurring(!isRecurring)}
              className={`w-11 h-6 rounded-full transition-colors relative flex items-center px-1 shrink-0 cursor-pointer ${
                isRecurring ? 'bg-emerald-500' : 'bg-slate-800'
              }`}
            >
              <div 
                className={`w-4 h-4 rounded-full bg-slate-950 transition-all ${
                  isRecurring ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Optional comments detail */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2">
              កំណត់ចំណាំបន្ថែម (Optional Notes)
            </label>
            <textarea
              placeholder="ព័ត៌មានលម្អិតបន្ថែម..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-400 flex items-center gap-2">
              <CircleAlert className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 border border-slate-800 hover:bg-slate-800/80 text-slate-400 hover:text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              បោះបង់ (Cancel)
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold rounded-xl transition shadow-lg shadow-emerald-500/5 cursor-pointer"
            >
              {existingTransaction ? 'រក្សាទុក (Save Changes)' : 'បន្ថែមប្រតិបត្តិការ (Save Ledger)'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
