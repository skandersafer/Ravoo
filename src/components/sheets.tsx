import * as ImagePicker from 'expo-image-picker'
import { useEffect, useState } from 'react'
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { signInWithEmail, signInWithGoogle, signUpWithEmail } from '../lib/auth'
import { agendaHours, statusFlow, statusSteps } from '../lib/demo'
import { todayIndex, weekDays } from '../lib/dates'
import { useStore } from '../lib/store'
import { colors, fonts, radius, softShadow } from '../lib/theme'
import type { Appt, ClientData, PortfolioItem, Service } from '../lib/types'
import {
  Avatar,
  Button,
  Field,
  Icon,
  Segmented,
  Sheet,
  StatusBadge,
  Toggle,
} from './ui'

/* -------------------------------------------------------------------------- */
/*  Login                                                                     */
/* -------------------------------------------------------------------------- */

export function LoginSheet() {
  const { loginOpen, closeLogin, completeLogin, showToast } = useStore()
  const [isSignUp, setIsSignUp] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'client' | 'pro'>('client')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  useEffect(() => {
    if (loginOpen) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setErrorMsg(null)
      setInfoMsg(null)
      setLoading(false)
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [loginOpen])

  const valid =
    /\S+@\S+\.\S+/.test(email) &&
    password.length >= 6 &&
    (!isSignUp || fullName.trim().length > 0)

  const submit = async () => {
    if (!valid || loading) return
    setLoading(true)
    setErrorMsg(null)
    setInfoMsg(null)

    if (isSignUp) {
      const result = await signUpWithEmail(email.trim(), password, fullName.trim(), role)
      setLoading(false)
      if (result.error) setErrorMsg(result.error)
      else if (result.emailConfirmationRequired)
        setInfoMsg('Verification email sent. Check your inbox to confirm your account.')
      else if (result.user) completeLogin(result.user)
    } else {
      const result = await signInWithEmail(email.trim(), password)
      setLoading(false)
      if (result.error) setErrorMsg(result.error)
      else if (result.user) completeLogin(result.user)
    }
  }

  const google = async () => {
    setErrorMsg(null)
    const { error } = await signInWithGoogle()
    if (error) setErrorMsg(error)
  }

  return (
    <Sheet visible={loginOpen} onClose={closeLogin}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.loginTabs}>
          <Button
            label="Sign in"
            variant={!isSignUp ? 'primary' : 'soft'}
            small
            wide
            style={{ flex: 1 }}
            onPress={() => {
              setIsSignUp(false)
              setErrorMsg(null)
            }}
          />
          <Button
            label="Create account"
            variant={isSignUp ? 'primary' : 'soft'}
            small
            wide
            style={{ flex: 1 }}
            onPress={() => {
              setIsSignUp(true)
              setErrorMsg(null)
            }}
          />
        </View>

        <Text style={styles.sheetTitle}>{isSignUp ? 'Create account' : 'Welcome back'}</Text>
        <Text style={styles.sheetSub}>
          {isSignUp
            ? 'Sign up to book appointments, manage your business, and more.'
            : 'Sign in with your email and password to continue.'}
        </Text>

        {errorMsg ? <Banner tone="error" text={errorMsg} /> : null}
        {infoMsg ? <Banner tone="info" text={infoMsg} /> : null}

        {isSignUp ? (
          <>
            <View style={{ marginBottom: 10 }}>
              <Field
                label="FULL NAME"
                placeholder="Leila Ben Salem"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />
            </View>
            <View style={styles.roleRow}>
              <Button
                label="I'm a client"
                variant={role === 'client' ? 'primary' : 'soft'}
                small
                wide
                style={{ flex: 1 }}
                onPress={() => setRole('client')}
              />
              <Button
                label="I'm a professional"
                variant={role === 'pro' ? 'primary' : 'soft'}
                small
                wide
                style={{ flex: 1 }}
                onPress={() => setRole('pro')}
              />
            </View>
          </>
        ) : null}

        <View style={{ marginBottom: 10 }}>
          <Field
            label="EMAIL"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
        </View>
        <Field
          label="PASSWORD"
          placeholder="6+ characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          onSubmitEditing={submit}
        />

        <Button
          label={loading ? 'Connecting…' : isSignUp ? 'Create account' : 'Sign in'}
          wide
          loading={loading}
          disabled={!valid}
          style={{ marginTop: 16 }}
          onPress={submit}
        />

        <View style={styles.orRow}>
          <View style={styles.orLine} />
          <Text style={styles.orText}>or</Text>
          <View style={styles.orLine} />
        </View>

        <Button label="Continue with Google" icon="google" variant="soft" wide onPress={google} />

        <Pressable
          onPress={() => {
            completeLogin({
              id: 'demo-user',
              email: 'leila@example.com',
              fullName: 'Leila Ben Salem',
              role,
            })
            showToast('Signed in to the demo account')
          }}
          style={{ paddingTop: 16 }}
        >
          <Text style={styles.demoText}>Explore the demo without an account</Text>
        </Pressable>
        <Pressable onPress={closeLogin} style={{ paddingTop: 12, alignItems: 'center' }}>
          <Text style={styles.maybe}>Maybe later</Text>
        </Pressable>
        <View style={{ height: 12 }} />
      </ScrollView>
    </Sheet>
  )
}

