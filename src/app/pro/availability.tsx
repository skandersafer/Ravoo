import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'

import { Screen } from '../../components/layout'
import { Button, Field, Icon, Sheet, ToggleInline, type IconName } from '../../components/ui'
import { useStore } from '../../lib/store'
import { colors, fonts, radius } from '../../lib/theme'
import type { WorkingHours } from '../../lib/types'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const BUFFERS = ['0 min', '10 min', '15 min', '20 min', '30 min']

type Action = 'shift' | 'buffer' | 'timeoff' | 'hours' | null
type DayDraft = { day: string; open: boolean; start: string; end: string }

/** UI order is Monday-first; the database stores 0 = Sunday … 6 = Saturday. */
const dayOfWeek = (index: number) => (index + 1) % 7

const fromWorkingHours = (hours: WorkingHours[]): DayDraft[] =>
  DAYS.map((day, index) => {
    const slot = hours.find((item) => item.day_of_week === dayOfWeek(index))
    return {
      day,
      open: slot ? slot.is_enabled : index > 0,
      start: slot?.start_time?.slice(0, 5) || '09:00',
      end: slot?.end_time?.slice(0, 5) || '19:00',
    }
  })

const toWorkingHours = (schedule: DayDraft[]): WorkingHours[] =>
  schedule.map((item, index) => ({
    day_of_week: dayOfWeek(index),
    day_name: item.day,
    start_time: item.start,
    end_time: item.end,
    is_enabled: item.open,
  }))

