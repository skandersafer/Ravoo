import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type ImageStyle,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'

import { colors, common, fonts, radius, shadow, softShadow, type } from '../lib/theme'

export type IconName =
  | 'chat'
  | 'search'
  | 'bell'
  | 'calendar'
  | 'user'
  | 'home'
  | 'heart'
  | 'sparkles'
  | 'back'
  | 'star'
  | 'clock'
  | 'pin'
  | 'chevron'
  | 'plus'
  | 'check'
  | 'share'
  | 'camera'
  | 'image'
  | 'edit'
  | 'logout'
  | 'shield'
  | 'card'
  | 'car'
  | 'globe'
  | 'help'
  | 'gift'
  | 'settings'
  | 'trending'
  | 'scissors'
  | 'money'
  | 'chart'
  | 'users'
  | 'grid'
  | 'close'
  | 'filter'
  | 'locate'
  | 'arrow'
  | 'mail'
  | 'phone'
  | 'lock'
  | 'google'
  | 'play'
  | 'time'
  | 'eye'
  | 'bookmark'
  | 'briefcase'
  | 'trash'
  | 'upload'
  | 'sparkle'
  | 'wallet'
  | 'megaphone'
  | 'checkmark'
  | 'pause'

const ICONS: Record<IconName, keyof typeof Ionicons.glyphMap> = {
  chat: 'chatbubble-ellipses-outline',
  search: 'search-outline',
  bell: 'notifications-outline',
  calendar: 'calendar-outline',
  user: 'person-outline',
  home: 'home-outline',
  heart: 'heart-outline',
  sparkles: 'sparkles-outline',
  back: 'arrow-back',
  star: 'star',
  clock: 'time-outline',
  pin: 'location-outline',
  chevron: 'chevron-forward',
  plus: 'add',
  check: 'checkmark',
  share: 'share-outline',
  camera: 'camera-outline',
  image: 'image-outline',
  edit: 'create-outline',
  logout: 'log-out-outline',
  shield: 'shield-checkmark-outline',
  card: 'card-outline',
  car: 'car-outline',
  globe: 'globe-outline',
  help: 'help-circle-outline',
  gift: 'gift-outline',
  settings: 'settings-outline',
  trending: 'trending-up-outline',
  scissors: 'cut-outline',
  money: 'cash-outline',
  chart: 'bar-chart-outline',
  users: 'people-outline',
  grid: 'grid-outline',
  close: 'close',
  filter: 'options-outline',
  locate: 'navigate-outline',
  arrow: 'arrow-forward',
  mail: 'mail-outline',
  phone: 'call-outline',
  lock: 'lock-closed-outline',
  google: 'logo-google',
  play: 'play',
  time: 'time-outline',
  eye: 'eye-outline',
  bookmark: 'bookmark-outline',
  briefcase: 'briefcase-outline',
  trash: 'trash-outline',
  upload: 'cloud-upload-outline',
  sparkle: 'sparkles',
  wallet: 'wallet-outline',
  megaphone: 'megaphone-outline',
  checkmark: 'checkmark-circle-outline',
  pause: 'pause-outline',
}

export function Icon({
  name,
  size = 22,
  color = colors.ink,
}: {
  name: IconName
  size?: number
  color?: string
}) {
  return <Ionicons name={ICONS[name] ?? 'ellipse-outline'} size={size} color={color} />
}

