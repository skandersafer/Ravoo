import AsyncStorage from '@react-native-async-storage/async-storage'

/**
 * Only client-side preferences live on the device. Every business entity
 * (services, appointments, portfolio, clients, notes, expenses, payouts,
 * working hours and the pro profile) is read from Supabase.
 */
export const KEYS = {
  onboarded: 'ravoo-onboarded',
  session: 'ravoo-demo-session',
  role: 'ravoo-demo-role',
  pro: 'ravoo-pro',
  clientProfile: 'ravoo-client-profile',
} as const

export async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch (error) {
    console.warn(`[storage] could not read ${key}`, error)
    return fallback
  }
}

export async function readFlag(key: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(key)) === 'yes'
  } catch {
    return false
  }
}

/** Returns false instead of throwing when the device storage is full. */
export async function write(key: string, value: unknown): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.warn(`[storage] could not write ${key}`, error)
    return false
  }
}

export async function writeFlag(key: string, value: boolean): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, value ? 'yes' : 'no')
    return true
  } catch (error) {
    console.warn(`[storage] could not write ${key}`, error)
    return false
  }
}

export async function clearSessionFlags(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([KEYS.onboarded, KEYS.role])
  } catch {
    // ignore
  }
}