export default function AvailabilityScreen() {
  const { workingHours, saveHours, showToast } = useStore()
  const [schedule, setSchedule] = useState<DayDraft[]>(() =>
    fromWorkingHours(workingHours),
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSchedule(fromWorkingHours(workingHours))
  }, [workingHours])

  const [action, setAction] = useState<Action>(null)
  const [activeDay, setActiveDay] = useState(1)
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('19:00')
  const [buffer, setBuffer] = useState('15 min')
  const [reason, setReason] = useState('')

  const patchDay = (index: number, patch: Partial<(typeof schedule)[number]>) =>
    setSchedule((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    )

  const openHours = (index: number) => {
    setActiveDay(index)
    setStart(schedule[index].start)
    setEnd(schedule[index].end)
    setAction('hours')
  }

  const save = () => {
    const next =
      action === 'hours'
        ? schedule.map((item, index) =>
            index === activeDay ? { ...item, start, end, open: true } : item,
          )
        : schedule
    const message =
      action === 'shift'
        ? 'Break added'
        : action === 'buffer'
          ? `Buffer set to ${buffer}`
          : action === 'timeoff'
            ? 'Time off saved'
            : 'Working hours updated'
    setAction(null)
    setSchedule(next)
    void saveHours(toWorkingHours(next)).then((ok) => {
      showToast(ok ? message : 'Could not save working hours')
    })
  }

  const saveAll = () => {
    void saveHours(toWorkingHours(schedule)).then((ok) => {
      showToast(ok ? 'Availability saved' : 'Could not save working hours')
    })
  }

  return (
    <Screen current="availability" nav="pro" title="Working hours" contentStyle={{ paddingHorizontal: 18 }}>
      <Text style={styles.subtitle}>Set your regular weekly schedule.</Text>

      <View style={styles.schedule}>
        {schedule.map((item, index) => (
          <View
            key={item.day}
            style={[styles.dayRow, !item.open && styles.dayRowOff]}
          >
            <ToggleInline
              value={item.open}
              onChange={(open) => patchDay(index, { open })}
            />
            <Text style={[styles.dayName, !item.open && { color: colors.muted }]}>
              {item.day}
            </Text>
            {item.open ? (
              <View style={styles.timeRow}>
                <Pressable onPress={() => openHours(index)}>
                  <Text style={styles.timeBtn}>{item.start}</Text>
                </Pressable>
                <Text style={styles.dash}>—</Text>
                <Pressable onPress={() => openHours(index)}>
                  <Text style={styles.timeBtn}>{item.end}</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.closed}>Closed</Text>
            )}
            <Pressable onPress={() => openHours(index)} hitSlop={8}>
              <Text style={styles.more}>•••</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <Button
        label="Add break or second shift"
        icon="plus"
        variant="soft"
        wide
        style={{ marginTop: 14 }}
        onPress={() => {
          setActiveDay(1)
          setAction('shift')
        }}
      />

      <View style={styles.settings}>
        {[
          {
            icon: 'clock' as IconName,
            title: 'Buffer time',
            text: `${buffer} between clients`,
            onPress: () => setAction('buffer'),
          },
          {
            icon: 'calendar' as IconName,
            title: 'Time off & exceptions',
            text: 'Vacations and holidays',
            onPress: () => setAction('timeoff'),
          },
        ].map((row, index) => (
          <Pressable
            key={row.title}
            onPress={row.onPress}
            style={[styles.setting, index > 0 && styles.settingBorder]}
          >
            <View style={styles.settingIcon}>
              <Icon name={row.icon} size={18} color={colors.violet} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>{row.title}</Text>
              <Text style={styles.settingText}>{row.text}</Text>
            </View>
            <Icon name="chevron" size={15} color={colors.navInactive} />
          </Pressable>
        ))}
      </View>

      <Button
        label="Save changes"
        wide
        style={{ marginTop: 16 }}
        onPress={saveAll}
      />

      <Sheet
        visible={action !== null}
        onClose={() => setAction(null)}
        maxHeight="80%"
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.sheetTitle}>
            {action === 'shift'
              ? 'Add break or second shift'
              : action === 'buffer'
                ? 'Buffer time'
                : action === 'timeoff'
                  ? 'Time off & exceptions'
                  : 'Edit working hours'}
          </Text>
          <Text style={styles.sheetSub}>
            {action === 'buffer'
              ? 'Give yourself breathing room between appointments.'
              : action === 'timeoff'
                ? 'Block days off so clients cannot book them.'
                : 'Adjust the hours clients can book.'}
          </Text>

          {action === 'hours' || action === 'shift' ? (
            <>
              <Text style={styles.label}>DAY</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, paddingVertical: 4 }}
              >
                {DAYS.map((day, index) => (
                  <Pressable
                    key={day}
                    onPress={() => setActiveDay(index)}
                    style={[styles.chip, activeDay === index && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        activeDay === index && { color: colors.white },
                      ]}
                    >
                      {day.slice(0, 3)}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="START" value={start} onChangeText={setStart} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="END" value={end} onChangeText={setEnd} />
                </View>
              </View>
            </>
          ) : null}

          {action === 'buffer' ? (
            <View style={styles.chipRow}>
              {BUFFERS.map((option) => (
                <Pressable
                  key={option}
                  onPress={() => setBuffer(option)}
                  style={[styles.chip, buffer === option && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, buffer === option && { color: colors.white }]}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {action === 'timeoff' ? (
            <View style={{ gap: 10 }}>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="START DATE" value={start} onChangeText={setStart} />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="END DATE" value={end} onChangeText={setEnd} />
                </View>
              </View>
              <Field
                label="REASON"
                placeholder="Vacation, holiday…"
                value={reason}
                onChangeText={setReason}
              />
            </View>
          ) : null}

          <View style={styles.sheetActions}>
            <Button
              label="Cancel"
              variant="soft"
              small
              style={{ flex: 1 }}
              onPress={() => setAction(null)}
            />
            <Button label="Save" small style={{ flex: 1 }} onPress={save} />
          </View>
        </ScrollView>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  subtitle: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, marginBottom: 14 },
  schedule: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden' },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  dayRowOff: { backgroundColor: '#FAFAFC' },
  dayName: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink, width: 62 },
  timeRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeBtn: { fontFamily: fonts.semibold, fontSize: 10, color: colors.violet },
  dash: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted },
  closed: { flex: 1, fontFamily: fonts.medium, fontSize: 9, color: colors.muted },
  more: { fontFamily: fonts.bold, fontSize: 11, color: colors.muted },
  settings: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    marginTop: 14,
    overflow: 'hidden',
  },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13 },
  settingBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.violetSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  settingText: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 3 },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 21, color: colors.ink },
  sheetSub: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, color: colors.muted, marginTop: 6, marginBottom: 16 },
  label: { fontFamily: fonts.extrabold, fontSize: 9, letterSpacing: 0.4, color: colors.muted, marginTop: 4, marginBottom: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: { backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill },
  chipActive: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  formRow: { flexDirection: 'row', gap: 9, marginTop: 12 },
  sheetActions: { flexDirection: 'row', gap: 9, marginTop: 20 },
})
