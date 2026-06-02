/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  DollarSign, 
  TrendingUp, 
  Percent, 
  Calendar, 
  Wallet, 
  PieChart as PieIcon, 
  BarChart4, 
  TrendingDown, 
  Award, 
  Layers,
  Globe,
  RefreshCw,
  Edit2,
  Check
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';
import { Transaction, DividendAsset, CurrencyType, KHR_USD_EXCHANGE_RATE, TRANSACTION_CATEGORIES, StockConfig } from '../types';

interface DashboardProps {
  transactions: Transaction[];
  dividendAssets: DividendAsset[];
  selectedMonth: number | 'all';
  selectedYear: number | 'all';
  onSetMonth: (m: number | 'all') => void;
  onSetYear: (y: number | 'all') => void;
  stockConfig: StockConfig;
  onUpdateStockConfig: (newConfig: StockConfig) => void;
}

const MONTHS_KHMER = [
  'មករា (Jan)', 'កុម្ភៈ (Feb)', 'មីនា (Mar)', 'មេសា (Apr)', 
  'ឧសភា (May)', 'មិថុនា (Jun)', 'កក្កដា (Jul)', 'សីហា (Aug)', 
  'កញ្ញា (Sep)', 'តុលា (Oct)', 'វិច្ឆិកា (Nov)', 'ធ្នូ (Dec)'
];

