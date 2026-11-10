import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Brand } from '../components/layout'
import { Button, Icon } from '../components/ui'
import { photos } from '../lib/demo'
import { useStore } from '../lib/store'
import { colors, fonts, radius } from '../lib/theme'
import type { Role } from '../lib/types'

const SLIDES = [
  ['Find your pro', 'Trusted local talent, matched to your style and schedule.', photos.hero],
  ['See their real work', 'Browse authentic portfolios before you choose.', photos.nails],
  ['Book in 3 taps', 'Pick a service, choose a time, and you’re confirmed.', photos.cut],
] as const

export default function Onboarding() {
  const { hydrated, onboarded, role, selectRole, completeOnboarding, openLogin } = useStore()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const [stage, setStage] = useState<'intro' | 'role'>('intro')
  const [slide, setSlide] = useState(0)
  const [selectedRole, setSelectedRole] = useState<Role>(role)
  const framed = width >= 560

  useEffect(() => {
    if (hydrated && onboarded) {
      router.replace((role === 'pro' ? '/pro' : '/home') as never)
    }
  }, [hydrated, onboarded, role, router])

  if (hydrated && onboarded) return null

  const visualWidth = framed ? 362 : width - 28

  return (
    <View style={[styles.page, framed && styles.pageWeb]}>
      <View style={[styles.phone, framed && styles.phoneWeb]}>
        <ScrollView
          contentContainerStyle={{
            paddingTop: (framed ? 0 : insets.top) + (stage === 'intro' ? 18 : 28),
            paddingBottom: insets.bottom + 20,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
        >
          {stage === 'intro' ? (
            <>
              <View style={styles.topRow}>
                <Brand />
                <Pressable onPress={() => setStage('role')} hitSlop={8}>
                  <Text style={styles.skip}>Skip</Text>
                </Pressable>
              </View>
              <View style={[styles.visual, { width: visualWidth }]}>
                <Image source={{ uri: SLIDES[slide][2] }} style={styles.visualImage} />
                <Text style={styles.counter}>0{slide + 1}</Text>
              </View>
              <View style={styles.copy}>
                <View style={styles.dots}>
                  {SLIDES.map((_, index) => (
                    <View key={index} style={[styles.dot, index === slide && styles.dotActive]} />
                  ))}
                </View>
                <Text style={styles.title}>{SLIDES[slide][0]}</Text>
                <Text style={styles.subtitle}>{SLIDES[slide][1]}</Text>
                <Button
                  label="Next"
                  icon="arrow"
                  wide
                  onPress={() => (slide < 2 ? setSlide(slide + 1) : setStage('role'))}
                />
                {slide === 2 ? (
                  <Pressable onPress={() => openLogin()} style={{ paddingTop: 16 }}>
                    <Text style={styles.loginText}>Log in</Text>
                  </Pressable>
                ) : null}
              </View>
            </>
          ) : (
            <View style={styles.roleScreen}>
              <Brand />
              <View style={styles.heading}>
                <Text style={styles.title}>How will you use Ravoo?</Text>
                <Text style={styles.subtitle}>
                  Pick the experience you want first. You can switch later.
                </Text>
              </View>

              {[
                {
                  value: 'client' as Role,
                  icon: 'user' as const,
                  title: 'I’m booking services',
                  text: 'Discover trusted pros, keep your appointments together, and rebook your favourites.',
                },
                {
                  value: 'pro' as Role,
                  icon: 'scissors' as const,
                  title: 'I’m a professional',
                  text: 'Manage your agenda, clients, portfolio, and earnings from one place.',
                  coral: true,
                },
              ].map((option) => {
                const active = selectedRole === option.value
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setSelectedRole(option.value)}
                    style={[styles.roleCard, active && styles.roleCardActive]}
                  >
                    <View
                      style={[
                        styles.roleIcon,
                        option.coral && { backgroundColor: colors.redSoft },
                      ]}
                    >
                      <Icon name={option.icon} size={22} color={option.coral ? colors.coral : colors.violet} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.roleTitle}>{option.title}</Text>
                      <Text style={styles.roleText}>{option.text}</Text>
                    </View>
                    <View style={[styles.radio, active && styles.radioActive]} />
                  </Pressable>
                )
              })}

              <Button
                label="Continue"
                icon="arrow"
                wide
                style={{ marginTop: 10 }}
                onPress={() => {
                  selectRole(selectedRole)
                  completeOnboarding(selectedRole)
                }}
              />
              <Pressable onPress={() => openLogin()} style={{ paddingTop: 18 }}>
                <Text style={styles.loginText}>I already have an account</Text>
              </Pressable>
              <Text style={styles.footnote}>
                By continuing you agree to Ravoo’s Terms and Privacy Policy.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas, alignItems: 'center' },
  pageWeb: { backgroundColor: '#EFEFF4', justifyContent: 'center', paddingVertical: 24 },
  phone: { flex: 1, width: '100%', backgroundColor: colors.canvas, overflow: 'hidden' },
  phoneWeb: {
    width: 390,
    height: 844,
    maxHeight: '92%',
    borderRadius: 38,
    borderWidth: 8,
    borderColor: '#17161C',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 18,
  },
  skip: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  visual: {
    height: 470,
    marginHorizontal: 14,
    borderRadius: 28,
    overflow: 'hidden',
  },
  visualImage: { width: '100%', height: '100%' },
  counter: {
    position: 'absolute',
    right: 18,
    bottom: 16,
    fontFamily: fonts.extrabold,
    fontSize: 28,
    color: colors.white,
  },
  copy: { padding: 24 },
  dots: { flexDirection: 'row', gap: 5, marginBottom: 13 },
  dot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#D4D1DC' },
  dotActive: { width: 22, backgroundColor: colors.violet },
  title: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 19,
    color: colors.muted,
    marginTop: 8,
    marginBottom: 20,
  },
  loginText: {
    fontFamily: fonts.extrabold,
    fontSize: 11,
    color: colors.violet,
    textAlign: 'center',
  },
  roleScreen: { paddingHorizontal: 22, flex: 1 },
  heading: { marginTop: 48, marginBottom: 18 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
  },
  roleCardActive: { borderColor: colors.violet, backgroundColor: '#FBFAFF' },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  roleText: {
    fontFamily: fonts.regular,
    fontSize: 9,
    lineHeight: 14,
    color: colors.muted,
    marginTop: 5,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CAC8D2',
  },
  radioActive: { borderWidth: 6, borderColor: colors.violet },
  footnote: {
    fontFamily: fonts.regular,
    fontSize: 8,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 22,
  },
})