function Banner({ tone, text }: { tone: 'error' | 'info'; text: string }) {
  const palette =
    tone === 'error'
      ? { bg: colors.redSoft, fg: colors.red }
      : { bg: colors.mintSoft, fg: colors.mintInk }
  return (
    <View style={[styles.banner, { backgroundColor: palette.bg }]}>
      <Text style={[styles.bannerText, { color: palette.fg }]}>{text}</Text>
    </View>
  )
}

/* -------------------------------------------------------------------------- */
/*  Services & prices                                                         */
/* -------------------------------------------------------------------------- */

export function ServicePricingSheet({
  visible,
  onClose,
}: {
  visible: boolean
  onClose: () => void
}) {
  const { services, publishServices } = useStore()
  const [draft, setDraft] = useState<Service[]>(services)

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraft(services)
    }
  }, [visible, services])

  const update = (index: number, key: keyof Service, value: string) =>
    setDraft((prev) =>
      prev.map((service, i) =>
        i === index
          ? { ...service, [key]: key === 'price' ? Number(value) || 0 : value }
          : service,
      ),
    )

  return (
    <Sheet visible={visible} onClose={onClose} maxHeight="88%">
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.sheetTitle}>Services & prices</Text>
        <Text style={styles.sheetSub}>
          These prices appear on your public profile and booking page.
        </Text>

        {draft.map((service, index) => (
          <View key={`${index}-${service.id ?? ''}`} style={styles.serviceEditRow}>
            <TextInput
              value={service.name}
              onChangeText={(value) => update(index, 'name', value)}
              style={[styles.editInput, { flex: 1.4 }]}
              placeholder="Service"
              placeholderTextColor={colors.navInactive}
            />
            <TextInput
              value={service.duration}
              onChangeText={(value) => update(index, 'duration', value)}
              style={[styles.editInput, { flex: 0.8 }]}
              placeholder="45 min"
              placeholderTextColor={colors.navInactive}
            />
            <TextInput
              value={String(service.price)}
              onChangeText={(value) => update(index, 'price', value)}
              keyboardType="number-pad"
              style={[styles.editInput, { flex: 0.6 }]}
            />
            <Pressable onPress={() => setDraft((prev) => prev.filter((_, n) => n !== index))}>
              <Icon name="trash" size={17} color={colors.coral} />
            </Pressable>
          </View>
        ))}

        <Button
          label="Add service"
          icon="plus"
          variant="soft"
          wide
          style={{ marginTop: 12 }}
          onPress={() =>
            setDraft((prev) => [...prev, { name: 'New service', duration: '30 min', price: 30 }])
          }
        />

        <View style={styles.sheetActions}>
          <Button label="Cancel" variant="soft" small style={{ flex: 1 }} onPress={onClose} />
          <Button
            label="Publish prices"
            small
            style={{ flex: 1 }}
            onPress={async () => {
              await publishServices(draft)
              onClose()
            }}
          />
        </View>
      </ScrollView>
    </Sheet>
  )
}

