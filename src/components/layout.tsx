import { useRouter } from 'expo-router'
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ReactNode } from 'react'

import { TITLES, ROUTES } from '../lib/nav'
import { colors, fonts, radius, shadow, softShadow } from '../lib/theme'
import type { Role, Screen as ScreenName } from '../lib/types'
import { useStore } from '../lib/store'
import { Icon, Toast, type IconName } from './ui'

const CLIENT_NAV: { icon: IconName; label: string; screen: ScreenName }[] = [
  { icon: 'home', label: 'Home', screen: 'home' },
  { icon: 'search', label: 'Search', screen: 'search' },
  { icon: 'heart', label: 'Inspire', screen: 'inspiration' },
  { icon: 'calendar', label: 'Bookings', screen: 'appointments' },
  { icon: 'user', label: 'Profile', screen: 'account' },
]

const PRO_NAV: { icon: IconName; label: string; screen: ScreenName }[] = [
  { icon: 'home', label: 'Dashboard', screen: 'dashboard' },
  { icon: 'calendar', label: 'Agenda', screen: 'agenda' },
  { icon: 'clock', label: 'Hours', screen: 'availability' },
  { icon: 'grid', label: 'Portfolio', screen: 'portfolio' },
  { icon: 'user', label: 'Profile', screen: 'proProfile' },
]

export function Brand({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <View style={styles.brand}>
      <View style={[styles.brandMark, size === 'sm' && { width: 27, height: 27, borderRadius: 9 }]}>
        <Text style={[styles.brandLetter, size === 'sm' && { fontSize: 16 }]}>r</Text>
      </View>
      <Text style={[styles.brandName, size === 'sm' && { fontSize: 17 }]}>Ravoo</Text>
    </View>
  )
}

export function TopBar({
  title,
  back,
  action,
  brand,
}: {
  title?: string
  back?: () => void
  action?: ReactNode
  brand?: boolean
}) {
  return (
    <View style={styles.topbar}>
      {back ? (
        <Pressable onPress={back} style={styles.backBtn} hitSlop={8}>
          <Icon name="back" size={22} />
        </Pressable>
      ) : brand ? (
        <Brand />
      ) : (
        <View style={{ width: 46 }} />
      )}
      {title ? <Text style={styles.topTitle}>{title}</Text> : <View style={{ flex: 1 }} />}
      <View style={styles.topAction}>{action ?? <View style={{ width: 46 }} />}</View>
    </View>
  )
}

function NavBar({
  items,
  current,
  onPress,
}: {
  items: typeof CLIENT_NAV
  current?: ScreenName
  onPress: (screen: ScreenName) => void
}) {
  return (
    <View style={styles.nav}>
      {items.map((item) => {
        const active = item.screen === current
        return (
          <Pressable
            key={item.screen}
            onPress={() => onPress(item.screen)}
            style={styles.navItem}
            accessibilityRole="button"
            accessibilityLabel={item.label}
          >
            <Icon
              name={item.icon}
              size={22}
              color={active ? colors.violet : colors.navInactive}
            />
            <Text
              style={[
                styles.navLabel,
                { color: active ? colors.violet : colors.navInactive },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function ModeSwitch() {
  const { hasPro, role, switchRole } = useStore()
  if (!hasPro) return null
  return (
    <View style={styles.modeSwitch}>
      <Pressable
        onPress={() => switchRole('client')}
        style={[styles.modeBtn, role === 'client' && styles.modeBtnActive]}
      >
        <Text style={[styles.modeText, role === 'client' && styles.modeTextActive]}>
          Client
        </Text>
      </Pressable>
      <Pressable
        onPress={() => switchRole('pro')}
        style={[styles.modeBtn, role === 'pro' && styles.modeBtnActive]}
      >
        <Text style={[styles.modeText, role === 'pro' && styles.modeTextActive]}>
          Professional
        </Text>
      </Pressable>
    </View>
  )
}

export function Screen({
  children,
  current,
  nav,
  header,
  footer,
  contentStyle,
  topBar = true,
  onBack,
  title,
  topAction,
  brand,
  scroll = true,
  bottomInset = 100,
  style,
}: {
  children: ReactNode
  current?: ScreenName
  nav?: Role | false
  header?: ReactNode
  footer?: ReactNode
  contentStyle?: StyleProp<ViewStyle>
  topBar?: boolean
  onBack?: () => void
  title?: string
  topAction?: ReactNode
  brand?: boolean
  scroll?: boolean
  bottomInset?: number
  style?: StyleProp<ViewStyle>
}) {
  const { role, go, requestAuth, toast } = useStore()
  const router = useRouter()
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const isWeb = Platform.OS === 'web'
  const framed = isWeb && width >= 560
  const navRole = nav === undefined ? role : nav
  const activeNav = navRole ? (navRole === 'pro' ? PRO_NAV : CLIENT_NAV) : null
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : go('home')))

  const body = (
    <>
      {header}
      {topBar ? (
        <TopBar title={title} back={onBack ? goBack : undefined} action={topAction} brand={brand} />
      ) : null}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            { paddingBottom: footer ? bottomInset + 70 : bottomInset },
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
      {activeNav ? (
        <NavBar
          items={activeNav}
          current={current}
          onPress={(screen) => {
            if (screen === 'appointments' && navRole === 'client') {
              requestAuth(screen)
            } else {
              go(screen)
            }
          }}
        />
      ) : null}
    </>
  )

  if (!framed) {
    return (
      <View style={[styles.page, { paddingTop: 0 }]}>
        <View style={[styles.phone, { width, height, borderRadius: 0 }]}>
          <View style={{ flex: 1, paddingTop: isWeb ? 0 : insets.top }}>{body}</View>
        </View>
        <Toast message={toast} />
      </View>
    )
  }

  return (
    <View style={styles.page}>
      <ModeSwitch />
      <View style={[styles.phone, styles.framed]}>
        <View style={{ flex: 1 }}>{body}</View>
      </View>
      <Toast message={toast} />
    </View>
  )
}

export function useScreenTitle(screen: ScreenName) {
  return TITLES[screen]
}

export const layoutStyles = StyleSheet.create({
  screenPadding: { paddingHorizontal: 18 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    ...softShadow,
  },
  section: { marginTop: 25 },
})

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#EFEFF4',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  phone: {
    backgroundColor: colors.canvas,
    overflow: 'hidden',
    width: '100%',
    height: '100%',
  },
  framed: {
    width: 390,
    height: 844,
    maxHeight: '92%',
    borderRadius: 38,
    borderWidth: 8,
    borderColor: '#17161C',
    ...shadow,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLetter: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.white, fontStyle: 'italic' },
  brandName: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.ink },
  topbar: {
    minHeight: 62,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(246,246,250,0.95)',
    zIndex: 10,
  },
  backBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...softShadow,
  },
  topTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.ink },
  topAction: { minWidth: 46, alignItems: 'flex-end' },
  nav: {
    height: 82,
    paddingTop: 10,
    paddingBottom: 16,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: 1,
    borderTopColor: colors.line,
    flexDirection: 'row',
    justifyContent: 'space-around',
    zIndex: 20,
  },
  navItem: { alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 54 },
  navLabel: { fontFamily: fonts.bold, fontSize: 9 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    zIndex: 15,
  },
  modeSwitch: {
    position: 'absolute',
    top: 14,
    zIndex: 50,
    flexDirection: 'row',
    padding: 4,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    ...shadow,
  },
  modeBtn: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: radius.pill },
  modeBtnActive: { backgroundColor: colors.ink },
  modeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.muted },
  modeTextActive: { color: colors.white },
})