type ButtonProps = {
  label?: string
  onPress?: () => void
  variant?: 'primary' | 'soft' | 'ghost' | 'dark' | 'danger'
  icon?: IconName
  iconSize?: number
  disabled?: boolean
  loading?: boolean
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
  small?: boolean
  wide?: boolean
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconSize = 18,
  disabled,
  loading,
  style,
  textStyle,
  small,
  wide,
}: ButtonProps) {
  const palette =
    variant === 'primary'
      ? { background: colors.violet, text: colors.white, border: 'transparent' }
      : variant === 'soft'
        ? { background: colors.violetSoft, text: colors.violet, border: 'transparent' }
        : variant === 'dark'
          ? { background: colors.white, text: colors.ink, border: 'transparent' }
          : variant === 'danger'
            ? { background: colors.redSoft, text: colors.red, border: 'transparent' }
            : { background: 'transparent', text: colors.ink, border: 'transparent' }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        {
          backgroundColor: palette.background,
          borderColor: palette.border,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        variant === 'primary' && styles.btnPrimary,
        wide && styles.wide,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <>
          {icon ? <Icon name={icon} size={iconSize} color={palette.text} /> : null}
          {label ? (
            <Text
              style={[
                styles.btnText,
                small && { fontSize: 10 },
                { color: palette.text },
                textStyle,
              ]}
            >
              {label}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  )
}

export function IconButton({
  icon,
  onPress,
  size = 22,
  color = colors.ink,
  background = colors.white,
  style,
  label,
}: {
  icon: IconName
  onPress?: () => void
  size?: number
  color?: string
  background?: string
  style?: StyleProp<ViewStyle>
  label?: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label || icon}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        { backgroundColor: background, opacity: pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  )
}

export function Stars({ score = '4.9', size = 11 }: { score?: string; size?: number }) {
  return (
    <View style={common.row}>
      <Ionicons name="star" size={size} color="#FFBA30" />
      <Text style={[styles.rating]}>{score}</Text>
    </View>
  )
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string
  active?: boolean
  onPress?: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && { backgroundColor: colors.ink },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[styles.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  )
}

const STATUS_STYLES: Record<string, { bg: string; fg: string }> = {
  Pending: { bg: colors.amberSoft, fg: colors.amber },
  Confirmed: { bg: colors.violetSoft, fg: colors.violet },
  'In progress': { bg: colors.redSoft, fg: colors.red },
  Done: { bg: colors.greenSoft, fg: colors.green },
  'No-show': { bg: colors.graySoft, fg: colors.muted },
  Cancelled: { bg: colors.graySoft, fg: colors.muted },
}

export function StatusBadge({ status }: { status: string }) {
  const palette = STATUS_STYLES[status] ?? STATUS_STYLES.Confirmed
  return (
    <View style={[styles.status, { backgroundColor: palette.bg }]}>
      <Text style={[styles.statusText, { color: palette.fg }]}>
        {status.toUpperCase()}
      </Text>
    </View>
  )
}

export function Avatar({
  uri,
  name,
  size = 44,
  radiusValue = 14,
  style,
}: {
  uri?: string
  name?: string
  size?: number
  radiusValue?: number
  style?: StyleProp<ViewStyle | ImageStyle>
}) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[
          { width: size, height: size, borderRadius: radiusValue },
          style as StyleProp<ImageStyle>,
        ]}
      />
    )
  }
  const initials = (name || 'R')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: radiusValue,
          backgroundColor: colors.violetSoft,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ] as StyleProp<ViewStyle>}
    >
      <Text style={{ fontFamily: fonts.extrabold, fontSize: size * 0.36, color: colors.violet }}>
        {initials}
      </Text>
    </View>
  )
}

export function Sheet({
  visible,
  onClose,
  children,
  maxHeight = '92%',
  style,
}: {
  visible: boolean
  onClose: () => void
  children: React.ReactNode
  maxHeight?: ViewStyle['maxHeight']
  style?: StyleProp<ViewStyle>
}) {
  const insets = useSafeAreaInsets()

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View
            style={[
              styles.sheet,
              { maxHeight, paddingBottom: Math.max(26, insets.bottom + 16) },
              style,
            ]}
          >
            <View style={styles.handle} />
            {children}
          </View>
        </View>
      </View>
    </Modal>
  )
}

export function Field({
  label,
  style,
  ...props
}: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 5 }}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.navInactive}
        {...props}
        style={[styles.input, style]}
      />
    </View>
  )
}

