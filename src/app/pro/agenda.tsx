import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { Screen } from '../../components/layout'
import { Button, Icon, IconButton } from '../../components/ui'
import { ApptSheet, ProBookingSheet } from '../../components/sheets'
import {
  dateLabel,
  daysInMonth,
  monthLabel,
  monthStartOffset,
  monthTitle,
  toMinutes,
  todayLabel,
  weekDates,
  weekDays,
} from '../../lib/dates'
import { earning } from '../../lib/metrics'
import { useStore } from '../../lib/store'
import { colors, fonts, radius, softShadow } from '../../lib/theme'
import type { Appt } from '../../lib/types'

const VIEWS = ['Day', 'Week', 'Month'] as const
type AgendaView = (typeof VIEWS)[number]

const STATUS_COLOR: Record<string, string> = {
  Pending: '#F0A400',
  Confirmed: colors.violet,
  'In progress': colors.coral,
  Done: '#2AB27B',
  'No-show': '#B9B7C2',
  Cancelled: '#B9B7C2',
}

export default function AgendaScreen() {
  const { appts, go, showToast, workingHours } = useStore()
  const [view, setView] = useState<AgendaView>('Day')
  const [selected, setSelected] = useState(new Date())
  const [detail, setDetail] = useState<Appt | null>(null)
  const [sheet, setSheet] = useState<{
    mode: 'booking' | 'block'
    initial?: Appt | null
  } | null>(null)

  const selectedLabel = dateLabel(selected)
  const live = appts.filter((appt) => appt.status !== 'Cancelled')
  const dayList = live
    .filter((appt) => appt.day === selectedLabel)
    .sort((a, b) => toMinutes(a.time) - toMinutes(b.time))

  const dayOfWeek = ((selected.getDay() + 6) % 7) + 1
  const dayHours = workingHours.find((row) => row.day_of_week === dayOfWeek)
  const openHour = dayHours?.is_enabled
    ? Number(dayHours.start_time.slice(0, 2))
    : 9
  const closeHour = dayHours?.is_enabled
    ? Number(dayHours.end_time.slice(0, 2))
    : 19
  const hours = Array.from(
    { length: Math.max(1, closeHour - openHour) },
    (_, index) => String(openHour + index).padStart(2, '0'),
  )
  const waiting = appts.filter(
    (appt) => appt.status === 'Pending' && appt.day === selectedLabel,
  ).length

  const openBooking = (hour?: string) =>
    setSheet({
      mode: 'booking',
      initial: {
        id: 0,
        client: '',
        service: '',
        day: selectedLabel,
        time: hour ? `${hour}:00` : '14:00',
        price: 0,
        status: 'Confirmed',
      },
    })

  return (
    <Screen
      current="agenda"
      nav="pro"
      title="Agenda"
      topAction={
        <IconButton
          icon="plus"
          size={22}
          background={colors.violetSoft}
          color={colors.violet}
          onPress={() => openBooking()}
          label="Add booking"
        />
      }
      contentStyle={{ paddingHorizontal: 18 }}
    >
      <View style={styles.viewToggle}>
        {VIEWS.map((item) => (
          <Pressable
            key={item}
            onPress={() => setView(item)}
            style={[styles.viewBtn, view === item && styles.viewBtnActive]}
          >
            <Text style={[styles.viewText, view === item && { color: colors.ink }]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      {view === 'Day' ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateStrip}
          >
            {weekDays.map((day, index) => {
              const date = weekDates[index]
              const active = dateLabel(date) === selectedLabel
              return (
                <Pressable
                  key={day}
                  onPress={() => setSelected(date)}
                  style={[styles.dateBtn, active && styles.dateBtnActive]}
                >
                  <Text style={[styles.dateShort, active && { color: colors.white }]}>
                    {day.slice(0, 3)}
                  </Text>
                  <Text style={[styles.dateNumber, active && { color: colors.white }]}>
                    {day.slice(4)}
                  </Text>
                  {live.some((appt) => appt.day === day && !appt.kind) ? (
                    <View
                      style={[styles.dateDot, active && { backgroundColor: colors.white }]}
                    />
                  ) : null}
                </Pressable>
              )
            })}
          </ScrollView>

          <View style={styles.dayHead}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dayTitle}>{monthLabel(selected)}</Text>
              <Text style={styles.dayMeta}>
                {dayList.filter((appt) => !appt.kind).length} bookings ·{' '}
                {earning(dayList)} DT
              </Text>
            </View>
            <Button
              label="Block time"
              variant="soft"
              small
              onPress={() =>
                setSheet({
                  mode: 'block',
                  initial: {
                    id: 0,
                    client: 'Blocked',
                    service: 'Personal time',
                    day: selectedLabel,
                    time: '13:00',
                    price: 0,
                    status: 'Confirmed',
                    kind: 'block',
                  },
                })
              }
            />
          </View>

          {waiting > 0 ? (
            <View style={styles.waitlist}>
              <Icon name="bell" size={15} color={colors.violet} />
              <Text style={styles.waitlistText}>
                {waiting} {waiting === 1 ? 'client' : 'clients'} waiting for a
                slot on {selectedLabel}
              </Text>
              <Pressable onPress={() => showToast('Waiting list notified of open slots')}>
                <Text style={styles.waitlistAction}>Notify</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.agenda}>
            {hours.map((hour) => {
              const events = dayList.filter(
                (appt) => Math.floor(toMinutes(appt.time) / 60) === Number(hour),
              )
              return (
                <View key={hour} style={styles.hourRow}>
                  <Text style={styles.hourLabel}>{hour}:00</Text>
                  <View style={styles.hourBody}>
                    {events.length === 0 ? (
                      <Pressable
                        onPress={() => openBooking(hour)}
                        style={({ pressed }) => [
                          styles.freeSlot,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Text style={styles.freeText}>Free · tap to book</Text>
                      </Pressable>
                    ) : (
                      events.map((appt) => (
                        <Pressable
                          key={String(appt.id)}
                          onPress={() => setDetail(appt)}
                          style={[
                            styles.event,
                            appt.kind === 'block'
                              ? styles.eventBlock
                              : {
                                  borderLeftColor:
                                    STATUS_COLOR[appt.status] ?? colors.violet,
                                },
                          ]}
                        >
                          <Text style={styles.eventTitle} numberOfLines={1}>
                            {appt.kind === 'block'
                              ? appt.service
                              : `${appt.client} · ${appt.service}`}
                          </Text>
                          <Text style={styles.eventMeta} numberOfLines={1}>
                            {appt.time}
                            {appt.kind
                              ? ' · Blocked'
                              : ` · ${appt.status} · ${appt.price} DT`}
                          </Text>
                        </Pressable>
                      ))
                    )}
                  </View>
                </View>
              )
            })}
          </View>
        </>
      ) : null}

      {view === 'Week' ? (
        <View style={{ gap: 8 }}>
          {weekDays.map((day, index) => {
            const list = live
              .filter((appt) => appt.day === day && !appt.kind)
              .sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
            return (
              <Pressable
                key={day}
                onPress={() => {
                  setSelected(weekDates[index])
                  setView('Day')
                }}
                style={[styles.weekRow, day === todayLabel && styles.weekRowToday]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.weekDay}>{day}</Text>
                  <Text style={styles.weekMeta}>
                    {list.length} bookings · {earning(list)} DT
                  </Text>
                </View>
                <View style={styles.weekChips}>
                  {list.slice(0, 3).map((appt) => (
                    <View
                      key={String(appt.id)}
                      style={[
                        styles.weekChip,
                        { backgroundColor: STATUS_COLOR[appt.status] ?? colors.violet },
                      ]}
                    >
                      <Text style={styles.weekChipText}>{appt.time}</Text>
                    </View>
                  ))}
                  {list.length === 0 ? (
                    <Text style={styles.weekFree}>Free</Text>
                  ) : null}
                </View>
              </Pressable>
            )
          })}
        </View>
      ) : null}

      {view === 'Month' ? (
        <View style={styles.month}>
          <Text style={styles.monthTitle}>{monthTitle(selected)}</Text>
          <View style={styles.monthGrid}>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, index) => (
              <Text key={`${label}-${index}`} style={styles.monthDow}>
                {label}
              </Text>
            ))}
            {Array.from({ length: monthStartOffset(selected) }).map((_, index) => (
              <View key={`pad-${index}`} style={styles.monthCell} />
            ))}
            {Array.from({ length: daysInMonth(selected) }).map((_, index) => {
              const date = new Date(
                selected.getFullYear(),
                selected.getMonth(),
                index + 1,
              )
              const label = dateLabel(date)
              const count = live.filter(
                (appt) => appt.day === label && !appt.kind,
              ).length
              const active = label === selectedLabel
              const isToday = label === todayLabel
              return (
                <Pressable
                  key={label}
                  onPress={() => {
                    setSelected(date)
                    setView('Day')
                  }}
                  style={[styles.monthCell, active && styles.monthCellActive]}
                >
                  <Text
                    style={[
                      styles.monthNumber,
                      isToday && { color: colors.violet },
                      active && { color: colors.white },
                    ]}
                  >
                    {index + 1}
                  </Text>
                  {count > 0 ? (
                    <View
                      style={[styles.monthBadge, active && { backgroundColor: colors.white }]}
                    >
                      <Text
                        style={[
                          styles.monthBadgeText,
                          active && { color: colors.violet },
                        ]}
                      >
                        {count}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              )
            })}
          </View>
        </View>
      ) : null}

      <Button
        label="Manage availability"
        icon="clock"
        variant="soft"
        wide
        style={{ marginTop: 18 }}
        onPress={() => go('availability')}
      />

      <ApptSheet
        appt={detail}
        onClose={() => setDetail(null)}
        onEdit={(appt) => {
          setDetail(null)
          setSheet({ mode: appt.kind === 'block' ? 'block' : 'booking', initial: appt })
        }}
      />
      <ProBookingSheet
        visible={sheet !== null}
        mode={sheet?.mode ?? 'booking'}
        initial={sheet?.initial ?? null}
        onClose={() => setSheet(null)}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: colors.line,
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  viewBtn: { flex: 1, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  viewBtnActive: { backgroundColor: colors.white, ...softShadow },
  viewText: { fontFamily: fonts.bold, fontSize: 10, color: colors.muted },
  dateStrip: { gap: 7 },
  dateBtn: {
    width: 54,
    height: 66,
    borderRadius: 13,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  dateBtnActive: { backgroundColor: colors.ink },
  dateShort: { fontFamily: fonts.extrabold, fontSize: 8, letterSpacing: 0.4, color: colors.muted },
  dateNumber: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.ink },
  dateDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.violet },
  dayHead: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 10 },
  dayTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.ink },
  dayMeta: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 4 },
  waitlist: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF8E8',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  waitlistText: { flex: 1, fontFamily: fonts.medium, fontSize: 9, color: colors.ink },
  waitlistAction: { fontFamily: fonts.extrabold, fontSize: 9, color: colors.violet },
  agenda: { gap: 0 },
  hourRow: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 54 },
  hourLabel: {
    width: 44,
    paddingTop: 10,
    fontFamily: fonts.medium,
    fontSize: 9,
    color: colors.muted,
  },
  hourBody: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 6,
    gap: 5,
  },
  freeSlot: { paddingVertical: 7 },
  freeText: { fontFamily: fonts.medium, fontSize: 9, color: '#B4B1BD' },
  event: {
    backgroundColor: colors.white,
    borderRadius: 9,
    borderLeftWidth: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  eventBlock: { backgroundColor: '#F1F0F5', borderLeftColor: '#B9B7C2' },
  eventTitle: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  eventMeta: { fontFamily: fonts.regular, fontSize: 8, color: colors.muted, marginTop: 3 },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: 13,
  },
  weekRowToday: { borderWidth: 1.5, borderColor: colors.violet },
  weekDay: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink },
  weekMeta: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 4 },
  weekChips: { flexDirection: 'row', gap: 4 },
  weekChip: { borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 4 },
  weekChipText: { fontFamily: fonts.extrabold, fontSize: 7, color: colors.white },
  weekFree: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted },
  month: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14 },
  monthTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.ink, marginBottom: 12 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthDow: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontFamily: fonts.bold,
    fontSize: 8,
    color: colors.muted,
    paddingBottom: 6,
  },
  monthCell: {
    width: `${100 / 7}%`,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  monthCellActive: { backgroundColor: colors.violet },
  monthNumber: { fontFamily: fonts.semibold, fontSize: 11, color: colors.ink },
  monthBadge: {
    position: 'absolute',
    bottom: 4,
    minWidth: 13,
    height: 13,
    borderRadius: 7,
    paddingHorizontal: 3,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthBadgeText: { fontFamily: fonts.extrabold, fontSize: 7, color: colors.violet },
})
