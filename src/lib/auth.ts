import * as Linking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import { Platform } from 'react-native'

import { supabase } from './supabase'
import type { AuthUser, Role } from './types'

export const authRedirect = () =>
  Platform.OS === 'web'
    ? typeof window !== 'undefined'
      ? window.location.origin
      : undefined
    : Linking.createURL('auth-callback')

async function loadProfile(userId: string, fallback: Partial<AuthUser> = {}) {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  return {
    id: userId,
    email: profile?.email || fallback.email || '',
    fullName:
      profile?.full_name ||
      fallback.fullName ||
      fallback.email?.split('@')[0] ||
      'User',
    role: (profile?.role as Role) || fallback.role || 'client',
  } satisfies AuthUser
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return null

    return loadProfile(user.id, {
      email: user.email || '',
      fullName: user.user_metadata?.full_name,
      role: user.user_metadata?.role,
    })
  } catch {
    return null
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<{ user: AuthUser | null; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) return { user: null, error: error.message }
    if (!data.user) return { user: null, error: 'User not found' }

    return { user: await loadProfile(data.user.id), error: null }
  } catch (error) {
    return {
      user: null,
      error: error instanceof Error ? error.message : 'Login failed',
    }
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string,
  role: Role = 'client',
): Promise<{
  user: AuthUser | null
  error: string | null
  emailConfirmationRequired?: boolean
}> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } },
    })
    if (error) return { user: null, error: error.message }
    if (!data.user) return { user: null, error: 'Sign up failed' }

    if (data.user && !data.session) {
      return {
        user: { id: data.user.id, email, fullName, role },
        error: null,
        emailConfirmationRequired: true,
      }
    }

    await supabase.from('profiles').upsert({
      id: data.user.id,
      full_name: fullName,
      email: data.user.email,
      role,
    })

    return {
      user: { id: data.user.id, email: data.user.email || email, fullName, role },
      error: null,
    }
  } catch (error) {
    return {
      user: null,
      error: error instanceof Error ? error.message : 'Registration failed',
    }
  }
}

/** Completes a native Google redirect by exchanging the URL for a session. */
export async function completeAuthRedirect(url: string) {
  const parsed = Linking.parse(url)
  const hash = url.includes('#') ? url.split('#')[1] : ''
  const hashParams = new URLSearchParams(hash)
  const params = new URLSearchParams(parsed.queryParams as Record<string, string>)

  const accessToken = params.get('access_token') || hashParams.get('access_token')
  const refreshToken =
    params.get('refresh_token') || hashParams.get('refresh_token')

  if (accessToken && refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })
    return error?.message ?? null
  }

  const code = params.get('code')
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    return error?.message ?? null
  }

  return null
}

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  try {
    const redirectTo = authRedirect()
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: Platform.OS !== 'web',
      },
    })

    if (error) return { error: error.message }

    if (Platform.OS !== 'web' && data?.url && redirectTo) {
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo)
      if (result.type === 'success') {
        const authError = await completeAuthRedirect(result.url)
        if (authError) return { error: authError }
      } else if (result.type === 'cancel') {
        return { error: null }
      }
    }

    return { error: null }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : 'Google sign-in is not available right now.',
    }
  }
}

export async function signOutUser(): Promise<void> {
  try {
    await supabase.auth.signOut()
  } catch {
    // the local session is cleared even if the network call fails
  }
}
