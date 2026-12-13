import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { FULL_UNLOCK_PRODUCT_ID, FREE_ENTITLEMENTS, grantFullUnlock, parseEntitlements, type Entitlements } from '../engine/entitlements';

const KEY = 'spreadthegospel.entitlements.v1';
export interface StoreProduct { id: string; title: string; price: string; }
export interface PurchaseResult { ok: boolean; entitlements: Entitlements; message: string; }

/** StoreKit through react-native-iap, loaded only when its native module is linked (device and TestFlight builds). In Expo Go, web previews and tests it returns null and the game keeps running. */
function storeKit(): any | null {
  try {
    if (Platform.OS !== 'ios') return null;
    if (!NativeModules.RNIapIos && !NativeModules.RNIapIosSk2) return null;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('react-native-iap');
  } catch { return null; }
}
export const storeAvailable = () => storeKit() !== null;

export async function loadEntitlements(): Promise<Entitlements> { try { return parseEntitlements(await AsyncStorage.getItem(KEY)); } catch { return { ...FREE_ENTITLEMENTS }; } }
export async function saveEntitlements(e: Entitlements): Promise<void> { try { await AsyncStorage.setItem(KEY, JSON.stringify(e)); } catch { /* storage unavailable: keep in memory */ } }

let connected = false;
async function connect(rn: any): Promise<boolean> { if (connected) return true; try { await rn.initConnection(); connected = true; return true; } catch { return false; } }

export async function fetchProduct(): Promise<StoreProduct | null> {
  const rn = storeKit(); if (!rn || !(await connect(rn))) return null;
  try { const list = await rn.getProducts({ skus: [FULL_UNLOCK_PRODUCT_ID] }); const p = list?.[0]; return p ? { id: p.productId, title: p.title, price: p.localizedPrice } : null; } catch { return null; }
}

/** Catches transactions that complete outside the purchase call (Ask to Buy approvals, interrupted purchases, purchases finished after relaunch). Returns an unsubscribe function. */
export function listenForPurchases(onUnlocked: (e: Entitlements) => void): () => void {
  const rn = storeKit(); if (!rn) return () => undefined;
  let sub: { remove: () => void } | undefined;
  connect(rn).then((ok) => {
    if (!ok) return;
    sub = rn.purchaseUpdatedListener(async (purchase: any) => {
      if (!purchase || purchase.productId !== FULL_UNLOCK_PRODUCT_ID) return;
      const e = grantFullUnlock('purchase', purchase.transactionId); await saveEntitlements(e);
      try { await rn.finishTransaction({ purchase, isConsumable: false }); } catch { /* already finished */ }
      onUnlocked(e);
    });
  }).catch(() => undefined);
  return () => { try { sub?.remove(); } catch { /* ignore */ } };
}

export async function purchaseFullUnlock(): Promise<PurchaseResult> {
  const current = await loadEntitlements(); if (current.fullUnlock) return { ok: true, entitlements: current, message: 'Full Mission Unlock is already active.' };
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: false, entitlements: current, message: 'The App Store is not available right now. Please try again later.' };
  try {
    await rn.getProducts({ skus: [FULL_UNLOCK_PRODUCT_ID] });
    const res = await rn.requestPurchase({ sku: FULL_UNLOCK_PRODUCT_ID, andDangerouslyFinishTransactionAutomaticallyIOS: false });
    const purchase = Array.isArray(res) ? res[0] : res;
    if (!purchase || purchase.productId !== FULL_UNLOCK_PRODUCT_ID) return { ok: false, entitlements: current, message: 'The purchase was not completed.' };
    try { await rn.finishTransaction({ purchase, isConsumable: false }); } catch { /* finished on next launch */ }
    const e = grantFullUnlock('purchase', purchase.transactionId); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Thank you! Every era and mission is now open.' };
  } catch (err: any) {
    const cancelled = err?.code === 'E_USER_CANCELLED';
    const deferred = err?.code === 'E_DEFERRED_PAYMENT';
    return { ok: false, entitlements: current, message: cancelled ? 'Purchase cancelled.' : deferred ? 'Waiting for approval. The unlock will appear once it is approved.' : 'The purchase could not be completed. Please try again.' };
  }
}

export async function restorePurchases(): Promise<PurchaseResult> {
  const current = await loadEntitlements();
  const rn = storeKit(); if (!rn || !(await connect(rn))) return { ok: current.fullUnlock, entitlements: current, message: current.fullUnlock ? 'Full Mission Unlock is active on this device.' : 'The App Store is not available right now. Please try again later.' };
  try {
    const list: any[] = (await rn.getAvailablePurchases()) ?? [];
    const found = list.find((p) => p.productId === FULL_UNLOCK_PRODUCT_ID);
    if (!found) return { ok: current.fullUnlock, entitlements: current, message: 'No previous Full Mission Unlock was found for this Apple Account.' };
    const e = grantFullUnlock('restore', found.transactionId); await saveEntitlements(e);
    return { ok: true, entitlements: e, message: 'Purchase restored. Every era and mission is open.' };
  } catch { return { ok: false, entitlements: current, message: 'Restore could not be completed. Please try again.' }; }
}
