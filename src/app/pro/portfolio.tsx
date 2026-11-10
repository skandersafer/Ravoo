import { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'

import { Screen } from '../../components/layout'
import { PortfolioEditorSheet } from '../../components/sheets'
import { Button, Icon, IconButton, Progress } from '../../components/ui'
import { useStore } from '../../lib/store'
import { colors, fonts, radius, softShadow } from '../../lib/theme'
import type { PortfolioItem } from '../../lib/types'

export default function PortfolioScreen() {
  const { portfolio, savePortfolio, showToast, go } = useStore()
  const [editing, setEditing] = useState<PortfolioItem | null>(null)
  const [visible, setVisible] = useState(false)

  const openNew = () => {
    setEditing(null)
    setVisible(true)
  }
  const openEdit = (item: PortfolioItem) => {
    setEditing(item)
    setVisible(true)
  }

  const totalViews = portfolio.reduce((sum, item) => sum + item.views, 0)
  const totalSaves = portfolio.reduce((sum, item) => sum + item.saves, 0)
  const totalBookings = portfolio.reduce((sum, item) => sum + item.bookings, 0)
  const strength = Math.min(100, 40 + portfolio.length * 7)

  return (
    <Screen
      current="portfolio"
      nav="pro"
      title="Portfolio"
      topAction={
        <IconButton
          icon="plus"
          size={22}
          background={colors.violetSoft}
          color={colors.violet}
          onPress={openNew}
          label="Post new work"
        />
      }
      contentStyle={{ paddingHorizontal: 18 }}
    >
      <View style={styles.summary}>
        {[
          [portfolio.length, 'posts'],
          [`${(totalViews / 1000).toFixed(1)}k`, 'views'],
          [totalSaves, 'saves'],
          [totalBookings, 'bookings'],
        ].map(([value, label], index) => (
          <View key={String(label)} style={[styles.summaryItem, index === 3 && { borderRightWidth: 0 }]}>
            <Text style={styles.summaryValue}>{value}</Text>
            <Text style={styles.summaryLabel}>{label}</Text>
          </View>
        ))}
      </View>

      <Button
        label="Post new work"
        icon="plus"
        wide
        style={{ marginTop: 12 }}
        onPress={openNew}
      />

      <View style={styles.grid}>
        {portfolio.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => openEdit(item)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
          >
            <Image source={{ uri: item.image }} style={styles.image} />
            <View style={styles.overlay} />
            <View style={styles.saves}>
              <Icon name="heart" size={11} color={colors.white} />
              <Text style={styles.savesText}>{item.saves}</Text>
            </View>
            <View style={styles.cardFoot}>
              <Text style={styles.cardBookings}>{item.bookings} bookings</Text>
              <Text style={styles.cardAlbum}>{item.album}</Text>
            </View>
            {item.images.length > 1 ? (
              <View style={styles.galleryBadge}>
                <Icon name="grid" size={11} color={colors.white} />
                <Text style={styles.galleryText}>{item.images.length}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}

        <Pressable onPress={openNew} style={[styles.card, styles.addCard]}>
          <View style={styles.addIcon}>
            <Icon name="plus" size={22} color={colors.violet} />
          </View>
          <Text style={styles.addText}>Add work</Text>
        </Pressable>
      </View>

      <View style={styles.completion}>
        <View style={styles.completionHead}>
          <Text style={styles.completionTitle}>Profile strength</Text>
          <Text style={styles.completionValue}>{strength}%</Text>
        </View>
        <Progress value={strength} />
        <Text style={styles.completionText}>
          {portfolio.length >= 9
            ? 'Great work — your portfolio is doing the selling.'
            : `Add ${Math.max(0, 9 - portfolio.length)} more works to reach more clients.`}
        </Text>
      </View>

      <View style={styles.tips}>
        <Text style={styles.tipTitle}>Make it bookable</Text>
        {[
          'Link each post to the service you used.',
          'Natural light beats filters every time.',
          'Show before & after pairs — they convert.',
        ].map((tip) => (
          <View key={tip} style={styles.tipRow}>
            <Icon name="check" size={13} color={colors.green} />
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
        <Button
          label="View public profile"
          variant="soft"
          small
          style={{ marginTop: 10 }}
          onPress={() => go('pro')}
        />
      </View>

      <PortfolioEditorSheet
        item={editing}
        visible={visible}
        onClose={() => setVisible(false)}
        onDelete={
          editing
            ? () => {
                savePortfolio(portfolio.filter((item) => item.id !== editing.id))
                showToast('Work removed')
              }
            : undefined
        }
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 15,
    ...softShadow,
  },
  summaryItem: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.line },
  summaryValue: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.ink },
  summaryLabel: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, marginTop: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 14 },
  card: {
    width: '48.5%',
    aspectRatio: 0.86,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: colors.ink,
  },
  image: { width: '100%', height: '100%' },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15,15,20,0.12)',
  },
  saves: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15,15,20,0.45)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  savesText: { fontFamily: fonts.bold, fontSize: 8, color: colors.white },
  cardFoot: { position: 'absolute', left: 9, right: 9, bottom: 9 },
  cardBookings: { fontFamily: fonts.extrabold, fontSize: 9, color: colors.white },
  cardAlbum: { fontFamily: fonts.regular, fontSize: 8, color: '#E3E0EA', marginTop: 2 },
  galleryBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15,15,20,0.45)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 7,
  },
  galleryText: { fontFamily: fonts.bold, fontSize: 8, color: colors.white },
  addCard: {
    width: '48.5%',
    aspectRatio: 0.86,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  completion: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 15,
    marginTop: 16,
  },
  completionHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  completionTitle: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  completionValue: { fontFamily: fonts.extrabold, fontSize: 11, color: colors.violet },
  completionText: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 9 },
  tips: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 15, marginTop: 12 },
  tipTitle: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink, marginBottom: 9 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3 },
  tipText: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted },
})