export default function Dashboard({ 
  transactions, 
  dividendAssets, 
  selectedMonth, 
  selectedYear, 
  onSetMonth, 
  onSetYear,
  stockConfig,
  onUpdateStockConfig
}: DashboardProps) {
  const [currencyMode, setCurrencyMode] = useState<CurrencyType>('USD');

  const exRate = stockConfig?.exchangeRateKhrUsd || KHR_USD_EXCHANGE_RATE;

  // Real-time exchange rate controls
  const [isEditingRate, setIsEditingRate] = useState<boolean>(false);
  const [manualRateVal, setManualRateVal] = useState<string>(exRate.toString());
  const [isFetchingRate, setIsFetchingRate] = useState<boolean>(false);
  const [fxStatusMsg, setFxStatusMsg] = useState<string | null>(null);

  // Sync state if config from parent updates
  useEffect(() => {
    setManualRateVal(exRate.toString());
  }, [exRate]);

  // Filter records based on selected dropdown month & year
  const filteredTx = transactions.filter(t => {
    const matchMonth = selectedMonth === 'all' || t.month === selectedMonth;
    const matchYear = selectedYear === 'all' || t.year === selectedYear;
    return matchMonth && matchYear;
  });

  // Calculate stats
  // Convert any amount of other currency to the target currency for consistent sum
  const getAmountInTarget = (amount: number, fromCurr: CurrencyType, target: CurrencyType) => {
    if (fromCurr === target) return amount;
    if (fromCurr === 'USD' && target === 'KHR') return amount * exRate;
    // KHR to USD
    return amount / exRate;
  };

  const getAmountFormatted = (amount: number, type: CurrencyType) => {
    if (type === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    } else {
      return new Intl.NumberFormat('km-KH', { style: 'currency', currency: 'KHR', maximumFractionDigits: 0 }).format(amount) + ' ៛';
    }
  };

  const totalIncome = filteredTx
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + getAmountInTarget(t.amount, t.currency, currencyMode), 0);

  const totalExpense = filteredTx
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + getAmountInTarget(t.amount, t.currency, currencyMode), 0);

  const totalDividendTx = filteredTx
    .filter(t => t.type === 'dividend')
    .reduce((sum, t) => sum + getAmountInTarget(t.amount, t.currency, currencyMode), 0);

  const netBalance = totalIncome + totalDividendTx - totalExpense;

  // Monthly breakdown for SVG/Recharts bar charts
  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const txForMonth = transactions.filter(t => t.month === i && (selectedYear === 'all' || t.year === selectedYear));
    const inc = txForMonth.filter(t => t.type === 'income').reduce((sum, t) => sum + getAmountInTarget(t.amount, t.currency, currencyMode), 0);
    const exp = txForMonth.filter(t => t.type === 'expense').reduce((sum, t) => sum + getAmountInTarget(t.amount, t.currency, currencyMode), 0);
    const div = txForMonth.filter(t => t.type === 'dividend').reduce((sum, t) => sum + getAmountInTarget(t.amount, t.currency, currencyMode), 0);
    return {
      monthName: MONTHS_KHMER[i].split(' ')[0], // only khmer month label
      fullMonthName: MONTHS_KHMER[i],
      income: inc + div,
      expense: exp,
      dividend: div,
      generalIncome: inc,
    };
  });

  const maxMonthValue = Math.max(...monthlyData.map(d => Math.max(d.income, d.expense)), 100);

  // Custom Recharts Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const totalInc = data.generalIncome + data.dividend;
      const netVal = totalInc - data.expense;
      return (
        <div className="bg-slate-950/95 border border-slate-800 text-[11px] text-slate-300 rounded-xl p-3 shadow-xl flex flex-col gap-1.5 backdrop-blur-md">
          <p className="font-bold border-b border-slate-800 pb-1 text-slate-200">{data.fullMonthName}</p>
          <div className="space-y-1">
            <p className="font-semibold text-[#10b981] flex justify-between gap-6">
              <span>ចំណូលទូទៅ (Income):</span>
              <span>{getAmountFormatted(data.generalIncome, currencyMode)}</span>
            </p>
            <p className="font-semibold text-[#fbbf24] flex justify-between gap-6">
              <span>ចំណែកភាគលាប (Dividend):</span>
              <span>{getAmountFormatted(data.dividend, currencyMode)}</span>
            </p>
            <p className="font-semibold text-[#f43f5e] flex justify-between gap-6">
              <span>ចំណាយ (Expense):</span>
              <span>{getAmountFormatted(data.expense, currencyMode)}</span>
            </p>
          </div>
          <div className="border-t border-slate-800 pt-1 mt-1 text-[10px] text-slate-400 flex justify-between gap-6">
            <span>សមតុល្យខែនេះ (Net):</span>
            <span className={`font-bold ${netVal >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
              {getAmountFormatted(netVal, currencyMode)}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // Expense distribution by categories
  const expenseByCategoryMap: Record<string, number> = {};
  filteredTx.filter(t => t.type === 'expense').forEach(t => {
    const amount = getAmountInTarget(t.amount, t.currency, currencyMode);
    expenseByCategoryMap[t.category] = (expenseByCategoryMap[t.category] || 0) + amount;
  });

  const expenseCategories = Object.entries(expenseByCategoryMap)
    .map(([catKey, total]) => {
      // Find labeled name
      const found = TRANSACTION_CATEGORIES.expense.find(c => c.value === catKey);
      return {
        key: catKey,
        label: found ? found.label.split(' ')[0] : catKey, // Khmer label first
        englishLabel: found ? found.label.substring(found.label.indexOf('(')) : '',
        total,
        percentage: totalExpense > 0 ? (total / totalExpense) * 100 : 0
      };
    })
    .sort((a, b) => b.total - a.total);

  // Dividend yield dashboard calculations
  const totalDividendPortfolioValue = dividendAssets.reduce((sum, asset) => {
    const cost = asset.sharesCount * asset.purchasePricePerShare;
    return sum + getAmountInTarget(cost, asset.currency, currencyMode);
  }, 0);

  const estimatedAnnualDividends = dividendAssets.reduce((sum, asset) => {
    const dps = asset.estimatedAnnualPayoutPerShare || 0;
    const annualPayout = asset.sharesCount * dps;
    return sum + getAmountInTarget(annualPayout, asset.currency, currencyMode);
  }, 0);

  const averageYieldPercent = totalDividendPortfolioValue > 0 
    ? (estimatedAnnualDividends / totalDividendPortfolioValue) * 100 
    : 0;

  // All-time Cash Balance calculation for Net Worth
  const allTimeIncomeUSD = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + (t.currency === 'USD' ? t.amount : t.amount / exRate), 0);
  
  const allTimeExpenseUSD = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + (t.currency === 'USD' ? t.amount : t.amount / exRate), 0);

  const allTimeDividendTxUSD = transactions
    .filter(t => t.type === 'dividend')
    .reduce((sum, t) => sum + (t.currency === 'USD' ? t.amount : t.amount / exRate), 0);

  const allTimeCashBalanceUSD = allTimeIncomeUSD + allTimeDividendTxUSD - allTimeExpenseUSD;

  // Investment Holdings in USD
  const totalHoldingsUSD = dividendAssets.reduce((sum, asset) => {
    const value = asset.sharesCount * asset.currentPricePerShare;
    return sum + (asset.currency === 'USD' ? value : value / exRate);
  }, 0);

  const totalNetWorthUSD = allTimeCashBalanceUSD + totalHoldingsUSD;

  // Exchange rate controllers
  const handleFetchLiveRate = async () => {
    setIsFetchingRate(true);
    setFxStatusMsg('កំពុងទាញយកអត្រាប្តូរប្រាក់ផ្ទាល់ (Fetching live rates...)');
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!response.ok) throw new Error('API fetch failed');
      const data = await response.json();
      if (data && data.rates && data.rates.KHR) {
        const liveRate = Math.round(data.rates.KHR);
        onUpdateStockConfig({
          ...stockConfig,
          exchangeRateKhrUsd: liveRate
        });
        setManualRateVal(liveRate.toString());
        setFxStatusMsg(`បានទាញយកអត្រាប្តូរប្រាក់ជោគជ័យ៖ 1$ = ${liveRate.toLocaleString('km-KH')} ៛ (Updated to 1$ = ${liveRate.toLocaleString()} KHR)`);
        setTimeout(() => setFxStatusMsg(null), 8000);
      } else {
        throw new Error('No KHR rate found');
      }
    } catch (err) {
      console.error(err);
      setFxStatusMsg('បរាជ័យក្នុងការទាញយកអត្រាប្តូរប្រាក់ (Failed to fetch live rate).');
      setTimeout(() => setFxStatusMsg(null), 6000);
    } finally {
      setIsFetchingRate(false);
    }
  };

  const handleSaveManualRate = () => {
    const rateNumber = parseFloat(manualRateVal);
    if (isNaN(rateNumber) || rateNumber <= 0) {
      alert('សូមបញ្ចូលអត្រាប្តូរប្រាក់ដែលត្រឹមត្រូវ និងធំជាងសូន្យ (Please enter a valid rate > 0).');
      return;
    }
    onUpdateStockConfig({
      ...stockConfig,
      exchangeRateKhrUsd: rateNumber
    });
    setIsEditingRate(false);
    setFxStatusMsg(`អត្រាប្តូរប្រាក់ត្រូវបានដាក់កំណត់ដោយដៃ៖ 1$ = ${rateNumber.toLocaleString('km-KH')} ៛ (Manual override saved)`);
    setTimeout(() => setFxStatusMsg(null), 5000);
  };

  // Years option
  const years = Array.from(new Set(transactions.map(t => t.year))).sort((a,b) => b-a);
  if (years.length === 0) years.push(new Date().getFullYear());

  return (
    <div className="space-y-6">
      {/* Upper Control Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-slate-900/60 border border-slate-800 p-4 rounded-2xl backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span>តម្រងទិន្នន័យ (Filters)៖</span>
          </div>

          {/* Year selector */}
          <select
            value={selectedYear}
            onChange={(e) => onSetYear(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">ឆ្នាំទាំងអស់ (All Years)</option>
            {years.map(yr => (
              <option key={yr} value={yr}>{yr} ឆ្នាំ</option>
            ))}
          </select>

          {/* Month selector */}
          <select
            value={selectedMonth}
            onChange={(e) => onSetMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">គ្រប់ខែទាំងអស់ (All Months)</option>
            {MONTHS_KHMER.map((m, idx) => (
              <option key={idx} value={idx}>{m}</option>
            ))}
          </select>
        </div>

        {/* Currency Switcher */}
        <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 self-stretch sm:self-auto justify-center">
          <button
            onClick={() => setCurrencyMode('USD')}
            className={`flex-1 sm:flex-none px-4 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer ${
              currencyMode === 'USD' 
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" />
            USD ($)
          </button>
          <button
            onClick={() => setCurrencyMode('KHR')}
            className={`flex-1 sm:flex-none px-4 py-1 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer ${
              currencyMode === 'KHR' 
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>៛ KHR</span>
          </button>
        </div>
      </div>

      {/* Unified Net Worth & FX Conversion Center */}
      <div id="unified-networth-center" className="bg-gradient-to-br from-slate-900/80 via-slate-900/40 to-slate-950/80 border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden backdrop-blur-md">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <Globe className="w-48 h-48 text-emerald-400 animate-[spin_60s_linear_infinite]" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
          
          {/* Column A: Net Worth Summary Values */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">សេចក្តីសង្ខេបទ្រព្យសម្បត្តិសរុប (Total Net Worth Summary)</h3>
              </div>
              <p className="text-xs text-slate-500 font-light leading-relaxed">
                តម្លៃសុទ្ធសរុបរួមបញ្ចូលសាច់ប្រាក់សល់ក្នុងបញ្ជី និងតម្លៃទីផ្សារបច្ចុប្បន្ននៃភាគហ៊ុនទាំងអស់របស់អ្នក។ (Unified sum of accumulated physical ledger cash and live stock holdings converted into a single base.)
              </p>
            </div>

            <div className="py-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-1">ទ្រព្យសកម្មសរុបគិតជាដុល្លារ (Unified Net Worth)</span>
              <div className="flex items-baseline gap-2.5">
                <span id="networth-usd-total" className="text-3xl sm:text-4xl font-extrabold text-white font-mono tracking-tight select-all">
                  {getAmountFormatted(totalNetWorthUSD, 'USD')}
                </span>
                <span className="text-xs font-semibold text-slate-400 font-sans">
                  USD
                </span>
              </div>
              <p className="text-xs text-emerald-400 font-mono font-medium mt-1">
                សមមូលជារៀល៖ ≈ {getAmountFormatted(totalNetWorthUSD * exRate, 'KHR')}
              </p>
            </div>

            {/* Symmetrical split of Assets categories */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-800/60 pt-4">
              <div className="space-y-1">
                <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500 block">សាច់ប្រាក់សល់ក្នុងគណនី (Liquid Ledger Cash)</span>
                <span className="text-sm font-bold text-slate-200 font-mono block">
                  {getAmountFormatted(allTimeCashBalanceUSD, 'USD')}
                </span>
                <span className="text-[10px] text-slate-500 font-sans block">
                  ≈ {getAmountFormatted(allTimeCashBalanceUSD * exRate, 'KHR')}
                </span>
              </div>
              <div className="space-y-1 border-l border-slate-800/60 pl-4">
                <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500 block">ផលបត្រវិនិយោគ (Investment Holdings)</span>
                <span className="text-sm font-bold text-slate-200 font-mono block">
                  {getAmountFormatted(totalHoldingsUSD, 'USD')}
                </span>
                <span className="text-[10px] text-slate-500 font-sans block">
                  ≈ {getAmountFormatted(totalHoldingsUSD * exRate, 'KHR')}
                </span>
              </div>
            </div>
          </div>

          {/* Column B: FX Conversion & Control Center */}
          <div className="md:col-span-5 bg-slate-950/40 border border-slate-850 rounded-2xl p-4.5 flex flex-col justify-between space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1.5">
                <Globe className="w-4.5 h-4.5 text-amber-400" />
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wide">អត្រាប្តូររូបិយប័ណ្ណ (FX Exchange Settings)</span>
              </div>
              <span className="text-[9px] font-bold font-mono px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-amber-300">
                USD / KHR
              </span>
            </div>

            <div className="space-y-2 py-1">
              {isEditingRate ? (
                <div className="space-y-2">
                  <label htmlFor="input-manual-exchange-rate" className="text-[10px] font-bold text-slate-400 block">
                    បញ្ចូលអត្រាប្តូរប្រាក់ដោយដៃ (Enter Manual Rate KHR per $1)
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-semibold">៛</span>
                      <input
                        id="input-manual-exchange-rate"
                        type="number"
                        min="100"
                        step="any"
                        value={manualRateVal}
                        onChange={(e) => setManualRateVal(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-amber-400 font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <button
                      id="btn-save-exchange-rate"
                      type="button"
                      onClick={handleSaveManualRate}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 p-2 rounded-xl transition cursor-pointer flex items-center justify-center shrink-0"
                      title="រក្សាទុក (Save)"
                    >
                      <Check className="w-4 h-4 text-slate-950" />
                    </button>
                    <button
                      id="btn-cancel-exchange-rate"
                      type="button"
                      onClick={() => {
                        setIsEditingRate(false);
                        setManualRateVal(exRate.toString());
                      }}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      X
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">អត្រាគណនាក្នុងកម្មវិធី (Active Rate)</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold text-slate-200 font-mono">1$ =</span>
                    <span className="text-2xl font-black text-amber-400 font-mono">
                      {exRate.toLocaleString('km-KH')} ៛
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {!isEditingRate && (
                <div className="flex gap-2">
                  <button
                    id="btn-edit-exchange-rate"
                    type="button"
                    onClick={() => setIsEditingRate(true)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl py-2 px-3 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>កែសម្រួលដោយដៃ (Manual)</span>
                  </button>
                  <button
                    id="btn-fetch-exchange-rate"
                    type="button"
                    onClick={handleFetchLiveRate}
                    disabled={isFetchingRate}
                    className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl py-2 px-3 text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-slate-950 ${isFetchingRate ? 'animate-spin' : ''}`} />
                    <span>ទាញយកទិន្នន័យ (Fetch Live)</span>
                  </button>
                </div>
              )}

              {/* Status information */}
              {fxStatusMsg ? (
                <p className="text-[9px] font-semibold text-amber-300 leading-normal animate-pulse text-center">
                  ✨ {fxStatusMsg}
                </p>
              ) : (
                <p className="text-[9px] text-slate-500 font-light text-center leading-normal">
                  * ទិន្នន័យទាញយកផ្ទាល់តាមអត្រាទីផ្សារលំដាប់អន្តរជាតិ (Rates pulled live from global open exchange feed)
                </p>
              )}
            </div>

          </div>

        </div>
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Income Card */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400 shadow-inner">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">ចំណូលសរុប (Total Income)</p>
            <p className="text-lg font-bold text-emerald-400 tracking-tight mt-1">
              {getAmountFormatted(totalIncome, currencyMode)}
            </p>
            <span className="text-[10px] text-slate-500 font-light block mt-0.5">
              {currencyMode === 'USD' 
                ? `~ ${getAmountFormatted(totalIncome, 'KHR')}` 
                : `~ ${getAmountFormatted(totalIncome, 'USD')}`}
            </span>
          </div>
        </motion.div>

        {/* KPI 2: Expense Card */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden"
        >
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20 text-rose-400 shadow-inner">
            <ArrowDownRight className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">ចំណាយសរុប (Total Spending)</p>
            <p className="text-lg font-bold text-rose-400 tracking-tight mt-1">
              {getAmountFormatted(totalExpense, currencyMode)}
            </p>
            <span className="text-[10px] text-slate-500 font-light block mt-0.5">
              {currencyMode === 'USD' 
                ? `~ ${getAmountFormatted(totalExpense, 'KHR')}` 
                : `~ ${getAmountFormatted(totalExpense, 'USD')}`}
            </span>
          </div>
        </motion.div>

        {/* KPI 3: Dividends Card */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-400 shadow-inner">
            <TrendingUp className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">ភាគលាបសរុប (Total Dividends)</p>
            <p className="text-lg font-bold text-amber-400 tracking-tight mt-1">
              {getAmountFormatted(totalDividendTx, currencyMode)}
            </p>
            <span className="text-[10px] text-slate-500 font-light block mt-0.5">
              {currencyMode === 'USD' 
                ? `~ ${getAmountFormatted(totalDividendTx, 'KHR')}` 
                : `~ ${getAmountFormatted(totalDividendTx, 'USD')}`}
            </span>
          </div>
        </motion.div>

        {/* KPI 4: Net Balance Card */}
        <motion.div 
          whileHover={{ y: -2 }}
          className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden"
        >
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center border shadow-inner ${
            netBalance >= 0 
              ? 'bg-teal-500/10 border-teal-500/20 text-teal-400' 
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}>
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">សមតុល្យសរុប (Net Balance)</p>
            <p className={`text-lg font-bold tracking-tight mt-1 ${netBalance >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
              {getAmountFormatted(netBalance, currencyMode)}
            </p>
            <span className="text-[10px] text-slate-500 font-light block mt-0.5">
              {currencyMode === 'USD' 
                ? `~ ${getAmountFormatted(netBalance, 'KHR')}` 
                : `~ ${getAmountFormatted(netBalance, 'USD')}`}
            </span>
          </div>
        </motion.div>
      </div>

      {/* Visual Analytics Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* SVG Monthly Trends Bar Chart */}
        <div className="lg:col-span-2 bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BarChart4 className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-slate-200">របាយការណ៍ហិរញ្ញវត្ថុប្រចាំខែ (Monthly Ledger Trend)</h3>
            </div>
            <p className="text-xs text-slate-500 font-light mb-6">
              Comparing earned revenues (salary + dividends payouts) against ledger costs
            </p>
          </div>

          {/* Recharts Canvas for Bar Chart */}
          <div className="h-56 w-full pt-4 relative select-none">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis 
                  dataKey="monthName" 
                  stroke="#64748b" 
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  stroke="#64748b" 
                  fontSize={9}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => {
                    if (val === 0) return '0';
                    if (currencyMode === 'USD') return `$${val}`;
                    return val >= 1000000 ? `${(val / 1000000).toFixed(0)}M` : `${val / 1000}k`;
                  }}
                />
                <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(30, 41, 59, 0.4)' }} />
                <Bar dataKey="generalIncome" name="ចំណូលទូទៅ" stackId="income" fill="#10b981" radius={[0, 0, 0, 0]} barSize={12} />
                <Bar dataKey="dividend" name="ចំណែកភាគលាប" stackId="income" fill="#fbbf24" radius={[3, 3, 0, 0]} barSize={12} />
                <Bar dataKey="expense" name="ចំណាយផ្សេងៗ" stackId="expense" fill="#f43f5e" radius={[3, 3, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Color Guides Legend */}
          <div className="flex flex-wrap justify-center gap-4 mt-5 pt-4 border-t border-slate-800/50 text-[10px]">
            <div className="flex items-center gap-1.5 text-slate-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-t from-emerald-600 to-emerald-400"></span>
              <span>ចំណូល (General Income)</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
              <span>ចំណែកភាគលាប (Dividend Earned)</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-t from-rose-600 to-rose-400"></span>
              <span>ចំណាយ (Ledger Spent)</span>
            </div>
          </div>
        </div>

        {/* Expense Category Distribution Doughnut SVG or List */}
        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-5 flex flex-col">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <PieIcon className="w-4 h-4 text-rose-400" />
              <h3 className="text-sm font-semibold text-slate-200">ចំណាយតាមផ្នែក (Spent Breakdown)</h3>
            </div>
            <p className="text-xs text-slate-500 font-light mb-5">
              Category allocation for chosen filters
            </p>
          </div>

          {totalExpense === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-950/20 border border-dashed border-slate-800 rounded-xl">
              <PieIcon className="w-8 h-8 text-slate-700 mb-2 stroke-[1.5]" />
              <p className="text-xs text-slate-500">គ្មានទិន្នន័យចំណាយសម្រាប់ខែនេះឡើយ</p>
              <p className="text-[10px] text-slate-600 mt-1">No expenses recorded for filters</p>
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {/* Pie segments visualization (Simple SVG Circle) */}
              <div className="flex justify-center py-2 h-24 relative items-center">
                <svg className="w-20 h-20 transform -rotate-90">
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="transparent"
                    stroke="#1e293b"
                    strokeWidth="8"
                  />
                  {/* Dynamic offset segments */}
                  {(() => {
                    let cumulativePercentage = 0;
                    const colors = [
                      '#f43f5e', // rose-500
                      '#fb923c', // orange-400
                      '#fbbf24', // amber-400
                      '#10b981', // emerald-500
                      '#3b82f6', // blue-500
                      '#a855f7', // purple-500
                      '#ec4899', // pink-500
                      '#64748b'  // slate-500
                    ];
                    
                    return expenseCategories.slice(0, 5).map((cat, idx) => {
                      const color = colors[idx % colors.length];
                      const strokeDash = 2 * Math.PI * 32; // Circumference
                      const strokeOffset = strokeDash - (strokeDash * cat.percentage) / 100;
                      const rotateOffset = (cumulativePercentage / 100) * 360;
                      cumulativePercentage += cat.percentage;
                      
                      return (
                        <circle
                          key={idx}
                          cx="40"
                          cy="40"
                          r="32"
                          fill="transparent"
                          stroke={color}
                          strokeWidth="8"
                          strokeDasharray={strokeDash}
                          strokeDashoffset={strokeOffset}
                          transform={`rotate(${rotateOffset} 40 40)`}
                          strokeLinecap="round"
                          className="transition-all duration-500"
                        />
                      );
                    });
                  })()}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xs text-rose-400 font-bold">100%</span>
                  <span className="text-[8px] text-slate-500 uppercase font-bold tracking-tight">Spent</span>
                </div>
              </div>

              {/* Legendary category listings */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {expenseCategories.slice(0, 5).map((cat, idx) => {
                  const colors = ['bg-rose-500', 'bg-orange-400', 'bg-amber-400', 'bg-emerald-500', 'bg-blue-500', 'bg-purple-500'];
                  const colorClass = colors[idx % colors.length];
                  return (
                    <div key={idx} className="flex justify-between items-center text-xs p-1.5 bg-slate-950/25 border border-slate-800/40 rounded-xl hover:bg-slate-950/40 transition">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${colorClass} flex-shrink-0 animate-pulse`}></span>
                        <div className="leading-none">
                          <span className="font-semibold text-slate-200">{cat.label}</span>
                          <span className="text-[9px] text-slate-500 ml-1 font-light block sm:inline">{cat.englishLabel}</span>
                        </div>
                      </div>
                      <div className="text-right leading-none">
                        <span className="font-bold text-slate-300 block">{getAmountFormatted(cat.total, currencyMode)}</span>
                        <span className="text-[9px] text-rose-400 font-semibold">{cat.percentage.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
                {expenseCategories.length > 5 && (
                  <p className="text-[10px] text-slate-500 text-center font-medium pt-1">
                    + {expenseCategories.length - 5} មុខផ្សេងទៀត (+ {expenseCategories.length - 5} details)
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dividend Yield Analytics Summary Card */}
      <div className="bg-gradient-to-r from-amber-950/20 via-slate-900/60 to-teal-900/10 border border-slate-800/80 rounded-2xl p-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Award className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-semibold text-slate-200">ស្ថិតិវិភាគចំណូលភាគលាប (Dividend Yield Dashboard)</h3>
            </div>
            <p className="text-xs text-slate-400 font-light">
              Projections for the corporate portfolio and dividend yielding assets
            </p>
          </div>

          {/* Core high level Dividend portfolio values */}
          <div className="flex flex-wrap gap-4 text-xs">
            <div className="px-3.5 py-2 bg-slate-950/40 rounded-xl border border-slate-800/80">
              <span className="text-slate-500 text-[9px] block font-semibold mb-0.5">តម្លៃដើមទុនរួម (Capital Basis)</span>
              <span className="text-slate-200 font-bold">{getAmountFormatted(totalDividendPortfolioValue, currencyMode)}</span>
            </div>
            <div className="px-3.5 py-2 bg-slate-950/40 rounded-xl border border-slate-800/80">
              <span className="text-amber-500/80 text-[9px] block font-semibold mb-0.5">ភាគលាបប្រចាំឆ្នាំគគ្រោង (Est. Annual Dividends)</span>
              <span className="text-amber-400 font-bold">{getAmountFormatted(estimatedAnnualDividends, currencyMode)}</span>
            </div>
            <div className="px-3.5 py-2 bg-slate-950/40 rounded-xl border border-slate-800/80 flex items-center gap-2">
              <div>
                <span className="text-teal-400 text-[9px] block font-semibold mb-0.5">អត្រាកំណើនជាមធ្យម (Average yield)</span>
                <span className="text-teal-300 font-bold">{averageYieldPercent.toFixed(2)} %</span>
              </div>
              <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center border border-teal-500/20">
                <Percent className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {dividendAssets.length === 0 ? (
          <div className="mt-5 p-4 bg-slate-950/30 border border-dashed border-slate-800/80 rounded-xl text-center">
            <p className="text-xs text-slate-500">លោកអ្នកមិនទាន់មានទ្រព្យសកម្មរកភាគលាបនៅឡើយទេ (No yield assets configured yet).</p>
            <p className="text-[10px] text-slate-600 mt-0.5">សូមបន្ថែមភាគហ៊ុន ឬអាជីវកម្មរបស់អ្នកក្នុងផ្ទាំង «ភាគលាប» ដើម្បីវិភាគចំណូលអនាគត</p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {dividendAssets.map((asset, idx) => {
              const annualAssetPayout = asset.sharesCount * (asset.estimatedAnnualPayoutPerShare || 0);
              const assetCost = asset.sharesCount * asset.purchasePricePerShare;
              const individualYield = assetCost > 0 ? (annualAssetPayout / assetCost) * 100 : 0;
              
              return (
                <div key={idx} className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 flex flex-col justify-between">
                  <div className="leading-none mb-1">
                    <span className="text-xs font-semibold text-slate-200 block truncate">{asset.name}</span>
                    {asset.ticker && <span className="text-[9px] text-slate-500 font-mono italic">{asset.ticker}</span>}
                  </div>
                  <div className="space-y-1 mt-2.5">
                    <div className="flex justify-between text-[10px] text-slate-500 border-t border-slate-800/40 pt-1.5">
                      <span>Shares:</span>
                      <span className="font-semibold text-slate-300">{asset.sharesCount}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Yield:</span>
                      <span className="font-bold text-emerald-400">{individualYield.toFixed(2)}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
