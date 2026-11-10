import * as Linking from 'expo-linking'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native'

import { Screen } from '../components/layout'
import { Button, Icon } from '../components/ui'
import { completeAuthRedirect, getCurrentUser } from '../lib/auth'
import { useStore } from '../lib/store'
import { colors, fonts, radius } from '../lib/theme'

export default function AuthCallbackScreen() {
  const { completeLogin, showToast } = useStore()
  const router = useRouter()
  const params = useLocalSearchParams<Record<string, string>>()
  const handled = useRef(false)
  const [failed, setFailed] = useState(false)
  const [message, setMessage] = useState('Finishing sign-in…')

  useEffect(() => {
    if (handled.current) return
    handled.current = true

    let active = true

    const finish = async () => {
      let errorText: string | null = null

      if (Platform.OS !== 'web') {
        const initial = await Linking.getInitialURL()
        const query = new URLSearchParams(
          Object.entries(params).map(([key, value]) => [key, String(value)]),
        ).toString()
        const fromParams = query
          ? `ravoo://auth-callback?${query}`
          : null

        for (const candidate of [initial, fromParams]) {
          if (!candidate) continue
          const error = await completeAuthRedirect(candidate)
          if (error) {
            errorText = error
            break
          }
        }
      }

      // On web, supabase-js consumes the session from the URL hash itself, so
      // the profile may take a moment to appear.
      let user = errorText ? null : await getCurrentUser()
      for (let attempt = 0; attempt < 8 && !user && !errorText; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 400))
        user = await getCurrentUser()
      }

      if (!active) return

      if (user) {
        completeLogin(user)
        showToast(`Signed in as ${user.fullName.split(' ')[0]}`)
        router.replace('/home')
        return
      }

      setFailed(true)
      setMessage(
        errorText ?? 'We could not complete that sign-in. Please try again.',
      )
    }

    finish().catch((error: unknown) => {
      if (!active) return
      setFailed(true)
      setMessage(error instanceof Error ? error.message : 'Sign-in failed.')
    })

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Screen nav={false} topBar={false} scroll={false} bottomInset={0}>
      <View style={styles.page}>
        <View style={[styles.badge, failed && { backgroundColor: colors.redSoft }]}>
          {failed ? (
            <Icon name="close" size={30} color={colors.red} />
          ) : (
            <Icon name="shield" size={30} color={colors.violet} />
          )}
        </View>
        <Text style={styles.title}>
          {failed ? 'Sign-in needs another try' : 'Signing you in'}
        </Text>
        <Text style={styles.text}>{message}</Text>
        {failed ? (
          <Button
            label="Back to home"
            icon="home"
            wide
            style={{ marginTop: 20 }}
            onPress={() => router.replace('/home')}
          />
        ) : (
          <ActivityIndicator color={colors.violet} style={{ marginTop: 20 }} />
        )}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  badge: {
    width: 78,
    height: 78,
    borderRadius: radius.xl,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 21,
    letterSpacing: -0.4,
    color: colors.ink,
    textAlign: 'center',
  },
  text: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 18,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 8,
  },
})
