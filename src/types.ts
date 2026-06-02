/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TransactionType = 'income' | 'expense' | 'dividend';
export type CurrencyType = 'USD' | 'KHR';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  currency: CurrencyType;
  category: string;
  date: string; // YYYY-MM-DD
  month: number; // 0-11
  year: number;
  notes?: string;
  assetId?: string; // Optional reference to DividendAsset ID if type === 'dividend'
  isRecurring?: boolean; // If true, marked as a monthly recurring transaction
}

export interface DividendAsset {
  id: string;
  name: string;
  ticker?: string;
  sharesCount: number;
  purchasePricePerShare: number; // Cost basis
  currentPricePerShare: number;
  currency: CurrencyType;
  estimatedAnnualPayoutPerShare?: number; // Dividend per share
  category: string; // e.g., Real Estate, Bank Stock, Government Bond
  notes?: string;
}

export interface SecurityConfig {
  isPasscodeSet: boolean;
  passcodeHash: string; // Dynamic SHA-256 or custom salt-hashed passcode
  securityQuestion: string;
  securityAnswerHash: string;
  failedAttempts: number;
  maxAttemptsAllowed: number; // Clear database if exceeded (self-destruct)
  inactivityTimeout: number; // Inactivity lock helper (minutes: 1, 2, 5, 10, 0 = disabled)
  isLocked: boolean;
}

export interface StockConfig {
  withholdingTaxRate: number; // e.g. 10 (%)
  exchangeRateKhrUsd: number; // Exchange rate e.g. 4000
  showNetYield: boolean; // showing payout after withholding tax
  dividendFrequency: 'annual' | 'quarterly' | 'monthly';
}

export interface SecurityLog {
  id: string;
  timestamp: string;
  event: string; // e.g., 'Login Success', 'Login Failed', 'Wipe Data', 'Backup Created'
  status: 'info' | 'warning' | 'critical';
}

export const TRANSACTION_CATEGORIES = {
  income: [
    { label: 'ប្រាក់ខែ (Salary)', value: 'Salary' },
    { label: 'លក់ដូរ (Business/Sales)', value: 'Business' },
    { label: 'ការងារក្រៅម៉ោង (Freelance)', value: 'Freelance' },
    { label: 'ជួលផ្ទះ/ដី (Rental Income)', value: 'Rental' },
    { label: 'ចំណូលផ្សេងៗ (Other Income)', value: 'Other' },
  ],
  expense: [
    { label: 'ម្ហូបអាហារ & ភេសជ្ជៈ (Food & Drinks)', value: 'Food' },
    { label: 'ផ្ទះសម្បែង & ទឹកភ្លើង (Rent & Utilities)', value: 'RentUtilities' },
    { label: 'ធនាគារ & បំណុល (Loan/Mortgage)', value: 'Finance' },
    { label: 'ការធ្វើដំណើរ & សាំង (Travel & Fuel)', value: 'Transport' },
    { label: 'ការកម្សាន្ត (Entertainment)', value: 'Entertainment' },
    { label: 'ការអប់រំ (Education)', value: 'Education' },
    { label: 'សុខភាព (Health & Medical)', value: 'Health' },
    { label: 'ការទិញទំនិញ (Shopping)', value: 'Shopping' },
    { label: 'ចំណាយផ្សេងៗ (Other Expenses)', value: 'Other' },
  ],
  dividend: [
    { label: 'ភាគលាបភាគហ៊ុន (Stock Dividend)', value: 'Stock' },
    { label: 'ភាគលាបអាជីវកម្ម (Business Dividend)', value: 'Business' },
    { label: 'ការប្រាក់សញ្ញាប័ណ្ណ (Bond Interest)', value: 'Bond' },
    { label: 'ភាគលាបមូលនិធិ (Fund Dividend)', value: 'Fund' },
    { label: 'ផ្សេងៗ (Other Yield)', value: 'Other' },
  ]
};

// EXCHANGE RATE: $1 = 4000 KHR by default for simple calculations
export const KHR_USD_EXCHANGE_RATE = 4000;
