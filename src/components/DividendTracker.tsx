/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, 
  Coins, 
  Plus, 
  TrendingUp, 
  Trash2, 
  Edit3, 
  Award, 
  Briefcase, 
  ArrowUpRight, 
  Percent, 
  X, 
  HelpCircle,
  FolderLock
} from 'lucide-react';
import { DividendAsset, CurrencyType, KHR_USD_EXCHANGE_RATE, StockConfig } from '../types';

interface DividendTrackerProps {
  assets: DividendAsset[];
  onAddAsset: (asset: Omit<DividendAsset, 'id'>) => void;
  onEditAsset: (id: string, asset: Omit<DividendAsset, 'id'>) => void;
  onDeleteAsset: (id: string) => void;
  stockConfig: StockConfig;
}

const ASSET_CATEGORIES = [
  { label: 'ភាគហ៊ុនបោះផ្សាយជាសាធារណៈ (CSX Stock)', value: 'Stock' },
  { label: 'ភាគលាបអាជីវកម្មរួមគ្នា (Business Joint Venture)', value: 'Business' },
  { label: 'សញ្ញាប័ណ្ណរដ្ឋ ឬឯកជន (Corporate Bond)', value: 'Bond' },
  { label: 'គណនីបញ្ញើមានកាលកំណត់ (Fixed Deposit)', value: 'Deposit' },
  { label: 'អចលនទ្រព្យជួលរកចំណូល (Real Estate Yield)', value: 'RealEstate' },
  { label: 'ផ្សេងៗ (Other Holdings)', value: 'Other' },
];

