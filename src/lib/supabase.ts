import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { Platform } from 'react-native'
import 'react-native-url-polyfill/auto'

const envUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  'https://eyzbhvsawmmckijhyaxk.supabase.co'

const envKey =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_1GBmb6zSqFLTo-Ei8bQTvw_Wzs_FY2t'

const cleanUrl = envUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '')

export const isSupabaseConfigured = Boolean(cleanUrl && envKey)

export const supabase = createClient(
  cleanUrl || 'https://placeholder.supabase.co',
  envKey || 'placeholder-anon-key',
  {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      // Deep-link session detection is handled by the auth-callback screen.
      detectSessionInUrl: Platform.OS === 'web',
      flowType: Platform.OS === 'web' ? 'implicit' : 'pkce',
    },
  },
)
