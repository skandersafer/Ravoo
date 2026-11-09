import { supabase } from './supabase'

export type AuthUser = {
  id: string
  email: string
  fullName: string
  role: 'client' | 'pro'
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Fetch role and full_name from profiles table
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return {
    id: user.id,
    email: user.email || '',
    fullName: profile?.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
    role: (profile?.role as 'client' | 'pro') || (user.user_metadata?.role as 'client' | 'pro') || 'client',
  }
}

export async function signInWithEmail(email: string, password: string): Promise<{ user: AuthUser | null; error: string | null }> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return { user: null, error: error.message }
    }

    if (!data.user) {
      return { user: null, error: 'User not found' }
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single()

    const authUser: AuthUser = {
      id: data.user.id,
      email: data.user.email || '',
      fullName: profile?.full_name || data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'User',
      role: (profile?.role as 'client' | 'pro') || (data.user.user_metadata?.role as 'client' | 'pro') || 'client',
    }

    return { user: authUser, error: null }
  } catch (err: any) {
    return { user: null, error: err.message || 'Login failed' }
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string,
  role: 'client' | 'pro' = 'client'
): Promise<{ user: AuthUser | null; error: string | null; emailConfirmationRequired?: boolean }> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
        },
      },
    })

    if (error) {
      return { user: null, error: error.message }
    }

    if (data.user && !data.session) {
      // Email confirmation is enabled in Supabase project
      return {
        user: {
          id: data.user.id,
          email: data.user.email || '',
          fullName,
          role,
        },
        error: null,
        emailConfirmationRequired: true,
      }
    }

    if (data.user) {
      // Auto-profile insertion or trigger
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        email: data.user.email,
        role,
      })

      return {
        user: {
          id: data.user.id,
          email: data.user.email || '',
          fullName,
          role,
        },
        error: null,
      }
    }

    return { user: null, error: 'Sign up failed' }
  } catch (err: any) {
    return { user: null, error: err.message || 'Registration failed' }
  }
}

export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  })
}

export async function signOutUser(): Promise<void> {
  await supabase.auth.signOut()
}