/* -------------------------------------------------------------------------- */
/*  Pro: appointment detail                                                   */
/* -------------------------------------------------------------------------- */

export function ApptSheet({
  appt,
  onClose,
  onEdit,
}: {
  appt: Appt | null
  onClose: () => void
  onEdit: (appt: Appt) => void
}) {
  const { upsertAppt, showToast } = useStore()
  if (!appt) return null

  const block = appt.kind === 'block'
  const open = !['Done', 'No-show', 'Cancelled'].includes(appt.status)
  const next = statusFlow[appt.status]
  const stepIndex = statusSteps.indexOf(
    appt.status as (typeof statusSteps)[number],
  )

  const update = (nextAppt: Appt, message: string) => {
    upsertAppt(nextAppt)
    showToast(message)
    if (['Cancelled', 'Done', 'No-show'].includes(nextAppt.status)) onClose()
  }

  return (
    <Sheet visible={Boolean(appt)} onClose={onClose} maxHeight="90%">
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.apptHead}>
          <Avatar name={block ? '–' : appt.client} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={styles.apptTitle}>{block ? 'Blocked time' : appt.client}</Text>
            <Text style={styles.apptService}>{appt.service}</Text>
          </View>
          <StatusBadge status={appt.status} />
        </View>

        <View style={styles.facts}>
          {[
            ['DAY', appt.day],
            ['TIME', appt.time],
            ['PRICE', block ? '–' : `${appt.price} DT`],
          ].map(([label, value]) => (
            <View key={label} style={styles.fact}>
              <Text style={styles.factLabel}>{label}</Text>
              <Text style={styles.factValue}>{value}</Text>
            </View>
          ))}
        </View>

        {appt.note ? (
          <View style={styles.note}>
            <Text style={styles.noteTitle}>Private note</Text>
            <Text style={styles.noteText}>{appt.note}</Text>
          </View>
        ) : null}

        {!block ? (
          <View style={styles.steps}>
            {statusSteps.map((step, index) => (
              <View key={step} style={styles.step}>
                <View style={[styles.stepDot, stepIndex >= index && styles.stepDotDone]} />
                <Text style={[styles.stepLabel, stepIndex >= index && styles.stepLabelDone]}>
                  {step}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {open && next && !block ? (
          <Button
            label={next[1]}
            wide
            onPress={() => update({ ...appt, status: next[0] }, `${appt.client} · ${next[0]}`)}
          />
        ) : null}

        {open ? (
          <View style={styles.sheetActions}>
            <Button
              label="Reschedule"
              variant="soft"
              small
              style={{ flex: 1 }}
              onPress={() => onEdit(appt)}
            />
            {!block && appt.status !== 'Pending' ? (
              <Button
                label="No-show"
                variant="soft"
                small
                style={{ flex: 1 }}
                onPress={() => update({ ...appt, status: 'No-show' }, 'Marked as no-show')}
              />
            ) : null}
            <Button
              label={block ? 'Unblock' : appt.status === 'Pending' ? 'Decline' : 'Cancel'}
              variant="danger"
              small
              style={{ flex: 1 }}
              onPress={() =>
                update(
                  { ...appt, status: 'Cancelled' },
                  block
                    ? 'Slot unblocked'
                    : appt.status === 'Pending'
                      ? 'Request declined'
                      : 'Booking cancelled',
                )
              }
            />
          </View>
        ) : (
          <Button label="Close" variant="soft" wide onPress={onClose} />
        )}
      </ScrollView>
    </Sheet>
  )
}

/* -------------------------------------------------------------------------- */
/*  Pro: create booking or block                                              */
/* -------------------------------------------------------------------------- */

export function ProBookingSheet({
  visible,
  mode,
  initial,
  presetClient,
  onClose,
}: {
  visible: boolean
  mode: 'booking' | 'block'
  initial?: Appt | null
  presetClient?: string
  onClose: () => void
}) {
  const { services, upsertAppt, clientNotes, showToast } = useStore()
  const first = services[0]
  const [client, setClient] = useState('')
  const [service, setService] = useState(first?.name ?? '')
  const [day, setDay] = useState(weekDays[todayIndex] ?? weekDays[0])
  const [time, setTime] = useState('14:00')
  const [price, setPrice] = useState(first ? String(first.price) : '')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!visible) return
    /* eslint-disable react-hooks/set-state-in-effect */
    setClient(
      initial?.client && initial.kind !== 'block'
        ? initial.client
        : presetClient ?? '',
    )
    setService(initial?.service ?? first?.name ?? '')
    setDay(initial?.day ?? weekDays[todayIndex] ?? weekDays[0])
    setTime(initial?.time ?? '14:00')
    setPrice(String(initial?.price ?? first?.price ?? 0))
    setNote(initial?.note ?? '')
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [visible, initial, presetClient, first?.name, first?.price])

  const save = () => {
    const isBlock = mode === 'block'
    if (!isBlock && !client.trim()) {
      showToast('Add a client name first')
      return
    }
    upsertAppt({
      id: initial?.id ?? Date.now(),
      client: isBlock ? 'Blocked' : client.trim(),
      service: isBlock ? service || 'Personal time' : service,
      day,
      time,
      price: isBlock ? 0 : Number(price) || 0,
      status: 'Confirmed',
      kind: isBlock ? 'block' : undefined,
      note: note.trim() || undefined,
    })
    showToast(isBlock ? 'Time blocked' : 'Booking saved to agenda')
    onClose()
  }

  const clientSuggestions = Object.keys(clientNotes)

  return (
    <Sheet visible={visible} onClose={onClose} maxHeight="90%">
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.sheetTitle}>
          {mode === 'block' ? 'Block time' : initial ? 'Edit appointment' : 'New booking'}
        </Text>
        <Text style={styles.sheetSub}>
          {mode === 'block'
            ? 'Reserve a slot for a break, errand, or personal time.'
            : 'Add a client directly to your agenda.'}
        </Text>

        {mode === 'booking' ? (
          <>
            <Field label="CLIENT" placeholder="Client name" value={client} onChangeText={setClient} />
            {clientSuggestions.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {clientSuggestions.map((name) => (
                    <Pressable
                      key={name}
                      onPress={() => setClient(name)}
                      style={styles.suggestion}
                    >
                      <Text style={styles.suggestionText}>{name}</Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            ) : null}
          </>
        ) : null}

        <Text style={styles.label}>SERVICE</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(mode === 'block'
              ? ['Personal time', 'Lunch break', 'Errand']
              : services.map((item) => item.name)
            ).map((name) => (
              <Pressable
                key={name}
                onPress={() => {
                  setService(name)
                  const match = services.find((item) => item.name === name)
                  if (match) setPrice(String(match.price))
                }}
                style={[styles.option, service === name && styles.optionActive]}
              >
                <Text style={[styles.optionText, service === name && styles.optionTextActive]}>
                  {name}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <Text style={styles.label}>DAY</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {weekDays.map((item) => (
              <Pressable
                key={item}
                onPress={() => setDay(item)}
                style={[styles.option, day === item && styles.optionActive]}
              >
                <Text style={[styles.optionText, day === item && styles.optionTextActive]}>
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <View style={styles.formRow}>
          <View style={{ flex: 1 }}>
            <Field
              label="TIME (24H)"
              placeholder="14:00"
              value={time}
              onChangeText={setTime}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          {mode === 'booking' ? (
            <View style={{ flex: 1 }}>
              <Field
                label="PRICE (DT)"
                value={price}
                onChangeText={setPrice}
                keyboardType="number-pad"
              />
            </View>
          ) : null}
        </View>

        <View style={{ marginTop: 10 }}>
          <Field
            label="PRIVATE NOTE"
            placeholder="Allergies, preferences…"
            value={note}
            onChangeText={setNote}
            multiline
            style={{ minHeight: 70, textAlignVertical: 'top' }}
          />
        </View>

        <View style={styles.sheetActions}>
          <Button label="Cancel" variant="soft" small style={{ flex: 1 }} onPress={onClose} />
          <Button label="Save" small style={{ flex: 1 }} onPress={save} />
        </View>
      </ScrollView>
    </Sheet>
  )
}

/* -------------------------------------------------------------------------- */
/*  Client: settings editor                                                   */
/* -------------------------------------------------------------------------- */

const SETTINGS_TABS = ['Profile', 'Places', 'Payment', 'Garage', 'Preferences']

export function ClientSettingsSheet({
  visible,
  onClose,
  initialTab = 'Profile',
}: {
  visible: boolean
  onClose: () => void
  initialTab?: string
}) {
  const { clientData, saveClientData, showToast } = useStore()
  const [tab, setTab] = useState(initialTab)
  const [draft, setDraft] = useState<ClientData>(clientData)

  useEffect(() => {
    if (visible) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setDraft(clientData)
      setTab(initialTab)
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, clientData])

  const patch = (next: Partial<ClientData>) => setDraft((prev) => ({ ...prev, ...next }))

  const save = () => {
    saveClientData(draft)
    showToast('Profile updated')
    onClose()
  }

  return (
    <Sheet visible={visible} onClose={onClose} maxHeight="92%">
      <Text style={styles.sheetTitle}>Your details</Text>
      <Text style={styles.sheetSub}>Everything here is saved on this device.</Text>
      <Segmented options={SETTINGS_TABS} value={tab} onChange={setTab} />
      <ScrollView
        style={{ marginTop: 14 }}
        contentContainerStyle={{ paddingBottom: 10 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'Profile' ? (
          <View style={{ gap: 10 }}>
            <Field label="FULL NAME" value={draft.name} onChangeText={(name) => patch({ name })} />
            <Field
              label="PHONE"
              value={draft.phone}
              onChangeText={(phone) => patch({ phone })}
              keyboardType="phone-pad"
            />
            <Field
              label="EMAIL"
              value={draft.email}
              onChangeText={(email) => patch({ email })}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>
        ) : null}

        {tab === 'Places' ? (
          <View style={{ gap: 10 }}>
            {draft.addresses.map((address, index) => (
              <View key={index} style={styles.savedItem}>
                <View style={styles.savedHead}>
                  <Text style={styles.savedTitle}>{address.label || 'Address'}</Text>
                  <Pressable
                    onPress={() =>
                      patch({ addresses: draft.addresses.filter((_, i) => i !== index) })
                    }
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                </View>
                <Field
                  label="LABEL"
                  value={address.label}
                  onChangeText={(label) =>
                    patch({
                      addresses: draft.addresses.map((item, i) =>
                        i === index ? { ...item, label } : item,
                      ),
                    })
                  }
                />
                <Field
                  label="ADDRESS"
                  value={address.address}
                  onChangeText={(value) =>
                    patch({
                      addresses: draft.addresses.map((item, i) =>
                        i === index ? { ...item, address: value } : item,
                      ),
                    })
                  }
                />
                <Field
                  label="NOTE"
                  value={address.note}
                  onChangeText={(note) =>
                    patch({
                      addresses: draft.addresses.map((item, i) =>
                        i === index ? { ...item, note } : item,
                      ),
                    })
                  }
                />
              </View>
            ))}
            <Button
              label="Add address"
              icon="plus"
              variant="soft"
              onPress={() =>
                patch({
                  addresses: [...draft.addresses, { label: 'Other', address: '', note: '' }],
                })
              }
            />
          </View>
        ) : null}

        {tab === 'Payment' ? (
          <View style={{ gap: 10 }}>
            {draft.payments.map((payment, index) => (
              <View key={index} style={[styles.savedItem, { borderLeftWidth: 3, borderLeftColor: colors.violet }]}>
                <View style={styles.savedHead}>
                  <Text style={styles.savedTitle}>
                    {payment.brand} ···· {payment.last4}
                  </Text>
                  <Pressable
                    onPress={() =>
                      patch({ payments: draft.payments.filter((_, i) => i !== index) })
                    }
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                </View>
                <Text style={styles.savedMeta}>Expires {payment.expiry}</Text>
              </View>
            ))}
            {draft.payments.length === 0 ? (
              <Text style={styles.savedMeta}>No saved cards yet.</Text>
            ) : null}
            <Button
              label="Add payment method"
              icon="plus"
              variant="soft"
              onPress={() =>
                patch({
                  payments: [...draft.payments, { brand: 'Visa', last4: '0000', expiry: '12/29' }],
                })
              }
            />
          </View>
        ) : null}

        {tab === 'Garage' ? (
          <View style={{ gap: 10 }}>
            {draft.garage.map((vehicle, index) => (
              <View
                key={index}
                style={[styles.savedItem, { borderLeftWidth: 3, borderLeftColor: colors.mint }]}
              >
                <View style={styles.savedHead}>
                  <Text style={styles.savedTitle}>
                    {vehicle.brand} {vehicle.model}
                  </Text>
                  <Pressable
                    onPress={() => patch({ garage: draft.garage.filter((_, i) => i !== index) })}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                </View>
                <View style={styles.formRow}>
                  <Field
                    label="PLATE"
                    value={vehicle.plate}
                    onChangeText={(plate) =>
                      patch({
                        garage: draft.garage.map((item, i) =>
                          i === index ? { ...item, plate } : item,
                        ),
                      })
                    }
                  />
                  <Field
                    label="YEAR"
                    value={vehicle.year}
                    onChangeText={(year) =>
                      patch({
                        garage: draft.garage.map((item, i) =>
                          i === index ? { ...item, year } : item,
                        ),
                      })
                    }
                  />
                </View>
              </View>
            ))}
            <Button
              label="Add vehicle"
              icon="plus"
              variant="soft"
              onPress={() =>
                patch({
                  garage: [
                    ...draft.garage,
                    { brand: 'Peugeot', model: '208', plate: '', year: '2024' },
                  ],
                })
              }
            />
          </View>
        ) : null}

        {tab === 'Preferences' ? (
          <View style={{ gap: 8 }}>
            <Toggle
              label="Appointment reminders"
              description="A reminder the day before your booking."
              value={draft.notifications.reminders}
              onChange={(reminders) =>
                patch({ notifications: { ...draft.notifications, reminders } })
              }
            />
            <Toggle
              label="New work from pros"
              description="Updates when your favourite pros post."
              value={draft.notifications.newWork}
              onChange={(newWork) => patch({ notifications: { ...draft.notifications, newWork } })}
            />
            <Toggle
              label="Offers & promotions"
              description="Occasional deals near you."
              value={draft.notifications.promotions}
              onChange={(promotions) =>
                patch({ notifications: { ...draft.notifications, promotions } })
              }
            />
            <Text style={[styles.label, { marginTop: 12 }]}>LANGUAGE</Text>
            <View style={styles.languageGrid}>
              {['EN', 'FR', 'AR'].map((language) => (
                <Pressable
                  key={language}
                  onPress={() => patch({ language })}
                  style={[
                    styles.language,
                    draft.language === language && styles.languageActive,
                  ]}
                >
                  <Text style={styles.languageText}>{language}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.sheetActions}>
        <Button label="Close" variant="soft" small style={{ flex: 1 }} onPress={onClose} />
        <Button label="Save changes" small style={{ flex: 1 }} onPress={save} />
      </View>
    </Sheet>
  )
}

/* -------------------------------------------------------------------------- */
/*  Pro: portfolio editor                                                     */
/* -------------------------------------------------------------------------- */

export function PortfolioEditorSheet({
  item,
  visible,
  onClose,
  onDelete,
}: {
  item: PortfolioItem | null
  visible: boolean
  onClose: () => void
  onDelete?: () => void
}) {
  const { portfolio, services, savePortfolio, showToast } = useStore()
  const isNew = !item
  const [draft, setDraft] = useState<PortfolioItem | null>(item)
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    if (!visible) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(item)
  }, [visible, item])

  const current = draft ?? item

  const pickImage = async () => {
    if (picking) return
    setPicking(true)
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (!permission.granted) {
          showToast('Photo access is needed to add portfolio images')
          return
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.5,
        base64: true,
      })
      if (result.canceled || !result.assets?.[0]) return
      const asset = result.assets[0]
      const uri = asset.base64
        ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
        : asset.uri
      setDraft((prev) =>
        prev
          ? { ...prev, image: uri, images: [uri, ...prev.images.filter((image) => image !== prev.image)] }
          : prev,
      )
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open your photos')
    } finally {
      setPicking(false)
    }
  }

  const startNew = (): PortfolioItem => ({
    id: 'new',
    image: portfolio[0]?.image ?? '',
    images: [],
    caption: '',
    album: services[0]?.name ?? 'Work',
    service: services[0]?.name ?? '',
    price: services[0]?.price ?? 0,
    views: 0,
    saves: 0,
    bookings: 0,
  })

  const working = current ?? (isNew ? startNew() : null)

  const save = () => {
    if (!working || !working.image) {
      showToast('Add a photo first')
      return
    }
    const next = portfolio.some((entry) => entry.id === working.id)
      ? portfolio.map((entry) => (entry.id === working.id ? working : entry))
      : [working, ...portfolio]
    savePortfolio(next)
    showToast(isNew ? 'Work added to your portfolio' : 'Portfolio updated')
    onClose()
  }

  if (!working) return null

  return (
    <Sheet visible={visible} onClose={onClose} maxHeight="94%">
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.editorHead}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetTitle}>{isNew ? 'Add work' : 'Edit work'}</Text>
            <Text style={styles.sheetSub}>Show clients the detail behind your craft.</Text>
          </View>
          <Pressable onPress={onClose}>
            <Text style={styles.removeText}>Close</Text>
          </Pressable>
        </View>

        <Pressable onPress={pickImage} style={styles.uploader}>
          {working.image ? <Image source={{ uri: working.image }} style={styles.uploaderImage} /> : null}
          <View style={styles.uploadPill}>
            <Icon name="camera" size={15} color={colors.ink} />
            <Text style={styles.uploadText}>{working.image ? 'Change photo' : 'Add photo'}</Text>
          </View>
        </Pressable>

        <View style={styles.performance}>
          {[
            ['VIEWS', working.views],
            ['SAVES', working.saves],
            ['BOOKINGS', working.bookings],
          ].map(([label, value]) => (
            <View key={String(label)} style={styles.performanceItem}>
              <Text style={styles.performanceValue}>{value}</Text>
              <Text style={styles.performanceLabel}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 10 }}>
          <Field
            label="CAPTION"
            value={working.caption}
            onChangeText={(caption) => setDraft({ ...working, caption })}
            multiline
            style={{ minHeight: 68, textAlignVertical: 'top' }}
          />
          <Field
            label="ALBUM"
            value={working.album}
            onChangeText={(album) => setDraft({ ...working, album })}
          />
          <View style={styles.formRow}>
            <View style={{ flex: 1 }}>
              <Field
                label="SERVICE"
                value={working.service}
                onChangeText={(service) => setDraft({ ...working, service })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="PRICE (DT)"
                value={String(working.price)}
                keyboardType="number-pad"
                onChangeText={(price) => setDraft({ ...working, price: Number(price) || 0 })}
              />
            </View>
          </View>
        </View>

        <View style={styles.sheetActions}>
          {onDelete ? (
            <Button
              label="Delete"
              variant="danger"
              small
              style={{ flex: 1 }}
              onPress={() => {
                onDelete()
                onClose()
              }}
            />
          ) : null}
          <Button label="Cancel" variant="soft" small style={{ flex: 1 }} onPress={onClose} />
          <Button label={isNew ? 'Add work' : 'Save work'} small style={{ flex: 1 }} onPress={save} />
        </View>
      </ScrollView>
    </Sheet>
  )
}

/* -------------------------------------------------------------------------- */
/*  Pro: quick availability editor for a service                              */
/* -------------------------------------------------------------------------- */

export function QuickHoursSheet({
  visible,
  onClose,
}: {
  visible: boolean
  onClose: () => void
}) {
  const { showToast } = useStore()
  const [open, setOpen] = useState(true)
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight="60%">
      <Text style={styles.sheetTitle}>Working hours</Text>
      <Text style={styles.sheetSub}>Set the hours clients can book on your agenda.</Text>
      <View style={{ gap: 8 }}>
        <Toggle label="Accept online bookings" description="Clients can book instantly." value={open} onChange={setOpen} />
      </View>
      <View style={styles.hoursGrid}>
        {agendaHours.map((hour) => (
          <View key={hour} style={styles.hourChip}>
            <Text style={styles.hourText}>{hour}:00</Text>
          </View>
        ))}
      </View>
      <Button
        label="Save hours"
        wide
        style={{ marginTop: 14 }}
        onPress={() => {
          showToast('Working hours saved')
          onClose()
        }}
      />
    </Sheet>
  )
}

const styles = StyleSheet.create({
  loginTabs: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 22, letterSpacing: -0.5, color: colors.ink },
  sheetSub: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 16, color: colors.muted, marginTop: 6, marginBottom: 16 },
  banner: { borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, marginBottom: 10 },
  bannerText: { fontFamily: fonts.semibold, fontSize: 11 },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 14 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.line },
  orText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  demoText: { fontFamily: fonts.bold, fontSize: 11, color: colors.violet, textAlign: 'center' },
  maybe: { fontFamily: fonts.semibold, fontSize: 10, color: colors.muted },
  serviceEditRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  editInput: { height: 42, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 10, paddingHorizontal: 9, fontFamily: fonts.medium, fontSize: 10, color: colors.ink, outlineStyle: 'none' as never },
  sheetActions: { flexDirection: 'row', gap: 9, marginTop: 16 },
  apptHead: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  apptTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.ink },
  apptService: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 3 },
  facts: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: 14, paddingVertical: 12, marginBottom: 12 },
  fact: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.line },
  factLabel: { fontFamily: fonts.bold, fontSize: 7, color: colors.muted, letterSpacing: 0.5 },
  factValue: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink, marginTop: 4 },
  note: { backgroundColor: '#FFF8E8', borderRadius: 12, padding: 11, marginBottom: 12 },
  noteTitle: { fontFamily: fonts.bold, fontSize: 9, color: colors.ink },
  noteText: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted, marginTop: 4 },
  steps: { flexDirection: 'row', marginBottom: 16, marginTop: 4 },
  step: { flex: 1, alignItems: 'center', gap: 5 },
  stepDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.white },
  stepDotDone: { backgroundColor: colors.violet, borderColor: colors.violet },
  stepLabel: { fontFamily: fonts.medium, fontSize: 7, color: colors.muted },
  stepLabelDone: { fontFamily: fonts.bold, color: colors.ink },
  label: { fontFamily: fonts.extrabold, fontSize: 8, letterSpacing: 0.3, color: colors.muted, marginTop: 14 },
  option: { backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill },
  optionActive: { backgroundColor: colors.ink },
  optionText: { fontFamily: fonts.bold, fontSize: 10, color: colors.ink },
  optionTextActive: { color: colors.white },
  suggestion: { backgroundColor: colors.violetSoft, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill },
  suggestionText: { fontFamily: fonts.bold, fontSize: 9, color: colors.violet },
  formRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  savedItem: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 15, padding: 12, gap: 8 },
  savedHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  savedTitle: { fontFamily: fonts.bold, fontSize: 11, color: colors.ink },
  savedMeta: { fontFamily: fonts.regular, fontSize: 9, color: colors.muted },
  removeText: { fontFamily: fonts.bold, fontSize: 8, color: colors.coral },
  languageGrid: { flexDirection: 'row', gap: 8 },
  language: { flex: 1, height: 70, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  languageActive: { borderColor: colors.violet, backgroundColor: colors.violetSoft },
  languageText: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.ink },
  editorHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12 },
  uploader: { height: 230, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  uploaderImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' },
  uploadPill: { position: 'absolute', bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill },
  uploadText: { fontFamily: fonts.extrabold, fontSize: 9, color: colors.ink },
  performance: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: 14, paddingVertical: 12, marginVertical: 10 },
  performanceItem: { flex: 1, alignItems: 'center', borderRightWidth: 1, borderRightColor: colors.line },
  performanceValue: { fontFamily: fonts.extrabold, fontSize: 13, color: colors.ink },
  performanceLabel: { fontFamily: fonts.bold, fontSize: 7, color: colors.muted, marginTop: 3 },
  hoursGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  hourChip: { backgroundColor: colors.white, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, ...softShadow },
  hourText: { fontFamily: fonts.bold, fontSize: 9, color: colors.ink },
})
