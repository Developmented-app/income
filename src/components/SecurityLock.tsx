/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, ShieldAlert, KeyRound, Unlock, HelpCircle, RefreshCw, RefreshCcw, AlertTriangle, Coins } from 'lucide-react';
import { SecurityConfig, SecurityLog } from '../types';

interface SecurityLockProps {
  config: SecurityConfig;
  onUnlock: () => void;
  onUpdateConfig: (newConfig: SecurityConfig) => void;
  onAddLog: (event: string, status: 'info' | 'warning' | 'critical') => void;
}

// Simple deterministic hash to secure passcode and answer in localStorage
export function secureHash(str: string): string {
  const normalized = str.trim().toLowerCase();
  let hash = 5381;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 33) ^ normalized.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

const SECURITY_QUESTIONS = [
  'តើកូនសត្វចិញ្ចឹមដំបូងរបស់អ្នកមានឈ្មោះអ្វី? (First pet name?)',
  'តើអ្នកកើតនៅខេត្ត/ក្រុងណា? (City of birth?)',
  'តើម៉ាករថយន្តគំរូដំបូងដែលអ្នកចង់ទិញជាអ្វី? (First dream car?)',
  'តើម្ហូបអាហារដែលអ្នកចូលចិត្តបំផុតជាអ្វី? (Favorite food?)',
  'តើឈ្មោះគ្រូបង្រៀនដំបូងបង្អស់របស់អ្នកឈ្មោះអ្វី? (First teacher\'s name?)'
];

