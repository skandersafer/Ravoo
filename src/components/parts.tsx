import { Pressable, StyleSheet, Text, View } from 'react-native'

import { colors, fonts, radius, softShadow } from '../lib/theme'
import type { Appt } from '../lib/types'
import { Icon } from './ui'

const DOT: Record<string, string> = {
  Pending: '#F0A400',
  'In progress': colors.coral,
  Done: '#2AB27B',
  'No-show': '#B9B7C2',
  Cancelled: '#B9B7C2',
  Confirmed: colors.violet,
}

export function ApptRow({ appt, onPress }: { appt: Appt; onPress?: () => void }) {
  const blocked = appt.kind === 'block'
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        blocked && styles.rowBlocked,
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={styles.time}>{appt.time}</Text>
      <View style={[styles.dot, { backgroundColor: DOT[appt.status] ?? colors.violet }]} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name} numberOfLines={1}>
          {blocked ? appt.service : appt.client}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {blocked ? 'Blocked time' : `${appt.service} · ${appt.price} DT`}
        </Text>
      </View>
      {blocked ? <Icon name="lock" size={14} color={colors.navInactive} /> : null}
    </Pressable>
  )
}

export function Metric({
  icon,
  value,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Icon>['name']
  value: string
  label: string
  onPress?: () => void
}) {
  return (
    <Pressable onPress={onPress} style={styles.metric}>
      <Icon name={icon} size={18} color={colors.violet} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </Pressable>
  )
}

export function EarnCard({
  label,
  amount,
  sub,
}: {
  label: string
  amount: number | string
  sub: string
}) {
  return (
    <View style={styles.earn}>
      <View style={{ flex: 1 }}>
        <Text style={styles.earnLabel}>{label}</Text>
        <Text style={styles.earnValue}>
          {amount} <Text style={styles.earnUnit}>DT</Text>
        </Text>
        <Text style={styles.earnSub}>{sub}</Text>
      </View>
      <Text style={styles.spark}>⌁</Text>
    </View>
  )
}

export function Tag({ tag }: { tag: string }) {
  const palette =
    tag === 'VIP'
      ? { bg: colors.amberSoft, fg: colors.amber }
      : tag === 'New'
        ? { bg: colors.greenSoft, fg: colors.green }
        : { bg: colors.graySoft, fg: colors.muted }
  return (
    <View style={[styles.tag, { backgroundColor: palette.bg }]}>
      <Text style={[styles.tagText, { color: palette.fg }]}>{tag.toUpperCase()}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 13,
    padding: 12,
  },
  rowBlocked: { backgroundColor: '#F5F4F8' },
  time: { fontFamily: fonts.medium, fontSize: 9, color: colors.muted, width: 34 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, marginTop: 3 },
  metric: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 15,
    padding: 12,
    ...softShadow,
  },
  metricValue: { fontFamily: fonts.extrabold, fontSize: 12, color: colors.ink, marginTop: 7 },
  metricLabel: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, marginTop: 2 },
  earn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    padding: 19,
    overflow: 'hidden',
  },
  earnLabel: { fontFamily: fonts.regular, fontSize: 10, color: '#AAA6B2', marginBottom: 8 },
  earnValue: { fontFamily: fonts.extrabold, fontSize: 28, color: colors.white },
  earnUnit: { fontSize: 11 },
  earnSub: { fontFamily: fonts.medium, fontSize: 9, color: '#70E0B5', marginTop: 3 },
  spark: { fontSize: 70, color: colors.violet, transform: [{ rotate: '-15deg' }] },
  tag: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: radius.pill },
  tagText: { fontFamily: fonts.extrabold, fontSize: 7 },
})