export default function DividendTracker({ assets, onAddAsset, onEditAsset, onDeleteAsset, stockConfig }: DividendTrackerProps) {
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [editingAsset, setEditingAsset] = useState<DividendAsset | null>(null);

  // Local config helpers
  const exRate = stockConfig?.exchangeRateKhrUsd || KHR_USD_EXCHANGE_RATE;
  const withholdingTax = stockConfig?.withholdingTaxRate ?? 10;
  const showNet = stockConfig?.showNetYield ?? true;
  const interval = stockConfig?.dividendFrequency ?? 'annual';

  // Form states
  const [name, setName] = useState<string>('');
  const [ticker, setTicker] = useState<string>('');
  const [sharesCount, setSharesCount] = useState<string>('');
  const [purchasePrice, setPurchasePrice] = useState<string>('');
  const [currentPrice, setCurrentPrice] = useState<string>('');
  const [currency, setCurrency] = useState<CurrencyType>('USD');
  const [estimatedPayout, setEstimatedPayout] = useState<string>('');
  const [category, setCategory] = useState<string>(ASSET_CATEGORIES[0].value);
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleOpenAdd = () => {
    setEditingAsset(null);
    setName('');
    setTicker('');
    setSharesCount('');
    setPurchasePrice('');
    setCurrentPrice('');
    setCurrency('USD');
    setEstimatedPayout('');
    setCategory(ASSET_CATEGORIES[0].value);
    setNotes('');
    setErrorMsg('');
    setShowAddForm(true);
  };

  const handleOpenEdit = (asset: DividendAsset) => {
    setEditingAsset(asset);
    setName(asset.name);
    setTicker(asset.ticker || '');
    setSharesCount(asset.sharesCount.toString());
    setPurchasePrice(asset.purchasePricePerShare.toString());
    setCurrentPrice(asset.currentPricePerShare.toString());
    setCurrency(asset.currency);
    setEstimatedPayout((asset.estimatedAnnualPayoutPerShare || 0).toString());
    setCategory(asset.category);
    setNotes(asset.notes || '');
    setErrorMsg('');
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('សូមបញ្ចូលឈ្មោះទ្រព្យសកម្ម ឬក្រុមហ៊ុន (Please enter asset name)');
      return;
    }
    
    const count = parseFloat(sharesCount);
    const buyPrice = parseFloat(purchasePrice);
    const currPrice = parseFloat(currentPrice);
    const payout = parseFloat(estimatedPayout);

    if (isNaN(count) || count <= 0) {
      setErrorMsg('សូមបញ្ចូលចំនួនចំណែក ឬភាគហ៊ុនឲ្យបានត្រឹមត្រូវ');
      return;
    }
    if (isNaN(buyPrice) || buyPrice < 0) {
      setErrorMsg('សូមបញ្ចូលតម្លៃទិញដំបូងឲ្យបានត្រឹមត្រូវ');
      return;
    }
    if (isNaN(currPrice) || currPrice < 0) {
      setErrorMsg('សូមបញ្ចូលតម្លៃបច្ចុប្បន្នឲ្យបានត្រឹមត្រូវ');
      return;
    }

    const payload: Omit<DividendAsset, 'id'> = {
      name: name.trim(),
      ticker: ticker.trim() ? ticker.trim().toUpperCase() : undefined,
      sharesCount: count,
      purchasePricePerShare: buyPrice,
      currentPricePerShare: currPrice,
      currency,
      estimatedAnnualPayoutPerShare: isNaN(payout) ? 0 : payout,
      category,
      notes: notes.trim() || undefined,
    };

    if (editingAsset) {
      onEditAsset(editingAsset.id, payload);
    } else {
      onAddAsset(payload);
    }
    setShowAddForm(false);
  };

  const getAmountFormatted = (amount: number, type: CurrencyType) => {
    if (type === 'USD') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    } else {
      return new Intl.NumberFormat('km-KH', { style: 'currency', currency: 'KHR', maximumFractionDigits: 0 }).format(amount) + ' ៛';
    }
  };

  // Portfolio Stats Calculations based on custom exchange rates and stock withholding settings
  const totalCostBasisUSD = assets.reduce((sum, asset) => {
    const amt = asset.sharesCount * asset.purchasePricePerShare;
    return sum + (asset.currency === 'USD' ? amt : amt / exRate);
  }, 0);

  const totalMarketValueUSD = assets.reduce((sum, asset) => {
    const amt = asset.sharesCount * asset.currentPricePerShare;
    return sum + (asset.currency === 'USD' ? amt : amt / exRate);
  }, 0);

  const totalYieldAmountUSD = assets.reduce((sum, asset) => {
    const amt = asset.sharesCount * (asset.estimatedAnnualPayoutPerShare || 0);
    // Apply withholding tax if enabled
    const payout = showNet ? amt * (1 - withholdingTax / 100) : amt;
    // Apply interval frequency adjustment
    let intervalAdjusted = payout;
    if (interval === 'monthly') {
      intervalAdjusted = payout / 12;
    } else if (interval === 'quarterly') {
      intervalAdjusted = payout / 4;
    }
    return sum + (asset.currency === 'USD' ? intervalAdjusted : intervalAdjusted / exRate);
  }, 0);

  const totalCapitalGainUSD = totalMarketValueUSD - totalCostBasisUSD;
  const totalGainPercent = totalCostBasisUSD > 0 ? (totalCapitalGainUSD / totalCostBasisUSD) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Upper info tab */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-5 bg-slate-900/60 border border-slate-800 rounded-2xl gap-4">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-200 flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            គ្រប់គ្រងភាគហ៊ុន & ទ្រព្យលាប (Dividend Portfolio Manager)
          </h2>
          <p className="text-xs text-slate-500 font-light mt-1">
            សៀវភៅតាមដានភាគលាប ឬទ្រព្យសកម្មវិនិយោគដែលបង្កើតចំណូលអកម្មប្រចាំឆ្នាំ
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-bold rounded-xl transition shadow-md shadow-emerald-950/20 cursor-pointer flex items-center gap-1.5 self-stretch sm:self-auto justify-center"
        >
          <Plus className="w-4 h-4 text-slate-950" />
          បន្ថែមទ្រព្យសកម្ម (Add Asset)
        </button>
      </div>

      {assets.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Total cost basis */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">ដើមទុនវិនិយោគសរុប (Total Cost)</span>
              <span className="text-base sm:text-lg font-bold font-mono text-slate-200 block mt-2">
                {getAmountFormatted(totalCostBasisUSD, 'USD')}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-light mt-1 truncate">
              សមមូលជារៀល៖ {(totalCostBasisUSD * exRate).toLocaleString('km-KH', { maximumFractionDigits: 0 })} ៛
            </p>
          </div>

          {/* Card 2: Market value */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">តម្លៃទីផ្សារសរុប (Market Value)</span>
              <span className="text-base sm:text-lg font-bold font-mono text-slate-100 block mt-2">
                {getAmountFormatted(totalMarketValueUSD, 'USD')}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 truncate">
              <span className={`text-[10px] font-mono font-bold flex items-center gap-0.5 ${totalCapitalGainUSD >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
                <ArrowUpRight className={`w-3 h-3 ${totalCapitalGainUSD >= 0 ? '' : 'rotate-90'}`} />
                {totalCapitalGainUSD >= 0 ? '+' : ''}
                {totalGainPercent.toFixed(1)}%
              </span>
              <span className="text-[10px] text-slate-600 font-light">ROI</span>
            </div>
          </div>

          {/* Card 3: Projected Yield */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block truncate">
                ចំណូលភាគលាបប៉ាន់ស្មាន ({interval === 'annual' ? 'ប្រចាំឆ្នាំ' : interval === 'quarterly' ? 'ប្រចាំត្រីមាស' : 'ប្រចាំខែ'})
              </span>
              <span className="text-base sm:text-lg font-bold font-mono text-amber-400 block mt-2">
                {getAmountFormatted(totalYieldAmountUSD, 'USD')}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-light mt-1 truncate flex items-center gap-1">
              <span>{showNet ? `ដកពន្ធ ${withholdingTax}% រួចរាល់` : 'គិតមុនកាត់ពន្ធភព'}</span>
            </p>
          </div>

          {/* Card 4: Dividend Yield Average Percentage */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block truncate">អត្រាចំណូលធៀបថ្លៃដើម (Weighted ROI)</span>
              <span className="text-base sm:text-lg font-bold font-mono text-emerald-400 block mt-2">
                {totalCostBasisUSD > 0 ? ((totalYieldAmountUSD * (interval === 'monthly' ? 12 : interval === 'quarterly' ? 4 : 1) / totalCostBasisUSD) * 100).toFixed(2) : '0.00'} %
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-light mt-1 truncate">
              ផលធៀបវិនិយោករួម (Yield on cost)
            </p>
          </div>

        </div>
      )}

      {assets.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/20 border border-dashed border-slate-800/80 rounded-3xl p-6">
          <FolderLock className="w-12 h-12 text-slate-700 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-400">មិនទាន់មានទ្រព្យសម្បត្តិភាគលាបភាគហ៊ុនឡើយ</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            សូមចុចប៊ូតុងខាងលើ ដើម្បីបន្ថែម ភាគហ៊ុន (Stocks) គណនីបញ្ញើ (Fixed deposit) ឬការបោះទុនអាជីវកម្មសហការដើម្បីតាមដានចំណូលភាគលាប។
          </p>
        </div>
      ) : (
        /* Asset Grid card views */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fadeIn">
          {assets.map((asset) => {
            const costBasis = asset.sharesCount * asset.purchasePricePerShare;
            const marketValue = asset.sharesCount * asset.currentPricePerShare;
            const netProfit = marketValue - costBasis;
            const profitPercent = costBasis > 0 ? (netProfit / costBasis) * 100 : 0;
            
            // Calculate settings-tuned dividend projection amounts
            const rawPayoutPerShare = asset.estimatedAnnualPayoutPerShare || 0;
            let finalPayoutPerShare = rawPayoutPerShare;
            if (showNet) {
              finalPayoutPerShare = rawPayoutPerShare * (1 - withholdingTax / 100);
            }
            
            let payoutIntervalLabel = 'ប្រចាំឆ្នាំ';
            let finalPayoutAmount = asset.sharesCount * finalPayoutPerShare;
            if (interval === 'monthly') {
              payoutIntervalLabel = 'ប្រចាំខែ';
              finalPayoutAmount = (asset.sharesCount * finalPayoutPerShare) / 12;
            } else if (interval === 'quarterly') {
              payoutIntervalLabel = 'ប្រចាំត្រីមាស';
              finalPayoutAmount = (asset.sharesCount * finalPayoutPerShare) / 4;
            }

            const yieldOnCostPercent = costBasis > 0 ? ((asset.sharesCount * finalPayoutPerShare) / costBasis) * 100 : 0;

            const categoryLabel = ASSET_CATEGORIES.find(c => c.value === asset.category)?.label.split(' ')[0] || asset.category;

            return (
              <motion.div
                key={asset.id}
                whileHover={{ y: -3 }}
                className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-5 flex flex-col justify-between space-y-4 relative overflow-hidden group"
              >
                {/* Decorative glowing gradient ring */}
                <div className="absolute right-0 top-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition pointer-events-none" />

                {/* Header info */}
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] bg-slate-800 text-slate-400 border border-slate-700/80 px-2 py-0.5 rounded-md font-semibold tracking-wide">
                      {categoryLabel}
                    </span>
                    <h3 className="text-sm font-bold text-slate-200 mt-2 flex items-center gap-1 truncate max-w-[180px]">
                      {asset.name}
                    </h3>
                    {asset.ticker && (
                      <span className="text-[10px] text-amber-400/80 font-mono tracking-wider italic block mt-0.5">
                        Ticker: {asset.ticker}
                      </span>
                    )}
                  </div>

                  {/* Actions lock */}
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleOpenEdit(asset)}
                      className="w-7 h-7 rounded-lg border border-slate-800 hover:border-slate-700 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`តើអ្នកចង់លុបចោលទ្រព្យសកម្ម ${asset.name} នេះមែនទេ?`)) {
                          onDeleteAsset(asset.id);
                        }
                      }}
                      className="w-7 h-7 rounded-lg border border-slate-800 hover:border-rose-900 hover:bg-rose-950/20 text-slate-500 hover:text-rose-400 flex items-center justify-center transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Cost stats */}
                <div className="grid grid-cols-2 gap-4 bg-slate-950/25 p-3.5 border border-slate-800/50 rounded-xl">
                  <div>
                    <span className="text-[10px] text-slate-500 block">ដើមទុនទិញ (Cost Basis)</span>
                    <span className="text-xs text-slate-300 font-mono font-bold">
                      {getAmountFormatted(costBasis, asset.currency)}
                    </span>
                    <span className="text-[9px] text-slate-600 block mt-0.5 font-mono">
                      {asset.sharesCount} x {getAmountFormatted(asset.purchasePricePerShare, asset.currency)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-500 block">តម្លៃទីផ្សារ (Market Value)</span>
                    <span className="text-xs text-slate-200 font-mono font-bold">
                      {getAmountFormatted(marketValue, asset.currency)}
                    </span>
                    <span className="text-[9px] text-slate-600 block mt-0.5 font-mono">
                      Last: {getAmountFormatted(asset.currentPricePerShare, asset.currency)}
                    </span>
                  </div>
                </div>

                {/* Visual yield indicators */}
                <div className="flex justify-between items-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-0.5">
                      ភាគលាបប៉ាន់ស្មាន ({payoutIntervalLabel})
                      {showNet && withholdingTax > 0 && (
                        <span className="text-[9px] text-rose-400 ml-1 font-semibold">(-{withholdingTax}%)</span>
                      )}
                    </span>
                    <span className="font-bold text-amber-400 flex items-center gap-0.5">
                      <Award className="w-4 h-4" />
                      {getAmountFormatted(finalPayoutAmount, asset.currency)}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block mb-0.5">អត្រាចំណូល (ROI yield)</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/2 transition text-emerald-400 font-bold rounded-lg text-[10px]">
                      <Percent className="w-3 h-3" />
                      {yieldOnCostPercent.toFixed(2)} %
                    </span>
                  </div>
                </div>

                {/* Sub profit block */}
                <div className="flex justify-between items-center text-[10px] pt-2 border-t border-slate-800">
                  <span className="text-slate-500">ចំណេញ/ខាតដើមទុន (Capital Gain)៖</span>
                  <span className={`font-mono font-bold flex items-center gap-0.5 ${netProfit >= 0 ? 'text-teal-400' : 'text-rose-400'}`}>
                    <ArrowUpRight className={`w-3 h-3 ${netProfit >= 0 ? '' : 'rotate-90'}`} />
                    {netProfit >= 0 ? '+' : ''}
                    {getAmountFormatted(netProfit, asset.currency)} ({netProfit >= 0 ? '+' : ''}{profitPercent.toFixed(1)}%)
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pop-up dialog to Add / Edit Assets */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-50 overflow-y-auto max-h-[90vh]"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 border border-amber-500/20">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-200">
                      {editingAsset ? 'កែសម្រួលទ្រព្យភាគលាប (Edit Asset)' : 'បន្ថែមទ្រព្យវិនិយោគ (Add Asset)'}
                    </h2>
                    <p className="text-[10px] text-slate-500">Configure passive payout securities</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="w-8 h-8 rounded-full bg-slate-800/40 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Asset Form content */}
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Name & Ticker */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      ឈ្មោះទ្រព្យសកម្ម (Asset/Company Name) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="ឧ. ក្រុមហ៊ុន កំពង់ផែក្រុងព្រះសីហនុ"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      អក្សរកាត់ (Ticker Code)
                    </label>
                    <input
                      type="text"
                      placeholder="ឧ. PAS"
                      value={ticker}
                      onChange={(e) => setTicker(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>

                {/* Shares Count & Currency */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      ចំនួនចំណែក/ភាគហ៊ុន (Total Shares / Quantity)
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={sharesCount}
                      onChange={(e) => setSharesCount(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      រូបីយវត្ថុ (Unit)
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as CurrencyType)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-amber-500 font-bold"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="KHR">KHR (៛)</option>
                    </select>
                  </div>
                </div>

                {/* Purchase Cost Per Share & Current market price per share */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      តម្លៃទិញដំបូង / ភាគហ៊ុន (Buy Price / Share)
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      តម្លៃបច្ចុប្បន្នលើទីផ្សារ (Current Price / Share)
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      placeholder="0.00"
                      value={currentPrice}
                      onChange={(e) => setCurrentPrice(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>

                {/* Annual Dividend per share estimate */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2">
                    ភាគលាបប៉ាន់ស្មានប្រចាំឆ្នាំគម្រោង / ភាគហ៊ុន (Est. Annual Dividend / Share)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={estimatedPayout}
                    onChange={(e) => setEstimatedPayout(e.target.value)}
                    className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    *ជាអត្រាទឹកប្រាក់ដែលទទួលបានប្រចាំឆ្នាំ សម្រាប់មួយភាគហ៊ុន ដើម្បីចងក្រងរបាយការណ៍ផលចំណេញអនាគត។
                  </p>
                </div>

                {/* Category & notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-2">
                      ប្រភេទទ្រព្យសកម្ម (Investment Type)
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-3 py-3 text-xs focus:outline-none focus:border-amber-500"
                    >
                      {ASSET_CATEGORIES.map(cat => (
                        <option key={cat.value} value={cat.value}>{cat.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                      កំណត់ចំណាំខ្លីៗ (Short Notes)
                    </label>
                    <input
                      type="text"
                      placeholder="ព័ត៌មានបន្ថែម..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full bg-slate-950/50 text-slate-200 border border-slate-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-400 bg-rose-500/5 p-2 rounded-xl border border-rose-500/20 text-center">
                    {errorMsg}
                  </p>
                )}

                {/* Submissions buttons */}
                <div className="flex gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="flex-1 py-3 border border-slate-800 hover:bg-slate-800/80 text-slate-400 hover:text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    បោះបង់ (Cancel)
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-extrabold rounded-xl transition shadow-lg shadow-amber-500/5 cursor-pointer"
                  >
                    {editingAsset ? 'រក្សាទុក (Save Asset)' : 'រក្សាទុក (Add Asset)'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
