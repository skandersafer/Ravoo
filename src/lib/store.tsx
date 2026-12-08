import { useRouter } from 'expo-router'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import {
  SAMI_PRO_ID,
  addExpense as createExpenseRow,
  createAppointment,
  createPayout,
  createPortfolioItem,
  createReview,
  deleteExpense,
  deletePortfolioItem,
  fetchAppointments,
  fetchClientNotes,
  fetchClients,
  fetchExpenses,
  fetchPayouts,
  fetchPortfolio,
  fetchProProfile,
  fetchPros,
  fetchReviews,
  fetchServices,
  fetchWorkingHours,
  isUuid,
  saveClientNote,
  saveServicesToDb,
  saveWorkingHours,
  setProPaused,
  subscribeToAppointments,
  updateAppointment,
  updatePortfolioItem,
  updateProProfile,
} from './api'
import { getCurrentUser, signOutUser } from './auth'
import { todayLabel } from './dates'
import { ROUTES, PRO_TAB_SCREENS, TAB_SCREENS } from './nav'
import { supabase } from './supabase'
import { KEYS, read, readFlag, write, writeFlag } from './storage'
import type {
  Appt,
  AuthUser,
  ClientData,
  ClientNote,
  ClientRecord,
  Expense,
  Identity,
  Payout,
  PortfolioItem,
  Pro,
  Review,
  Role,
  Screen,
  Service,
  WorkingHours,
} from './types'

const emptyClientData: ClientData = {
  name: '',
  phone: '',
  email: '',
  addresses: [],
  payments: [],
  garage: [],
  notifications: { reminders: true, newWork: true, promotions: false },
  language: 'EN',
}

const emptyIdentity: Identity = {
  name: '',
  shop: '',
  phone: '',
  location: '',
  bio: '',
  avatar: '',
}

const identityFromPro = (pro: Pro): Identity => ({
  name: pro.owner_name || pro.business_name || '',
  shop: pro.business_name || '',
  phone: pro.phone || '',
  location: pro.address || pro.city || '',
  bio: pro.bio || '',
  avatar: pro.avatar_url || '',
})

type BookingInput = {
  service: string
  price: number
  time: string
  addons: { label: string; price: number }[]
  day?: string
  note?: string
  proId?: string
  serviceId?: string
}

type Store = {
  hydrated: boolean
  role: Role
  onboarded: boolean
  authenticated: boolean
  currentUser: AuthUser | null
  hasPro: boolean
  services: Service[]
  appts: Appt[]
  pros: Pro[]
  /** The signed-in pro's own live record, when one exists. */
  pro: Pro | null
  reviews: Review[]
  paused: boolean
  portfolio: PortfolioItem[]
  workingHours: WorkingHours[]
  clients: ClientRecord[]
  clientData: ClientData
  identity: Identity
  expenses: Expense[]
  payouts: Payout[]
  clientNotes: Record<string, string>
  lastBooking: Appt | null
  loginOpen: boolean
  pendingRoute: Screen | null
  toast: string | null
  go: (screen: Screen) => void
  requestAuth: (screen: Screen) => void
  completeOnboarding: (role: Role) => void
  completeProOnboarding: () => void
  selectRole: (role: Role) => void
  switchRole: (role: Role) => void
  openLogin: (pending?: Screen | null) => void
  closeLogin: () => void
  completeLogin: (user?: AuthUser | null) => void
  logout: () => Promise<void>
  book: (input: BookingInput) => Promise<Appt>
  upsertAppt: (appt: Appt) => void
  publishServices: (next: Service[]) => Promise<void>
  setPaused: (value: boolean) => void
  savePortfolio: (items: PortfolioItem[]) => void
  saveHours: (hours: WorkingHours[]) => Promise<boolean>
  saveClientData: (next: ClientData) => void
  saveIdentity: (next: Identity) => void
  saveNotes: (next: Record<string, string>) => void
  addExpense: (expense: Expense) => void
  removeExpense: (index: number) => void
  addPayout: (payout: Payout) => void
  addReview: (
    proId: string,
    review: { client_name: string; rating: number; comment: string },
  ) => Promise<Review | null>
  showToast: (message: string) => void
}

