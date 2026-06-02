/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, 
  Trash2, 
  Edit3, 
  ArrowUpRight, 
  ArrowDownRight, 
  Download, 
  FileSpreadsheet, 
  ChevronLeft, 
  ChevronRight, 
  Award,
  PlusCircle,
  Filter,
  CheckCircle2,
  SlidersHorizontal,
  Calendar,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction, TransactionType, TRANSACTION_CATEGORIES, KHR_USD_EXCHANGE_RATE, StockConfig } from '../types';

interface LedgerTableProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onOpenAddModal: () => void;
  stockConfig: StockConfig;
}

export default function LedgerTable({ transactions, onEdit, onDelete, onOpenAddModal, stockConfig }: LedgerTableProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [minAmount, setMinAmount] = useState<string>('');
  const [maxAmount, setMaxAmount] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [isAdvancedOpen, setIsAdvancedOpen] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Filter transactions
  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;
    
    // Amount range filtering
    let matchesMinAmount = true;
    if (minAmount && minAmount.trim() !== '') {
      matchesMinAmount = t.amount >= parseFloat(minAmount);
    }
    
    let matchesMaxAmount = true;
    if (maxAmount && maxAmount.trim() !== '') {
      matchesMaxAmount = t.amount <= parseFloat(maxAmount);
    }

    // Date range filtering
    let matchesStartDate = true;
    if (startDate) {
      matchesStartDate = t.date >= startDate;
    }
    
    let matchesEndDate = true;
    if (endDate) {
      matchesEndDate = t.date <= endDate;
    }
    
    return matchesSearch && matchesType && matchesCategory && matchesMinAmount && matchesMaxAmount && matchesStartDate && matchesEndDate;
  });

  // Pagination calculation
  const totalItems = filteredTransactions.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedTransactions = filteredTransactions.slice(startIndex, endIndex);

  const getAmountFormatted = (amount: number, type: 'USD' | 'KHR') => {
    if (type === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    } else {
      return new Intl.NumberFormat('km-KH', { style: 'currency', currency: 'KHR', maximumFractionDigits: 0 }).format(amount) + ' ៛';
    }
  };

  const getCategoryLabel = (type: TransactionType, catValue: string) => {
    const list = TRANSACTION_CATEGORIES[type];
    const found = list.find(item => item.value === catValue);
    return found ? found.label.split(' ')[0] : catValue; // Khmer label only
  };

  // EXCEL / CSV Export Logic with Unicode UTF-8 BOM
  const handleExportExcel = () => {
    const listToExport = filteredTransactions;
    if (listToExport.length === 0) return;

    // Headers with Khmer names
    const headers = [
      'កាលបរិច្ឆេទ (Date)', 
      'ប្រភេទ (Type)', 
      'ចំណងជើង (Title)', 
      'ចំនួនទឹកប្រាក់ (Amount)', 
      'រូបីយវត្ថុ (Currency)', 
      'ប្រភេទក្រុម (Category)', 
      'តម្លៃសមមូលជាដុល្លារ (USD Value)',
      'តម្លៃសមមូលជារៀល (KHR Value)',
      'កំណត់ចំណាំ (Notes)'
    ];

    const rows = listToExport.map(t => {
      const typeKhmer = t.type === 'income' ? 'ចំណូល (Income)' : t.type === 'expense' ? 'ចំណាយ (Expense)' : 'ភាគលាប (Dividend)';
      const catLabel = TRANSACTION_CATEGORIES[t.type].find(c => c.value === t.category)?.label.split(' ')[0] || t.category;
      
      const exRateVal = stockConfig?.exchangeRateKhrUsd || KHR_USD_EXCHANGE_RATE;
      const usdVal = t.currency === 'USD' ? t.amount : t.amount / exRateVal;
      const khrVal = t.currency === 'KHR' ? t.amount : t.amount * exRateVal;

      return [
        t.date,
        typeKhmer,
        `"${t.title.replace(/"/g, '""')}"`,
        t.amount,
        t.currency,
        `"${catLabel}"`,
        usdVal.toFixed(2),
        Math.round(khrVal),
        t.notes ? `"${t.notes.replace(/"/g, '""')}"` : ''
      ].join(',');
    });

    // Excel CSV structure with UTF-8 Byte Order Mark (\uFEFF) to support Khmer unicode character display properly
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `របាយការណ៍ហិរញ្ញវត្ថុ_Finance_Ledger_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const advancedFiltersCount = [
    minAmount !== '',
    maxAmount !== '',
    startDate !== '',
    endDate !== ''
  ].filter(Boolean).length;

  return (
    <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 space-y-4">
      {/* Table search bar & Controls */}
      <div className="flex flex-col lg:flex-row gap-3.5 justify-between items-stretch lg:items-center">
        
        {/* Search input and advanced search toggle */}
        <div className="relative flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-slate-500" />
            <input
              type="text"
              placeholder="ស្វែងរកប្រតិបត្តិការ... (Search Title / Notes)"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-950/40 text-slate-200 text-xs border border-slate-800/80 rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-emerald-500 placeholder-slate-500"
            />
          </div>

          <button
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isAdvancedOpen || advancedFiltersCount > 0
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-950/40 text-slate-400 border-slate-800/80 hover:text-slate-300'
            }`}
            title="តម្រងស្វែងរកកម្រិតខ្ពស់ (Advanced Search & Filters)"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">តម្រងកម្រិតខ្ពស់</span>
            {advancedFiltersCount > 0 && (
              <span className="bg-emerald-500 text-slate-950 text-[10px] px-1.5 py-0.5 rounded-full font-bold font-mono leading-none">
                {advancedFiltersCount}
              </span>
            )}
            {isAdvancedOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Filter selectors */}
        <div className="flex flex-wrap lg:flex-nowrap gap-2">
          
          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as any);
              setCategoryFilter('all');
              setCurrentPage(1);
            }}
            className="bg-slate-950/40 text-xs text-slate-300 border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 font-medium cursor-pointer"
          >
            <option value="all">គ្រប់ប្រភេទ (All Types)</option>
            <option value="income">ចំណូល (Incomes Only)</option>
            <option value="expense">ចំណាយ (Spending Only)</option>
            <option value="dividend">ភាគលាប (Dividends Only)</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-slate-950/40 text-xs text-slate-300 border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 font-medium cursor-pointer"
          >
            <option value="all">គ្រប់ផ្នែកទាំងអស់ (All Categories)</option>
            {typeFilter !== 'all' ? (
              TRANSACTION_CATEGORIES[typeFilter].map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))
            ) : (
              Object.entries(TRANSACTION_CATEGORIES).flatMap(([type, list]) => 
                list.map(cat => (
                  <option key={`${type}-${cat.value}`} value={cat.value}>{cat.label} ({type})</option>
                ))
              )
            )}
          </select>

          {/* Export to Excel */}
          <button
            onClick={handleExportExcel}
            disabled={filteredTransactions.length === 0}
            className="bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700/80 text-xs px-4 py-2 rounded-xl transition flex items-center justify-center gap-1.5 font-bold cursor-pointer disabled:opacity-40"
          >
            <FileSpreadsheet className="w-4.5 h-4.5" />
            នាំចេញជា Excel
          </button>
        </div>
      </div>

      {/* Advanced Filters Drawer Panel */}
      <AnimatePresence>
        {isAdvancedOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="bg-slate-950/30 border border-slate-800/60 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              
              {/* Start Date */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-sky-400" />
                  <span>កាលបរិច្ឆេទចាប់ផ្តើម (Start Date)</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-slate-950/80 text-xs text-slate-250 border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              {/* End Date */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-rose-400" />
                  <span>កាលបរិច្ឆេទបញ្ចប់ (End Date)</span>
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-slate-950/80 text-xs text-slate-250 border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              {/* Min Amount */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <span className="text-emerald-400 font-bold">$</span>
                  <span>ទឹកប្រាក់ទាបបំផុត (Min Amount)</span>
                </label>
                <input
                  type="number"
                  placeholder="តម្លៃទាបបំផុត (e.g. 10)"
                  value={minAmount}
                  onChange={(e) => {
                    setMinAmount(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-slate-950/80 text-xs text-slate-250 border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              {/* Max Amount */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <span className="text-rose-400 font-bold">$</span>
                  <span>ទឹកប្រាក់ខ្ពស់បំផុត (Max Amount)</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    placeholder="តម្លៃខ្ពស់បំផុត (e.g. 1000)"
                    value={maxAmount}
                    onChange={(e) => {
                      setMaxAmount(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-950/80 text-xs text-slate-250 border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 font-mono pr-12"
                  />
                  {(minAmount || maxAmount || startDate || endDate) && (
                    <button
                      onClick={() => {
                        setMinAmount('');
                        setMaxAmount('');
                        setStartDate('');
                        setEndDate('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-2.5 top-2 text-[10px] text-rose-400 hover:text-rose-300 font-bold transition flex items-center gap-0.5 cursor-pointer bg-slate-950/90 px-1.5 py-0.5 rounded-md border border-rose-500/10"
                      title="Clear advanced filters"
                    >
                      <X className="w-3 h-3" />
                      សម្អាត
                    </button>
                  )}
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ledger Table Container */}
      <div className="overflow-x-auto rounded-xl border border-slate-800/60 bg-slate-950/15">
        <table className="w-full text-xs text-left border-collapse min-w-[650px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold bg-slate-900/40">
              <th className="px-4 py-3.5">កាលបរិច្ឆេទ (Date)</th>
              <th className="px-4 py-3.5">ប្រភេទ (Type)</th>
              <th className="px-4 py-3.5">ពិពណ៌នា (Description)</th>
              <th className="px-4 py-3.5">ចំណែកក្រុម (Category)</th>
              <th className="px-4 py-3.5 text-right">ទឹកប្រាក់ (Amount)</th>
              <th className="px-4 py-3.5 text-center">សកម្មភាព (Actions)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {paginatedTransactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-10 px-4 text-slate-500">
                  <div className="flex flex-col items-center justify-center max-w-sm mx-auto space-y-2">
                    <Filter className="w-8 h-8 text-slate-700" />
                    <p className="font-semibold text-slate-400">មិនរកឃើញរបាយការណ៍សោះឡើយ</p>
                    <p className="text-[10px] text-slate-600">គ្មានប្រតិបត្តិការណាត្រូវនឹងតម្រង ឬក៏អ្នកមិនទាន់បានបញ្ចូលគណនេយ្យនៅឡើយ។</p>
                    <button
                      onClick={onOpenAddModal}
                      className="mt-2 text-[10px] bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" /> បញ្ចូលឥឡូវនេះ
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                const isDividend = tx.type === 'dividend';

                return (
                  <tr key={tx.id} className="hover:bg-slate-800/25 transition-colors">
                    {/* Date */}
                    <td className="px-4 py-3.5 text-slate-300 font-mono font-medium whitespace-nowrap">
                      {tx.date}
                    </td>

                    {/* Type Badge */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        isIncome 
                          ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20' 
                          : isDividend
                          ? 'bg-amber-500/5 text-amber-400 border-amber-500/20'
                          : 'bg-rose-500/5 text-rose-400 border-rose-500/20'
                      }`}>
                        {isIncome ? (
                          <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                        ) : isDividend ? (
                          <Award className="w-3 h-3 text-amber-500" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3 text-rose-400" />
                        )}
                        {tx.type === 'income' ? 'ចំណូល' : tx.type === 'expense' ? 'ចំណាយ' : 'ភាគលាប'}
                      </span>
                    </td>

                    {/* Description */}
                    <td className="px-4 py-3.5 max-w-sm">
                      <div className="font-semibold text-slate-200 line-clamp-1">{tx.title}</div>
                      {tx.notes && (
                        <div className="text-[10px] text-slate-500 font-light truncate mt-0.5">
                          {tx.notes}
                        </div>
                      )}
                    </td>

                    {/* Category Label */}
                    <td className="px-4 py-3.5 text-slate-300 whitespace-nowrap">
                      {getCategoryLabel(tx.type, tx.category)}
                    </td>

                    {/* Amount */}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <span className={`font-bold font-mono tracking-tight ${
                        isIncome 
                          ? 'text-emerald-400' 
                          : isDividend
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }`}>
                        {isIncome || isDividend ? '+' : '-'} {getAmountFormatted(tx.amount, tx.currency)}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onEdit(tx)}
                          className="w-7.5 h-7.5 rounded-lg border border-slate-800 hover:border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
                          title="កែប្រែ"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('តើអ្នកប្រាកដជាចង់លុបប្រតិបត្តិការនេះមែនទេ? (Delete ledger?)')) {
                              onDelete(tx.id);
                            }
                          }}
                          className="w-7.5 h-7.5 rounded-lg border border-slate-800 hover:border-rose-900/50 hover:bg-rose-950/20 text-slate-500 hover:text-rose-400 flex items-center justify-center transition cursor-pointer"
                          title="លុបចោល"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 text-slate-500 text-xxs font-semibold">
          <span>បង្ហាញ {startIndex + 1} ដល់ {endIndex} នៃគណនេយ្យសរុប {totalItems}</span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 rounded-lg border border-slate-800 hover:bg-slate-800/80 flex items-center justify-center disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-300 font-mono">
              ទំព័រ {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-8 h-8 rounded-lg border border-slate-800 hover:bg-slate-800/80 flex items-center justify-center disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
