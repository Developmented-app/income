/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User,
  signOut
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { Transaction, DividendAsset } from '../types';

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Request Google Sheets scope
provider.addScope('https://www.googleapis.com/auth/spreadsheets');

let cachedToken: string | null = null;
let isSigningIn = false;

// Initialize auth state listener
export const initAuth = (
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void
) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedToken) {
        onAuthSuccess(user, cachedToken);
      } else {
        // If we don't have token cached but user is logged in,
        // we can trigger login flow or clear state to ask for login again
        onAuthFailure();
      }
    } else {
      cachedToken = null;
      onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  if (isSigningIn) return null;
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken;
    if (!token) {
      throw new Error('ទីកែសញ្ញាមិនត្រូវបានផ្តល់ឱ្យទេ (No access token retrieved)');
    }
    cachedToken = token;
    return { user: result.user, accessToken: token };
  } catch (error) {
    console.error('Google Sign-In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const logout = async () => {
  await signOut(auth);
  cachedToken = null;
};

export const getCachedAccessToken = () => cachedToken;

// --- GOOGLE SHEETS REST API DATABASE LAYER ---

export interface CreateSpreadsheetResponse {
  spreadsheetId: string;
  spreadsheetUrl: string;
}

/**
 * Creates a brand new Spreadsheet with predefined Transactions & Dividend_Assets sheets
 */
export async function createDatabaseSpreadsheet(token: string): Promise<CreateSpreadsheetResponse> {
  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: 'ហិរញ្ញវត្ថុ & ភាគលាប សៀវភៅបញ្ជី (Finance & Yields Ledger Database)'
      },
      sheets: [
        {
          properties: {
            title: 'Transactions',
            gridProperties: { rowCount: 1000, columnCount: 15 }
          }
        },
        {
          properties: {
            title: 'Dividend_Assets',
            gridProperties: { rowCount: 1000, columnCount: 15 }
          }
        }
      ]
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'បរាជ័យក្នុងការបង្កើតឯកសារ Google Sheet (Failed creating Sheet)');
  }

  const data = await response.json();
  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl
  };
}

/**
 * Ensure both required sheets exist inside the existing spreadsheet.
 * Submits batchUpdate with addSheet if sheets don't exist.
 */
export async function ensureSpreadsheetStructure(spreadsheetId: string, token: string): Promise<void> {
  // Try to read sheet spreadsheet metadata
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!res.ok) {
    throw new Error('រកមិនឃើញឯកសារសៀវភៅបញ្ជីនេះទេ (Spreadsheet ID is invalid or inaccessible)');
  }

  const meta = await res.json();
  const sheets: string[] = meta.sheets?.map((s: any) => s.properties?.title) || [];

  const requests: any[] = [];
  if (!sheets.includes('Transactions')) {
    requests.push({ addSheet: { properties: { title: 'Transactions' } } });
  }
  if (!sheets.includes('Dividend_Assets')) {
    requests.push({ addSheet: { properties: { title: 'Dividend_Assets' } } });
  }

  if (requests.length > 0) {
    const updateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ requests })
    });
    if (!updateRes.ok) {
      console.warn('Could not add missing worksheets via batchUpdate');
    }
  }
}

/**
 * Clears and Overwrites spreadsheet worksheets with current application data (Sync TO Sheets)
 */