const StoreContext = createContext<Store | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [hydrated, setHydrated] = useState(false)
  const [role, setRoleState] = useState<Role>('client')
  const [onboarded, setOnboarded] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [hasPro, setHasPro] = useState(false)
  const [services, setServices] = useState<Service[]>([])
  const [appts, setAppts] = useState<Appt[]>([])
  const [pros, setPros] = useState<Pro[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [paused, setPausedState] = useState(false)
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([])
  const [workingHours, setWorkingHours] = useState<WorkingHours[]>([])
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [clientData, setClientData] = useState<ClientData>(emptyClientData)
  const [identity, setIdentity] = useState<Identity>(emptyIdentity)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [clientNotes, setClientNotes] =
    useState<Record<string, string>>({})
  const [lastBooking, setLastBooking] = useState<Appt | null>(null)
  const [loginOpen, setLoginOpen] = useState(false)
  const [pendingRoute, setPendingRoute] = useState<Screen | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const portfolioRef = useRef(portfolio)
  const notesRef = useRef(clientNotes)
  const remoteLoaded = useRef(false)

  useEffect(() => {
    portfolioRef.current = portfolio
    notesRef.current = clientNotes
  }, [portfolio, clientNotes])

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2800)
  }, [])

  /** Load device-only preferences, then refresh every entity from Supabase. */
  useEffect(() => {
    let active = true

    ;(async () => {
      const [onboardedFlag, sessionFlag, storedRole, proFlag, storedClient] =
        await Promise.all([
          readFlag(KEYS.onboarded),
          readFlag(KEYS.session),
          read<Role>(KEYS.role, 'client'),
          readFlag(KEYS.pro),
          read<ClientData>(KEYS.clientProfile, emptyClientData),
        ])

      if (!active) return

      setOnboarded(onboardedFlag)
      setAuthenticated(sessionFlag)
      setRoleState(storedRole)
      setHasPro(proFlag)
      setClientData(storedClient)
      setHydrated(true)

      const [
        user,
        dbPros,
        dbProfile,
        dbServices,
        dbAppts,
        dbPortfolio,
        dbHours,
        dbClients,
        dbNotes,
        dbExpenses,
        dbPayouts,
        dbReviews,
      ] = await Promise.all([
        getCurrentUser(),
        fetchPros(),
        fetchProProfile(),
        fetchServices(),
        fetchAppointments(),
        fetchPortfolio(),
        fetchWorkingHours(),
        fetchClients(),
        fetchClientNotes(),
        fetchExpenses(),
        fetchPayouts(),
        fetchReviews(),
      ])
      if (!active) return

      if (user) {
        setCurrentUser(user)
        setAuthenticated(true)
        setRoleState(user.role)
        setClientData((prev) => ({
          ...prev,
          name: prev.name || user.fullName,
          email: prev.email || user.email,
        }))
      }

      setPros(dbPros)
      if (dbProfile) {
        const idFromDb = identityFromPro(dbProfile)
        setIdentity(idFromDb)
        setPausedState(Boolean(dbProfile.is_paused))
        if (idFromDb.name) {
          setClientData((prev) => ({
            ...prev,
            name: prev.name || idFromDb.name,
            phone: prev.phone || idFromDb.phone,
          }))
        }
      }
      setServices(dbServices)
      setAppts(dbAppts)
      setPortfolio(dbPortfolio)
      portfolioRef.current = dbPortfolio
      setWorkingHours(dbHours)
      setClients(dbClients)
      const notes = Object.fromEntries(
        dbNotes.map((note: ClientNote) => [note.client_name, note.note]),
      )
      setClientNotes(notes)
      notesRef.current = notes
      setExpenses(dbExpenses)
      setPayouts(dbPayouts)
      setReviews(dbReviews)

      remoteLoaded.current = true
    })()

    return () => {
      active = false
    }
  }, [])

  /** Client-only preferences stay mirrored on this device. */
  useEffect(() => {
    if (hydrated) write(KEYS.clientProfile, clientData)
  }, [clientData, hydrated])

  /** Supabase auth + realtime appointment updates. */
  useEffect(() => {
    if (!hydrated) return

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event) => {
      if (event === 'SIGNED_OUT') {
        setCurrentUser(null)
        setAuthenticated(false)
        return
      }
      const user = await getCurrentUser()
      if (user) {
        setCurrentUser(user)
        setAuthenticated(true)
        setRoleState(user.role)
        setClientData((prev) => ({
          ...prev,
          name: prev.name || user.fullName,
          email: prev.email || user.email,
        }))
      }
    })

    const unsubscribe = subscribeToAppointments(async () => {
      if (!remoteLoaded.current) return
      const next = await fetchAppointments()
      setAppts(next)
    })

    return () => {
      subscription.unsubscribe()
      unsubscribe()
    }
  }, [hydrated])

  const go = useCallback(
    (screen: Screen) => {
      const path = ROUTES[screen]
      if (
        TAB_SCREENS.includes(screen) ||
        PRO_TAB_SCREENS.includes(screen)
      ) {
        router.replace(path as never)
      } else {
        router.push(path as never)
      }
    },
    [router],
  )

  const openLogin = useCallback((pending: Screen | null = null) => {
    setPendingRoute(pending)
    setLoginOpen(true)
  }, [])

  const closeLogin = useCallback(() => {
    setLoginOpen(false)
    setPendingRoute(null)
  }, [])

  const completeLogin = useCallback(
    (user?: AuthUser | null) => {
      writeFlag(KEYS.session, true)
      setAuthenticated(true)
      if (user) {
        setCurrentUser(user)
        setRoleState(user.role)
        setClientData((prev) => ({
          ...prev,
          name: prev.name || user.fullName,
          email: prev.email || user.email,
        }))
      }
      setLoginOpen(false)
      const destination = pendingRoute
      setPendingRoute(null)
      if (destination) setTimeout(() => go(destination), 60)
    },
    [go, pendingRoute],
  )

  const requestAuth = useCallback(
    (screen: Screen) => {
      if (authenticated) {
        go(screen)
      } else {
        openLogin(screen)
      }
    },
    [authenticated, go, openLogin],
  )

  const completeOnboarding = useCallback(
    (nextRole: Role) => {
      writeFlag(KEYS.onboarded, true)
      write(KEYS.role, nextRole)
      setRoleState(nextRole)
      setOnboarded(true)
      router.replace((nextRole === 'client' ? '/home' : '/pro') as never)
    },
    [router],
  )

  const selectRole = useCallback((nextRole: Role) => {
    write(KEYS.role, nextRole)
    setRoleState(nextRole)
  }, [])

  const switchRole = useCallback(
    (nextRole: Role) => {
      write(KEYS.role, nextRole)
      setRoleState(nextRole)
      void fetchPros().then((fresh) => {
        if (fresh && fresh.length > 0) setPros(fresh)
      })
      router.replace((nextRole === 'client' ? '/home' : '/pro') as never)
    },
    [router],
  )

  const completeProOnboarding = useCallback(() => {
    writeFlag(KEYS.pro, true)
    write(KEYS.role, 'pro')
    setHasPro(true)
    setRoleState('pro')
    router.replace('/pro' as never)
  }, [router])

  const logout = useCallback(async () => {
    await signOutUser()
    writeFlag(KEYS.session, false)
    writeFlag(KEYS.onboarded, false)
    write(KEYS.role, 'client')
    setAuthenticated(false)
    setCurrentUser(null)
    setOnboarded(false)
    setRoleState('client')
    router.replace('/' as never)
  }, [router])

  const upsertAppt = useCallback(
    (appt: Appt) => {
      setAppts((prev) =>
        prev.some((item) => String(item.id) === String(appt.id))
          ? prev.map((item) =>
              String(item.id) === String(appt.id) ? appt : item,
            )
          : [...prev, appt],
      )

      void (async () => {
        if (isUuid(appt.id)) {
          const ok = await updateAppointment(appt.id, {
            client_name: appt.kind === 'block' ? 'Blocked' : appt.client,
            service_name: appt.service,
            day: appt.day,
            time: appt.time,
            price: appt.price,
            status: appt.status,
            notes: appt.note || '',
            is_block: appt.kind === 'block',
          })
          if (!ok) showToast('Could not update the appointment')
          return
        }

        const created = await createAppointment({
          client: appt.kind === 'block' ? 'Blocked' : appt.client,
          service: appt.service,
          day: appt.day,
          time: appt.time,
          price: appt.price,
          status: appt.status,
          is_block: appt.kind === 'block',
          notes: appt.note,
        })

        if (created) {
          setAppts((prev) =>
            prev.map((item) =>
              String(item.id) === String(appt.id) ? created : item,
            ),
          )
        } else {
          setAppts((prev) =>
            prev.filter((item) => String(item.id) !== String(appt.id)),
          )
          showToast('Could not save the appointment')
        }
      })()
    },
    [showToast],
  )

  const book = useCallback(
    async (input: BookingInput) => {
      const clientName =
        currentUser?.fullName || clientData.name || 'Guest'
      const extra = input.addons.reduce((sum, addon) => sum + addon.price, 0)

      const created = await createAppointment({
        pro_id: input.proId,
        client: clientName,
        service: input.service,
        service_id: input.serviceId,
        day: input.day || todayLabel,
        time: input.time,
        price: input.price + extra,
        status: 'Pending',
        notes: input.note,
      })

      if (!created) {
        showToast('Could not save the booking. Check your connection.')
        throw new Error('booking-failed')
      }

      setAppts((prev) => [...prev, created])
      setLastBooking(created)
      return created
    },
    [clientData.name, currentUser?.fullName, showToast],
  )

  const publishServices = useCallback(
    async (next: Service[]) => {
      setServices(next)
      const result = await saveServicesToDb(next)
      if (result.ok) {
        const fresh = await fetchServices()
        setServices(fresh)
        showToast('Prices published')
      } else {
        showToast(result.error || 'Could not publish prices')
      }
    },
    [showToast],
  )

  const setPaused = useCallback(
    (value: boolean) => {
      setPausedState(value)
      const targetProId =
        pros.find((item) =>
          currentUser?.id ? item.user_id === currentUser.id : false,
        )?.id ||
        pros.find((item) => item.id === SAMI_PRO_ID)?.id ||
        SAMI_PRO_ID

      setPros((prev) =>
        prev.map((item) =>
          item.id === targetProId ? { ...item, is_paused: value } : item,
        ),
      )

      void setProPaused(targetProId, value).then((ok) => {
        if (!ok) {
          // If Supabase is offline or paused, keep optimistic local state active
          console.warn('[store] Remote setProPaused failed (Supabase offline/paused)')
        }
      })
    },
    [currentUser, pros],
  )

  const savePortfolio = useCallback((items: PortfolioItem[]) => {
    const previous = portfolioRef.current
    portfolioRef.current = items
    setPortfolio(items)

    void (async () => {
      const nextIds = new Set(items.map((item) => String(item.id)))
      const removed = previous.filter(
        (item) => isUuid(item.id) && !nextIds.has(String(item.id)),
      )
      await Promise.all(
        removed.map((item) => deletePortfolioItem(String(item.id))),
      )

      for (const item of items) {
        if (isUuid(item.id)) {
          await updatePortfolioItem(item.id, item)
        } else {
          await createPortfolioItem(SAMI_PRO_ID, item)
        }
      }

      const fresh = await fetchPortfolio()
      if (fresh && fresh.length > 0) {
        portfolioRef.current = fresh
        setPortfolio(fresh)
      }
    })()
  }, [])

  const saveHours = useCallback(
    async (hours: WorkingHours[]) => {
      setWorkingHours(hours)
      const ok = await saveWorkingHours(SAMI_PRO_ID, hours)
      if (!ok) showToast('Could not save working hours')
      return ok
    },
    [showToast],
  )

  const saveClientData = useCallback((next: ClientData) => {
    setClientData(next)
    if (next.name) {
      setIdentity((prev) => ({
        ...prev,
        name: next.name,
        phone: next.phone || prev.phone,
      }))
      setCurrentUser((prev) => (prev ? { ...prev, fullName: next.name } : prev))
    }
  }, [])

  const saveIdentity = useCallback(
    (next: Identity) => {
      setIdentity(next)
      if (next.name) {
        setClientData((prev) => ({
          ...prev,
          name: next.name,
          phone: next.phone || prev.phone,
        }))
        setCurrentUser((prev) => (prev ? { ...prev, fullName: next.name } : prev))
      }
      const targetProId =
        pros.find((item) =>
          currentUser?.id ? item.user_id === currentUser.id : false,
        )?.id ||
        pros.find((item) => item.id === SAMI_PRO_ID)?.id ||
        SAMI_PRO_ID

      setPros((prev) =>
        prev.map((item) =>
          item.id === targetProId
            ? {
                ...item,
                owner_name: next.name,
                business_name: next.shop || item.business_name,
                phone: next.phone,
                address: next.location || item.address,
                bio: next.bio || item.bio,
                ...(next.avatar ? { avatar_url: next.avatar } : {}),
              }
            : item,
        ),
      )

      void updateProProfile(targetProId, {
        owner_name: next.name,
        business_name: next.shop,
        phone: next.phone,
        address: next.location,
        bio: next.bio,
        ...(next.avatar ? { avatar_url: next.avatar } : {}),
      }).then(async (ok) => {
        if (!ok) {
          showToast('Could not save your profile')
        } else {
          const fresh = await fetchPros()
          if (fresh && fresh.length > 0) setPros(fresh)
        }
      })
    },
    [currentUser, pros, showToast],
  )

  const saveNotes = useCallback(
    (next: Record<string, string>) => {
      const previous = notesRef.current
      notesRef.current = next
      setClientNotes(next)

      const changed = Object.keys(next).filter(
        (name) => next[name] !== previous[name],
      )
      void (async () => {
        for (const name of changed) {
          const row = await saveClientNote(SAMI_PRO_ID, name, next[name])
          if (!row) showToast(`Could not save notes for ${name}`)
        }
      })()
    },
    [showToast],
  )

  const addExpense = useCallback(
    (expense: Expense) => {
      const optimistic: Expense = { ...expense }
      setExpenses((prev) => [optimistic, ...prev])
      void (async () => {
        const row = await createExpenseRow(
          SAMI_PRO_ID,
          expense.label,
          expense.amount,
        )
        if (row) {
          setExpenses((prev) =>
            prev.map((item) => (item === optimistic ? row : item)),
          )
        } else {
          setExpenses((prev) => prev.filter((item) => item !== optimistic))
          showToast('Could not add the expense')
        }
      })()
    },
    [showToast],
  )

  const removeExpense = useCallback(
    (index: number) => {
      const target = expenses[index]
      if (!target) return
      setExpenses((prev) => prev.filter((_, position) => position !== index))
      if (isUuid(target.id)) {
        void deleteExpense(target.id).then((ok) => {
          if (!ok) showToast('Could not remove the expense')
        })
      }
    },
    [expenses, showToast],
  )

  const addPayout = useCallback(
    (payout: Payout) => {
      const optimistic: Payout = { ...payout }
      setPayouts((prev) => [optimistic, ...prev])
      void (async () => {
        const row = await createPayout(
          SAMI_PRO_ID,
          payout.date,
          payout.amount,
        )
        if (row) {
          setPayouts((prev) =>
            prev.map((item) => (item === optimistic ? row : item)),
          )
        } else {
          setPayouts((prev) => prev.filter((item) => item !== optimistic))
          showToast('Could not request the payout')
        }
      })()
    },
    [showToast],
  )

  const addReview = useCallback(
    async (
      proId: string,
      review: { client_name: string; rating: number; comment: string },
    ): Promise<Review | null> => {
      const created = await createReview(proId, review)
      if (created) {
        setReviews((prev) => [created, ...prev])
        showToast('Review submitted! Thank you.')
        return created
      }
      showToast('Could not submit review')
      return null
    },
    [showToast],
  )

  /** Pros only see their own agenda; clients see every booking they made. */
  const visibleAppts = useMemo(
    () =>
      role === 'pro'
        ? appts.filter(
            (appt) => !appt.pro_id || appt.pro_id === SAMI_PRO_ID,
          )
        : appts,
    [appts, role],
  )

  const value = useMemo<Store>(
    () => ({
      hydrated,
      role,
      onboarded,
      authenticated,
      currentUser,
      hasPro,
      services,
      appts: visibleAppts,
      pros,
      pro:
        pros.find((item) =>
          currentUser?.id ? item.user_id === currentUser.id : false,
        ) ??
        pros.find((item) => item.id === SAMI_PRO_ID) ??
        pros[0] ??
        null,
      reviews,
      paused,
      portfolio,
      workingHours,
      clients,
      clientData,
      identity,
      expenses,
      payouts,
      clientNotes,
      lastBooking,
      loginOpen,
      pendingRoute,
      toast,
      go,
      requestAuth,
      completeOnboarding,
      completeProOnboarding,
      selectRole,
      switchRole,
      openLogin,
      closeLogin,
      completeLogin,
      logout,
      book,
      upsertAppt,
      publishServices,
      setPaused,
      savePortfolio,
      saveHours,
      saveClientData,
      saveIdentity,
      saveNotes,
      addExpense,
      removeExpense,
      addPayout,
      addReview,
      showToast,
    }),
    [
      hydrated,
      role,
      onboarded,
      authenticated,
      currentUser,
      hasPro,
      services,
      visibleAppts,
      pros,
      reviews,
      paused,
      portfolio,
      workingHours,
      clients,
      clientData,
      identity,
      expenses,
      payouts,
      clientNotes,
      lastBooking,
      loginOpen,
      pendingRoute,
      toast,
      go,
      requestAuth,
      completeOnboarding,
      completeProOnboarding,
      selectRole,
      switchRole,
      openLogin,
      closeLogin,
      completeLogin,
      logout,
      book,
      upsertAppt,
      publishServices,
      setPaused,
      savePortfolio,
      saveHours,
      saveClientData,
      saveIdentity,
      saveNotes,
      addExpense,
      removeExpense,
      addPayout,
      addReview,
      showToast,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside AppProvider')
  return store
}

export const useHasPro = () => useStore().hasPro