export default function SecurityLock({ config, onUnlock, onUpdateConfig, onAddLog }: SecurityLockProps) {
  const [mode, setMode] = useState<'login' | 'setup' | 'recover'>(config.isPasscodeSet ? 'login' : 'setup');
  const [pin, setPin] = useState<string>('');
  
  // Setup state
  const [setupStep, setSetupStep] = useState<1 | 2 | 3>(1); // 1: set pin, 2: confirm pin, 3: security question
  const [tempPin, setTempPin] = useState<string>('');
  const [securityQuestion, setSecurityQuestion] = useState<string>(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState<string>('');
  
  // Recovery state
  const [recoveredNewPin, setRecoveredNewPin] = useState<string>('');
  const [recoveryAnswerInput, setRecoveryAnswerInput] = useState<string>('');
  const [recoveryError, setRecoveryError] = useState<boolean>(false);
  
  // Visual alerts
  const [shake, setShake] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (!config.isPasscodeSet) {
      setMode('setup');
    } else {
      setMode('login');
    }
  }, [config.isPasscodeSet]);

  const handleKeyPress = (num: string) => {
    setErrorMsg('');
    if (mode === 'login') {
      if (pin.length < 6) {
        const nextPin = pin + num;
        setPin(nextPin);
        if (nextPin.length === 6) {
          // Verify
          const pinHash = secureHash(nextPin);
          if (pinHash === config.passcodeHash) {
            onAddLog('ដោះសោកម្មវិធីជោគជ័យ (App Unlocked Successfully)', 'info');
            onUpdateConfig({
              ...config,
              failedAttempts: 0,
              isLocked: false,
            });
            onUnlock();
          } else {
            const nextFailedAttempts = config.failedAttempts + 1;
            setShake(true);
            setTimeout(() => setShake(false), 500);
            setPin('');
            onAddLog(`ដោះសោបរាជ័យ (Unlock Failed) - លើកទី ${nextFailedAttempts}`, 'warning');
            
            if (nextFailedAttempts >= config.maxAttemptsAllowed) {
              onAddLog('ទិន្នន័យត្រូវបានលុបដោយសារការបញ្ចូលខុសច្រើនដង (Self-destruct triggered)', 'critical');
              // Clear everything
              localStorage.clear();
              onUpdateConfig({
                isPasscodeSet: false,
                passcodeHash: '',
                securityQuestion: '',
                securityAnswerHash: '',
                failedAttempts: 0,
                maxAttemptsAllowed: 6,
                inactivityTimeout: 3,
                isLocked: true
              });
              setErrorMsg('ទិន្នន័យត្រូវបានសម្អាតទាំងស្រុងដើម្បីសុវត្ថិភាព ព្រោះអ្នកបញ្ចូលលេខកូដខុសលើសកំណត់! (All data wiped due to security breach!)');
              setMode('setup');
              setSetupStep(1);
            } else {
              onUpdateConfig({
                ...config,
                failedAttempts: nextFailedAttempts
              });
              setErrorMsg(`លេខកូដមិនត្រឹមត្រូវទេ! បញ្ចូលខុស ${nextFailedAttempts}/${config.maxAttemptsAllowed} ដង នោះទិន្នន័យនឹងត្រូវលុបសម្អាត`);
            }
          }
        }
      }
    } else if (mode === 'setup') {
      if (setupStep === 1) {
        if (pin.length < 6) {
          const nextPin = pin + num;
          setPin(nextPin);
          if (nextPin.length === 6) {
            setTempPin(nextPin);
            setPin('');
            setSetupStep(2);
          }
        }
      } else if (setupStep === 2) {
        if (pin.length < 6) {
          const nextPin = pin + num;
          setPin(nextPin);
          if (nextPin.length === 6) {
            if (nextPin === tempPin) {
              setPin('');
              setSetupStep(3);
            } else {
              setShake(true);
              setTimeout(() => setShake(false), 500);
              setErrorMsg('លេខកូដទាំងពីរដងមិនដូចគ្នាទេ! សូមសាកល្បងឡើងវិញ (PIN confirmation does not match!)');
              setPin('');
              setSetupStep(1);
            }
          }
        }
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
  };

  const handleSetupSecurityQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityAnswer.trim()) {
      setErrorMsg('សូមបញ្ចូលចម្លើយសុវត្ថិភាពរបស់លោកអ្នក');
      return;
    }
    const finalHash = secureHash(tempPin);
    const answerHash = secureHash(securityAnswer);
    
    const newConfig: SecurityConfig = {
      isPasscodeSet: true,
      passcodeHash: finalHash,
      securityQuestion,
      securityAnswerHash: answerHash,
      failedAttempts: 0,
      maxAttemptsAllowed: 6,
      inactivityTimeout: 3,
      isLocked: false
    };

    onUpdateConfig(newConfig);
    onAddLog('បានកំណត់លេខកូដសុវត្ថិភាពដំបូង (Custom Passcode Configured)', 'info');
    onUnlock();
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const inputHash = secureHash(recoveryAnswerInput);
    if (inputHash === config.securityAnswerHash) {
      setErrorMsg('');
      setRecoveryError(false);
      onAddLog('បានផ្ទៀងផ្ទាត់សំណួរសុវត្ថិភាពត្រឹមត្រូវ (Security Recovery Answer Verified)', 'info');
      // Passcode resets and recovery successful
      setMode('setup');
      setSetupStep(1);
      setPin('');
      setTempPin('');
    } else {
      setRecoveryError(true);
      setErrorMsg('ចម្លើយសុវត្ថិភាពមិនត្រឹមត្រូវឡើយ! (Warning: Wrong security answer!)');
      onAddLog('ការសង្គ្រោះលេខកូដបរាជ័យ (Security Recovery Attempt Failed)', 'warning');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white px-4 py-8 select-none relative overflow-hidden">
      {/* Abstract premium visual shapes */}
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl relative z-20"
      >
        {/* Header Branding */}
        <div className="text-center mb-6">
          <motion.div 
            animate={shake ? { x: [-10, 10, -10, 10, 0] } : {}}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-800 text-emerald-400 border border-slate-700/80 mb-4 shadow-lg shadow-emerald-500/5"
          >
            {config.failedAttempts > 3 ? (
              <ShieldAlert className="w-8 h-8 text-rose-500 animate-pulse" />
            ) : mode === 'recover' ? (
              <HelpCircle className="w-8 h-8 text-amber-400" />
            ) : (
              <Shield className="w-8 h-8 text-emerald-400" />
            )}
          </motion.div>
          
          <h1 className="text-xl font-semibold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300">
            ប្រព័ន្ធសុវត្ថិភាពហិរញ្ញវត្ថុ
          </h1>
          <p className="text-xs text-slate-400 font-medium">SafeGuard Financial Vault</p>
        </div>

        {/* Dynamic Display based on Mode */}
        <AnimatePresence mode="wait">
          {mode === 'login' && (
            <motion.div 
              key="login"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="flex flex-col items-center"
            >
              <h2 className="text-base text-slate-200 mb-2 font-medium text-center">
                សូមបញ្ចូលលេខកូដសម្ងាត់ ៦ ខ្ទង់
              </h2>
              <p className="text-xs text-slate-500 mb-6 text-center">
                Enter your secure 6-digit PIN to access private ledger
              </p>

              {/* Pin indicator dots */}
              <div className="flex gap-4 mb-8">
                {[...Array(6)].map((_, i) => (
                  <div
                    key={i}
                    className={`w-4.5 h-4.5 rounded-full border transition-all duration-300 ${
                      pin.length > i 
                        ? 'bg-gradient-to-r from-emerald-400 to-teal-400 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)] scale-110' 
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  />
                ))}
              </div>

              {errorMsg && (
                <div className="mb-4 md:mb-5 px-3 py-2 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 text-center max-w-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span className="leading-tight">{errorMsg}</span>
                </div>
              )}

              {/* Security Warning limit */}
              {config.failedAttempts > 0 && (
                <p className="text-xs text-amber-500/80 mb-5 text-center flex items-center gap-1 bg-amber-500/5 px-2.5 py-1 rounded-lg border border-amber-500/20">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  បញ្ចូលខុស {config.failedAttempts} / {config.maxAttemptsAllowed} ដង
                </p>
              )}
            </motion.div>
          )}

          {mode === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-col items-center w-full"
            >
              {setupStep === 1 && (
                <div className="text-center w-full">
                  <h2 className="text-base text-teal-400 font-medium mb-1">
                    ជំហានទី ១៖ បង្កើតលេខកូដថ្មី
                  </h2>
                  <p className="text-xs text-slate-400 mb-6 font-light">
                    Step 1: Set a new 6-digit Security Code
                  </p>
                  
                  {/* Pin indicator dots */}
                  <div className="flex justify-center gap-4 mb-8">
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-4.5 h-4.5 rounded-full border transition-all duration-300 ${
                          pin.length > i 
                            ? 'bg-teal-400 border-teal-400 shadow-md scale-110' 
                            : 'border-slate-700 bg-slate-900'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {setupStep === 2 && (
                <div className="text-center w-full animate-fadeIn">
                  <h2 className="text-base text-amber-400 font-medium mb-1">
                    ជំហានទី ២៖ ផ្ទៀងផ្ទាត់លេខកូដ
                  </h2>
                  <p className="text-xs text-slate-400 mb-6 font-light">
                    Step 2: Confirm your 6-digit Security Code
                  </p>
                  
                  {/* Pin indicator dots */}
                  <div className="flex justify-center gap-4 mb-8">
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className={`w-4.5 h-4.5 rounded-full border transition-all duration-300 ${
                          pin.length > i 
                            ? 'bg-amber-400 border-amber-400 shadow-md scale-110' 
                            : 'border-slate-700 bg-slate-900'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {setupStep === 3 && (
                <form onSubmit={handleSetupSecurityQuestion} className="w-full text-left space-y-4">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl mb-2">
                    <h3 className="text-sm font-semibold text-emerald-400 mb-1 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4" /> លេខកូដត្រូវបានកំណត់ជោគជ័យ
                    </h3>
                    <p className="text-xs text-slate-300">
                      កំណត់សំណួរសុវត្ថិភាពដើម្បីសង្គ្រោះលេខកូដក្នុងករណីភ្លេច។
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      ជ្រើសរើសសំណួរសុវត្ថិភាព (Select Security Question)
                    </label>
                    <select
                      value={securityQuestion}
                      onChange={(e) => setSecurityQuestion(e.target.value)}
                      className="w-full bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-emerald-500"
                    >
                      {SECURITY_QUESTIONS.map((q, idx) => (
                        <option key={idx} value={q}>{q}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      ចម្លើយរបស់អ្នក (Your Private Answer)
                    </label>
                    <input
                      type="text"
                      placeholder="បញ្ចូលចម្លើយរបស់អ្នកនៅទីនេះ..."
                      value={securityAnswer}
                      onChange={(e) => setSecurityAnswer(e.target.value)}
                      className="w-full bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-emerald-500"
                      required
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      *ចំណាំ៖ ចម្លើយនេះមិនប្រកាន់តួអក្សរតូចធំទេ តែត្រូវចងចាំអោយច្បាស់។
                    </p>
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-rose-400 bg-rose-500/5 p-2 rounded-lg border border-rose-500/20 text-center">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-medium rounded-xl transition duration-300 shadow-md shadow-emerald-900/20 cursor-pointer flex justify-center items-center gap-1.5"
                  >
                    <Unlock className="w-4 h-4" /> រក្សាទុក & ចូលប្រើប្រាស់
                  </button>
                </form>
              )}

              {errorMsg && setupStep < 3 && (
                <div className="mb-4 px-3 py-2 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 text-center max-w-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </motion.div>
          )}

          {mode === 'recover' && (
            <motion.div 
              key="recover"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="w-full space-y-4"
            >
              <div className="text-center">
                <h2 className="text-sm font-semibold text-amber-400 mb-1">
                  សង្គ្រោះលេខកូដសម្ងាត់វិញ
                </h2>
                <p className="text-xs text-slate-400 font-light">
                  Passcode Recovery Vault
                </p>
              </div>

              <div className="bg-slate-800/80 p-3.5 border border-slate-700/60 rounded-xl text-xs leading-relaxed text-slate-300">
                <span className="font-semibold text-amber-300 block mb-1">សំណួរសុវត្ថិភាពរបស់អ្នក៖</span>
                {config.securityQuestion || "រកមិនឃើញសំណួរសុវត្ថិភាព! (No question configured)"}
              </div>

              <form onSubmit={handleRecoverySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    បញ្ចូលចម្លើយរបស់អ្នក ដើម្បីផ្ទៀងផ្ទាត់
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="បញ្ចូលចម្លើយសុវត្ថិភាព..."
                    value={recoveryAnswerInput}
                    onChange={(e) => setRecoveryAnswerInput(e.target.value)}
                    className="w-full bg-slate-800 text-xs text-slate-200 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-400 bg-rose-500/5 p-2.5 rounded-xl border border-rose-500/20 text-center">
                    {errorMsg}
                  </p>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg('');
                      setPin('');
                    }}
                    className="flex-1 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs rounded-xl transition duration-300 cursor-pointer text-center"
                  >
                    ត្រឡប់ក្រោយ (Back)
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs rounded-xl transition duration-300 shadow-md shadow-amber-900/10 cursor-pointer text-center"
                  >
                    ផ្ទៀងផ្ទាត់ (Verify)
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Virtural Numeric Keypad - Only show for code typing modes */}
        {mode !== 'recover' && (setupStep < 3) && (
          <div className="mt-6 md:mt-8 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleKeyPress(num)}
                  disabled={pin.length >= 6}
                  className="py-3.5 bg-slate-800/60 hover:bg-slate-700/80 active:bg-slate-600/90 text-xl font-medium rounded-2xl transition-all border border-slate-800 hover:border-slate-700 cursor-pointer disabled:opacity-40"
                >
                  {num}
                </button>
              ))}
              
              {/* Back button or recovery link */}
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => setMode('recover')}
                  className="flex items-center justify-center p-2 text-[11px] text-amber-500 font-medium hover:text-amber-400 transition cursor-pointer"
                >
                  ភ្លេចលេខកូដ?
                  <br />
                  (Reset PIN)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSetupStep(1);
                    setPin('');
                    setTempPin('');
                  }}
                  className="flex items-center justify-center p-2 text-xs text-rose-400 font-medium hover:text-rose-300 cursor-pointer"
                >
                  ឆ្លងឡើងវិញ
                </button>
              )}

              <button
                type="button"
                onClick={() => handleKeyPress('0')}
                disabled={pin.length >= 6}
                className="py-3.5 bg-slate-800/60 hover:bg-slate-700/80 active:bg-slate-600/90 text-xl font-medium rounded-2xl transition-all border border-slate-800 hover:border-slate-700 cursor-pointer disabled:opacity-40"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center justify-center py-3.5 bg-slate-800/30 hover:bg-slate-800/60 text-slate-300 rounded-2xl hover:text-rose-400 transition cursor-pointer"
              >
                <RefreshCcw className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-slate-800/60 text-center flex justify-center items-center gap-1 text-[10px] text-slate-500 font-light sm:px-4">
          <Shield className="w-3.5 h-3.5 text-emerald-500/60" />
          <span>ទិន្នន័យហិរញ្ញវត្ថុរបស់អ្នកត្រូវបានរក្សាទុកតែម្នាក់ឯងក្នុងឧបករណ៍នេះ។</span>
        </div>
      </motion.div>
    </div>
  );
}
