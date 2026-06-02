/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  Settings, 
  Download, 
  Upload, 
  Trash2, 
  Clock, 
  LockOpen, 
  AlertOctagon, 
  RefreshCw, 
  CheckCircle, 
  HelpCircle,
  Copy,
  FolderSync,
  Coins,
  Percent
} from 'lucide-react';
import { SecurityConfig, SecurityLog, Transaction, DividendAsset, StockConfig } from '../types';
import GoogleSheetsSync from './GoogleSheetsSync';

interface BackupSecurityProps {
  config: SecurityConfig;
  logs: SecurityLog[];
  transactions: Transaction[];
  dividendAssets: DividendAsset[];
  onUpdateConfig: (newConfig: SecurityConfig) => void;
  onRestoreData: (restoredTransactions: Transaction[], restoredAssets: DividendAsset[]) => void;
  onClearAllData: () => void;
  onAddLog: (event: string, status: 'info' | 'warning' | 'critical') => void;
  stockConfig: StockConfig;
  onUpdateStockConfig: (newConfig: StockConfig) => void;
}

export default function BackupSecurity({
  config,
  logs,
  transactions,
  dividendAssets,
  onUpdateConfig,
  onRestoreData,
  onClearAllData,
  onAddLog,
  stockConfig,
  onUpdateStockConfig
}: BackupSecurityProps) {
  const [inactivityVal, setInactivityVal] = useState<number>(config.inactivityTimeout);
  
  // Stock Settings states
  const [taxRateVal, setTaxRateVal] = useState<string>(stockConfig ? stockConfig.withholdingTaxRate.toString() : '10');
  const [exchangeRateVal, setExchangeRateVal] = useState<string>(stockConfig ? stockConfig.exchangeRateKhrUsd.toString() : '4000');
  const [showNetVal, setShowNetVal] = useState<boolean>(stockConfig ? stockConfig.showNetYield : true);
  const [freqVal, setFreqVal] = useState<'annual' | 'quarterly' | 'monthly'>(stockConfig ? stockConfig.dividendFrequency : 'annual');

  const [backupString, setBackupString] = useState<string>('');
  const [importString, setImportString] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [importSuccess, setImportSuccess] = useState<string>('');
  const [importError, setImportError] = useState<string>('');

  const handleSaveTimeout = () => {
    onUpdateConfig({
      ...config,
      inactivityTimeout: inactivityVal
    });
    onAddLog(`បានកែប្រែពេលបិទសោស្វ័យប្រវត្តទៅ ${inactivityVal} នាទី (Inactivity timeout changed to ${inactivityVal}m)`, 'info');
    alert('រក្សាទុកកំណត់ពេលចាក់សោស្វ័យប្រវត្តជោគជ័យ! (Timeout Saved!)');
  };

  const handleSaveStockConfig = () => {
    const tax = parseFloat(taxRateVal);
    const exRate = parseFloat(exchangeRateVal);
    
    if (isNaN(tax) || tax < 0 || tax > 100) {
      alert('សូមបញ្ចូលអត្រាពន្ធកាត់ទុកវិនិយោគភាគលាបឲ្យបានត្រឹមត្រូវ (ចន្លោះពី ០ ទៅ ១០០)។');
      return;
    }
    
    if (isNaN(exRate) || exRate <= 0) {
      alert('សូមបញ្ចូលអត្រាប្តូរប្រាក់ឲ្យបានត្រឹមត្រូវ និងធំជាងសូន្យ។');
      return;
    }
    
    onUpdateStockConfig({
      withholdingTaxRate: tax,
      exchangeRateKhrUsd: exRate,
      showNetYield: showNetVal,
      dividendFrequency: freqVal
    });
    
    onAddLog(`បានកែប្រែកំណត់រចនាសម្ព័ន្ធភាគហ៊ុន៖ ពន្ធ ${tax}%, អត្រាប្តូរប្រាក់ ${exRate} ៛ (Stock settings saved: Tax ${tax}%, Rate ${exRate})`, 'info');
    alert('រក្សាទុកការកំណត់ភាគហ៊ុនជោគជ័យ! (Stock settings saved successfully!)');
  };

  // Generate backup bundle string
  const handleGenerateBackup = () => {
    try {
      const payload = {
        app: 'FinanceSecureTrackerKhmer',
        version: '1.0.0',
        generatedAt: new Date().toISOString(),
        transactions,
        dividendAssets,
        securityConfig: {
          securityQuestion: config.securityQuestion,
          securityAnswerHash: config.securityAnswerHash,
          passcodeHash: config.passcodeHash
        }
      };
      // Convert to Base64 to secure from eyes and format representation nicely
      const jsonStr = JSON.stringify(payload);
      const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
      setBackupString(b64);
      onAddLog('បានបង្កើតកញ្ចប់ទិន្នន័យបម្រុងទុក (Generated data backup package)', 'info');
    } catch (e) {
      alert('មានស្រ្គីបកូដខុសឆ្គងក្នុងការចងក្រងទិន្នន័យ (Failed compiling backup file)');
    }
  };

  const handleCopyBackup = () => {
    navigator.clipboard.writeText(backupString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Import backup bundle string
  const handleImportBackup = (e: React.FormEvent) => {
    e.preventDefault();
    setImportSuccess('');
    setImportError('');

    if (!importString.trim()) {
      setImportError('សូមបញ្ចូលកូដទិន្នន័យបម្រុងទុក (Empty backup package)');
      return;
    }

    try {
      const decodedStr = decodeURIComponent(escape(atob(importString.trim())));
      const parsed = JSON.parse(decodedStr);

      if (parsed.app !== 'FinanceSecureTrackerKhmer' || !Array.isArray(parsed.transactions)) {
        setImportError('កូដទិន្នន័យបម្រុងមិនត្រឹមត្រូវ ឬខូចខាតហើយ (Invalid or corrupted backup string)');
        return;
      }

      onRestoreData(parsed.transactions, parsed.dividendAssets || []);
      
      // Update security hashes if they come with file
      if (parsed.securityConfig?.passcodeHash) {
        onUpdateConfig({
          ...config,
          passcodeHash: parsed.securityConfig.passcodeHash,
          securityQuestion: parsed.securityConfig.securityQuestion || config.securityQuestion,
          securityAnswerHash: parsed.securityConfig.securityAnswerHash || config.securityAnswerHash
        });
      }

      setImportSuccess(`ជោគជ័យ! បានបញ្ចូលសាឡើងវិញនូវ ${parsed.transactions.length} ប្រតិបត្តិការ និង ${parsed.dividendAssets?.length || 0} ទ្រព្យសកម្ម។`);
      onAddLog('បានតំឡើងទិន្នន័យចូលពីកញ្ចប់បម្រុងទុក (Restored full database from backup file)', 'info');
      setImportString('');
    } catch (err) {
      setImportError('មិនអាចបកស្រាយកូដដើម្បីបញ្ចូលទិន្នន័យឡើយ (Failed importing. Make sure string matches exactly.)');
    }
  };

  const handleTriggerWipe = () => {
    const confirmation = prompt('សូមវាយពាក្យ "WIPE" ដើម្បីបញ្ជាក់ការលុបទិន្នន័យទាំងអស់៖ (Type WIPE to confirm database destruction)');
    if (confirmation === 'WIPE') {
      onClearAllData();
    } else if (confirmation !== null) {
      alert('ការបញ្ជាក់មិនត្រឹមត្រូវទេ! (Confirmation code mismatched!)');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Settings Panel column */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Anti-Inactivity Locker Panel */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-200">ប្រព័ន្ធចាក់សោស្វ័យប្រវត្ត (Auto-Lock Settings)</h3>
          </div>
          <p className="text-xs text-slate-500 font-light">
            កំណត់រយៈពេលដើម្បីបង្ខំការចាក់សោរស្វ័យប្រវត្ត (Auto-lock vault screen) ពេលលោកអ្នកទុកឧបករណ៍ចោលដោយមិនធ្វើចលនា។
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
            <select
              value={inactivityVal}
              onChange={(e) => setInactivityVal(Number(e.target.value))}
              className="flex-1 bg-slate-950/40 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
            >
              <option value={1}>១ នាទី (Lock after 1 minute of inactivity)</option>
              <option value={2}>២ នាទី (Lock after 2 minutes of inactivity)</option>
              <option value={3}>៣ នាទី (Lock after 3 minutes of inactivity)</option>
              <option value={5}>៥ នាទី (Lock after 5 minutes of inactivity)</option>
              <option value={10}>១០ នាទី (Lock after 10 minutes of inactivity)</option>
              <option value={0}>មិនបិទសោស្វ័យប្រវត្តទេ (Never Lock - Unsafe)</option>
            </select>

            <button
              onClick={handleSaveTimeout}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold px-5 py-2.5 rounded-xl transition cursor-pointer"
            >
              រក្សាទុកការកែប្រែ
            </button>
          </div>
        </div>

        {/* Stock Settings Panel */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-200">មុខងារកំណត់ភាគហ៊ុន (Stock & Yield Settings)</h3>
          </div>
          <p className="text-xs text-slate-500 font-light">
            ការកំណត់សម្រាប់គណនាភាគលាបសរុប អត្រាប្តូររូបិយវត្ថុ និងរបៀបបង្ហាញពន្ធកាត់ទុកវិនិយោគរបស់អ្នក។
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            
            {/* Withholding Tax Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Percent className="w-3.5 h-3.5 text-rose-400" />
                <span>អត្រាពន្ធកាត់ទុកលើភាគលាប (Withholding Tax %)</span>
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                placeholder="ឧ. 10"
                value={taxRateVal}
                onChange={(e) => setTaxRateVal(e.target.value)}
                className="w-full bg-slate-950/40 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-amber-500 font-mono"
              />
              <p className="text-[10px] text-slate-500">គិតជាភាគរយដើម្បីស្វែងរកប្រាក់ចំណូលសុទ្ធក្រោយកាត់ពន្ធ</p>
            </div>

            {/* Exchange Rate Input */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <span className="text-emerald-400 font-bold">$</span>
                <span>អត្រាប្តូរប្រាក់ 1$ ទៅ រៀល (KHR Exchange Rate)</span>
              </label>
              <input
                type="number"
                min="100"
                step="any"
                placeholder="ឧ. 4000"
                value={exchangeRateVal}
                onChange={(e) => setExchangeRateVal(e.target.value)}
                className="w-full bg-slate-950/40 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-amber-500 font-mono"
              />
              <p className="text-[10px] text-slate-500">អត្រាប្តូរប្រាក់ដែលប្រើសម្រាប់បំប្លែងរវាង USD/KHR</p>
            </div>

            {/* Projected Dividend Yield Projection Interval */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <span>ប្រេកង់ទូទាត់ភាគលាប (Yield Projection Interval)</span>
              </label>
              <select
                value={freqVal}
                onChange={(e) => setFreqVal(e.target.value as any)}
                className="w-full bg-slate-950/40 border border-slate-850 rounded-xl px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-white cursor-pointer"
              >
                <option value="annual">គិតជាប្រចាំឆ្នាំ (Annualized Yield Projection)</option>
                <option value="quarterly">គិតជាមធ្យមប្រចាំត្រីមាស (Quarterly Projection)</option>
                <option value="monthly">គិតជាមធ្យមប្រចាំខែ (Monthly Adjusted Projection)</option>
              </select>
              <p className="text-[10px] text-slate-500">របៀបបង្ហាញការប៉ាន់ស្មានចំណូលភាគលាបក្នុងតារាង</p>
            </div>

            {/* Show Net Yield Toggle */}
            <div className="space-y-1.5 flex flex-col justify-end pb-1">
              <div className="flex items-center gap-2.5 bg-slate-950/20 border border-slate-800/80 p-3 rounded-xl">
                <input
                  type="checkbox"
                  id="showNetYieldCheck"
                  checked={showNetVal}
                  onChange={(e) => setShowNetVal(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-950/80 border-slate-850 cursor-pointer"
                />
                <label htmlFor="showNetYieldCheck" className="text-xs text-slate-300 font-medium cursor-pointer">
                  បង្ហាញផលភាគលាបក្រោយកាត់ពន្ធ (Show Net Yield After Tax)
                </label>
              </div>
              <p className="text-[10px] text-slate-500">គណនាដកពន្ធកាត់ទុកស្វ័យប្រវត្តក្នុងតារាងភាគហ៊ុន</p>
            </div>

          </div>

          <div className="flex justify-end pt-2 border-t border-slate-800/40">
            <button
              onClick={handleSaveStockConfig}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-5 py-2.5 rounded-xl transition cursor-pointer"
            >
              រក្សាទុកការកំណត់ភាគហ៊ុន
            </button>
          </div>
        </div>

        {/* Data Backup Panel */}
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <FolderSync className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-200">ចម្លង និងសង្គ្រោះទិន្នន័យបម្រុង (Data Vault Backup)</h3>
          </div>
          <p className="text-xs text-slate-500 font-light">
            ទិន្នន័យរបស់លោកអ្នកត្រូវបានរក្សាទុកតែម្នាក់ឯងនៅក្នុងឧបករណ៍នេះ។ ដើម្បីការពារការបាត់បង់ លោកអ្នកអាចចម្លងកូដបម្រុងទុក រក្សាទុកកន្លែងមានសុវត្ថិភាព ឬចម្លងទៅឧបករណ៍ផ្សេង។
          </p>

          {/* Export Action */}
          <div className="p-4 bg-slate-950/20 border border-slate-800 rounded-xl space-y-3.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-slate-300">១. នាំចេញទិន្នន័យ (Export Data Code)</span>
              <button
                onClick={handleGenerateBackup}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700/80 text-[10px] font-bold rounded-lg transition cursor-pointer flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> បង្កើតកូដសម្ងាត់
              </button>
            </div>

            {backupString && (
              <div className="space-y-2">
                <textarea
                  readOnly
                  value={backupString}
                  rows={3}
                  className="w-full bg-slate-950 text-slate-400 border border-slate-800 font-mono text-[9px] p-2.5 rounded-lg focus:outline-none resize-none break-all"
                />
                <button
                  type="button"
                  onClick={handleCopyBackup}
                  className="w-full py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-bold rounded-xl hover:brightness-105 transition cursor-pointer flex justify-center items-center gap-1"
                >
                  {copied ? (
                    <>
                      <CheckCircle className="w-4 h-4" /> បានចម្លងរួចរាល់! (Copied!)
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> ចម្លងកូដសម្ងាត់ទុក (Copy Vault String)
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Import Action */}
          <form onSubmit={handleImportBackup} className="p-4 bg-slate-950/20 border border-slate-800 rounded-xl space-y-3.5">
            <span className="text-xs font-semibold text-slate-300 block">២. នាំចូលទិន្នន័យ (Import Data String)</span>
            
            <textarea
              placeholder="បញ្ចូលកូដទិន្នន័យបម្រុងរបស់អ្នកនៅទីនេះ..."
              value={importString}
              onChange={(e) => setImportString(e.target.value)}
              rows={3}
              className="w-full bg-slate-950 text-slate-200 border border-slate-800 font-mono text-xs p-2.5 rounded-lg focus:outline-none focus:border-amber-500 resize-none"
            />

            {importSuccess && (
              <p className="text-xs text-teal-400 bg-teal-500/10 border border-teal-500/20 p-2.5 rounded-lg">
                {importSuccess}
              </p>
            )}

            {importError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg">
                {importError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2 bg-amber-500 text-slate-950 text-xs font-bold rounded-xl hover:bg-amber-400 transition cursor-pointer flex justify-center items-center gap-1"
            >
              <Upload className="w-4 h-4 text-slate-950" />
              បញ្ចូលទិន្នន័យឡើងវិញ (Restore Database)
            </button>
          </form>
        </div>

        {/* Google Sheets Cloud Synchronization */}
        <GoogleSheetsSync
          transactions={transactions}
          dividendAssets={dividendAssets}
          onRestoreData={onRestoreData}
          onAddLog={onAddLog}
        />

        {/* Wipe Section */}
        <div className="bg-rose-950/10 border border-rose-900/30 rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5">
          <div>
            <h4 className="text-sm font-semibold text-rose-400 flex items-center gap-1.5">
              <AlertOctagon className="w-5 h-5 text-rose-500" />
              តំបន់គ្រោះថ្នាក់៖ បំផ្លាញទិន្នន័យចោល (Database Wiping Room)
            </h4>
            <p className="text-[11px] text-slate-400 font-light mt-1">
              លុបទិន្នន័យទាំងអស់ចោលទាំងស្រុងពីឧបករណ៍ និងលុបគណនីលេខកូដសុវត្ថិភាព។
            </p>
          </div>

          <button
            onClick={handleTriggerWipe}
            className="px-4 py-2 bg-rose-700/80 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center"
          >
            <Trash2 className="w-4 h-4" />
            លុបកម្ទេចទិន្នន័យទាំងអស់ (Wipe Vault)
          </button>
        </div>
      </div>

      {/* Security logs Column */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-5 flex flex-col h-[525px]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-200">កំណត់ហេតុសុវត្ថិភាព (Security Logs)</h3>
          </div>
          <p className="text-[11px] text-slate-500 mb-4 font-light border-b border-slate-800 pb-3">
            Realtime security audit trails captured locally
          </p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-[11px]">
          {logs.length === 0 ? (
            <p className="text-slate-600 text-center py-10">មិនទាន់មានព្រឹត្តិការណ៍សុវត្ថិភាពណាមួយកើតឡើងឡើយ។</p>
          ) : (
            logs.map((log) => {
              const isCrit = log.status === 'critical';
              const isWarn = log.status === 'warning';
              
              return (
                <div key={log.id} className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/80 flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                    <span className={`font-semibold tracking-wide ${isCrit ? 'text-rose-400 font-bold' : isWarn ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {isCrit ? '⚠️ គ្រោះថ្នាក់' : isWarn ? '⚠️ ប្រុងប្រយ័ត្ន' : '✅ ជោគជ័យ'}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono whitespace-nowrap">{log.timestamp.split('T')[1].substring(0, 8)}</span>
                  </div>
                  <p className="text-slate-300 leading-normal">{log.event}</p>
                </div>
              );
            })
          )}
        </div>
      </div>

    </div>
  );
}
