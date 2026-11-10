import { Platform, StyleSheet, TextStyle, ViewStyle } from 'react-native'

export const colors = {
  violet: '#6C4DF6',
  violetDark: '#5133DF',
  violetSoft: '#F0EDFF',
  coral: '#FF6B6B',
  mint: '#2EC4B6',
  ink: '#0F0F14',
  muted: '#6B6B76',
  line: '#E9E8EF',
  canvas: '#F6F6FA',
  white: '#FFFFFF',
  green: '#1D8A5D',
  greenSoft: '#E6F8F0',
  amber: '#A76A00',
  amberSoft: '#FFF4DC',
  red: '#D24848',
  redSoft: '#FFF0EF',
  graySoft: '#EEEEF2',
  peach: '#FFF0EF',
  mintSoft: '#EAF9F6',
  mintInk: '#167C72',
  page: '#EFEFF4',
  navInactive: '#96939E',
} as const

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const

export const shadow: ViewStyle = Platform.select<ViewStyle>({
  web: { boxShadow: '0 18px 50px rgba(25,20,55,0.14)' } as ViewStyle,
  ios: {
    shadowColor: '#191437',
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  android: { elevation: 3 },
  default: {},
}) as ViewStyle

export const softShadow: ViewStyle = Platform.select<ViewStyle>({
  web: { boxShadow: '0 6px 20px rgba(24,20,50,0.06)' } as ViewStyle,
  ios: {
    shadowColor: '#181432',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  android: { elevation: 2 },
  default: {},
}) as ViewStyle

export const type = StyleSheet.create<Record<string, TextStyle>>({
  eyebrow: {
    fontFamily: fonts.extrabold,
    fontSize: 10,
    letterSpacing: 1.3,
    color: colors.violet,
  },
  eyebrowLight: {
    fontFamily: fonts.extrabold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: '#CBBFFF',
  },
  h1: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    letterSpacing: -0.7,
    color: colors.ink,
  },
  h2: {
    fontFamily: fonts.extrabold,
    fontSize: 21,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  h3: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.ink,
  },
  strong: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.ink,
  },
  muted: {
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
  },
  tiny: {
    fontFamily: fonts.semibold,
    fontSize: 9,
    color: colors.muted,
  },
  navLabel: {
    fontFamily: fonts.bold,
    fontSize: 9,
  },
})

export const common = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
  },
  divider: { height: 1, backgroundColor: colors.line },
  spacer: { width: 44 },
})