export function Toggle({
  value,
  onChange,
  label,
  description,
}: {
  value: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? <Text style={styles.toggleDesc}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#D7D5DD', true: colors.violet }}
        thumbColor={colors.white}
      />
    </View>
  )
}

export function ToggleInline({
  value,
  onChange,
}: {
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: '#D7D5DD', true: colors.violet }}
      thumbColor={colors.white}
      style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
    />
  )
}

export function SectionHead({
  title,
  action,
  onAction,
}: {
  title: string
  action?: string
  onAction?: () => void
}) {
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export function Segmented({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const active = option === value
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && { color: colors.ink }]}>
              {option}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Progress({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.progress, style]}>
      <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, value))}%` }]} />
    </View>
  )
}

export function EmptyState({
  icon = 'calendar',
  title,
  description,
  action,
  onAction,
}: {
  icon?: IconName
  title: string
  description?: string
  action?: string
  onAction?: () => void
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={24} color={colors.violet} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description ? <Text style={styles.emptyDesc}>{description}</Text> : null}
      {action ? (
        <Button label={action} onPress={onAction} variant="soft" small style={{ marginTop: 10 }} />
      ) : null}
    </View>
  )
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <View pointerEvents="none" style={styles.toastWrap}>
      <View style={styles.toast}>
        <Icon name="checkmark" size={16} color={colors.white} />
        <Text style={styles.toastText}>{message}</Text>
      </View>
    </View>
  )
}

export function Photo({ uri, style, radiusValue = 14 }: { uri: string; style?: StyleProp<ImageStyle>; radiusValue?: number }) {
  return (
    <Image source={{ uri }} style={[{ borderRadius: radiusValue }, style]} resizeMode="cover" />
  )
}

export function ScrollRow({
  children,
  style,
}: {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={style}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnSmall: { minHeight: 36, paddingHorizontal: 13, borderRadius: 11 },
  btnPrimary: {
    shadowColor: colors.violet,
    shadowOpacity: 0.25,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  btnText: { fontFamily: fonts.bold, fontSize: 13 },
  wide: { width: '100%' },
  iconBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    ...softShadow,
  },
  rating: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink, marginLeft: 4 },
  chip: {
    backgroundColor: colors.white,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  chipText: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  status: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  statusText: { fontFamily: fonts.extrabold, fontSize: 7, letterSpacing: 0.3 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,15,20,0.48)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheetWrap: { width: '100%', maxWidth: 540, alignSelf: 'center' },
  sheet: {
    backgroundColor: colors.canvas,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 26,
    ...shadow,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 9,
    backgroundColor: '#CBC9D1',
    alignSelf: 'center',
    marginBottom: 18,
  },
  fieldLabel: { fontFamily: fonts.extrabold, fontSize: 9, color: colors.muted },
  input: {
    minHeight: 50,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.ink,
    outlineStyle: 'none' as never,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 13,
    padding: 12,
    gap: 10,
  },
  toggleLabel: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  toggleDesc: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, marginTop: 3 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  sectionAction: { fontFamily: fonts.bold, fontSize: 12, color: colors.violet },
  segmented: {
    backgroundColor: colors.line,
    padding: 3,
    borderRadius: 12,
    flexDirection: 'row',
  },
  segment: { flex: 1, height: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segmentActive: { backgroundColor: colors.white, ...softShadow },
  segmentText: { fontFamily: fonts.bold, fontSize: 10, color: colors.muted },
  progress: { height: 3, backgroundColor: '#E5E2EF' },
  progressFill: { height: '100%', backgroundColor: colors.violet },
  empty: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 4,
    marginTop: 10,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  emptyDesc: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, textAlign: 'center', lineHeight: 14 },
  toastWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 100,
    alignItems: 'center',
    zIndex: 200,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.pill,
    maxWidth: 360,
  },
  toastText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.white, flexShrink: 1 },
})

export { type }