export async function syncDatabaseToSheets(
  spreadsheetId: string,
  token: string,
  transactions: Transaction[],
  dividendAssets: DividendAsset[]
): Promise<void> {
  await ensureSpreadsheetStructure(spreadsheetId, token);

  // Format headers + rows
  const txHeaders = ['ID', 'Type', 'Title', 'Amount', 'Currency', 'Category', 'Date', 'Month', 'Year', 'Notes', 'Asset ID', 'Is Recurring'];
  const txRows = transactions.map(t => [
    t.id,
    t.type,
    t.title,
    t.amount,
    t.currency,
    t.category,
    t.date,
    t.month,
    t.year,
    t.notes || '',
    t.assetId || '',
    t.isRecurring ? 'true' : 'false'
  ]);

  const assetHeaders = ['ID', 'Name', 'Ticker', 'Shares Count', 'Purchase Price', 'Current Price', 'Currency', 'Estimated Payout', 'Category', 'Notes'];
  const assetRows = dividendAssets.map(a => [
    a.id,
    a.name,
    a.ticker,
    a.sharesCount,
    a.purchasePricePerShare,
    a.currentPricePerShare,
    a.currency,
    a.estimatedAnnualPayoutPerShare,
    a.category,
    a.notes || ''
  ]);

  // Clean Sheets first by replacing the entire region
  const clearPayload = {
    ranges: ['Transactions!A1:Z1000', 'Dividend_Assets!A1:Z1000']
  };
  
  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(clearPayload)
  });

  // Write new data batch
  const writePayload = {
    valueInputOption: 'USER_ENTERED',
    data: [
      {
        range: 'Transactions!A1',
        values: [txHeaders, ...txRows]
      },
      {
        range: 'Dividend_Assets!A1',
        values: [assetHeaders, ...assetRows]
      }
    ]
  };

  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(writePayload)
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'បរាជ័យក្នុងការសរសេរទិន្នន័យ (Failed updating spreadsheet content)');
  }
}

/**
 * Loads entire database payload from Google Sheet worksheets (Sync FROM Sheets)
 */
export async function loadDatabaseFromSheets(
  spreadsheetId: string,
  token: string
): Promise<{ transactions: Transaction[]; dividendAssets: DividendAsset[] }> {
  await ensureSpreadsheetStructure(spreadsheetId, token);

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?ranges=Transactions!A1:Z1000&ranges=Dividend_Assets!A1:Z1000`,
    {
      headers: { 'Authorization': `Bearer ${token}` }
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'មិនអាចអានទិន្នន័យពី Google System (Could not fetch values)');
  }

  const data = await response.json();
  const valueRanges = data.valueRanges || [];

  const txData = valueRanges[0]?.values || [];
  const assetData = valueRanges[1]?.values || [];

  const parsedTransactions: Transaction[] = [];
  const parsedAssets: DividendAsset[] = [];

  // Parse Transactions (skip index 0 header row)
  if (txData.length > 1) {
    for (let i = 1; i < txData.length; i++) {
      const row = txData[i];
      if (!row || !row[0]) continue; // skip empty rows

      parsedTransactions.push({
        id: row[0],
        type: (row[1] || 'income') as any,
        title: row[2] || '',
        amount: parseFloat(row[3]) || 0,
        currency: (row[4] || 'USD') as any,
        category: row[5] || 'General',
        date: row[6] || new Date().toISOString().split('T')[0],
        month: parseInt(row[7]) ?? new Date().getMonth(),
        year: parseInt(row[8]) ?? new Date().getFullYear(),
        notes: row[9] || undefined,
        assetId: row[10] || undefined,
        isRecurring: row[11] === 'true'
      });
    }
  }

  // Parse Dividend Assets (skip index 0 header row)
  if (assetData.length > 1) {
    for (let i = 1; i < assetData.length; i++) {
      const row = assetData[i];
      if (!row || !row[0]) continue;

      parsedAssets.push({
        id: row[0],
        name: row[1] || '',
        ticker: row[2] || '',
        sharesCount: parseFloat(row[3]) || 0,
        purchasePricePerShare: parseFloat(row[4]) || 0,
        currentPricePerShare: parseFloat(row[5]) || 0,
        currency: (row[6] || 'USD') as any,
        estimatedAnnualPayoutPerShare: parseFloat(row[7]) || 0,
        category: row[8] || 'Stock',
        notes: row[9] || undefined
      });
    }
  }

  return {
    transactions: parsedTransactions,
    dividendAssets: parsedAssets
  };
}
