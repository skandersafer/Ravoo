import { supabase } from './supabase'

export type Service = {
  id?: string
  pro_id?: string
  name: string
  duration: string
  duration_minutes?: number
  price: number
  is_active?: boolean
}

export type ApptStatus =
  | 'Pending'
  | 'Confirmed'
  | 'In progress'
  | 'Done'
  | 'No-show'
  | 'Cancelled'

export type Appt = {
  id: number | string
  pro_id?: string
  client_id?: string
  client: string
  service: string
  service_id?: string
  day: string
  time: string
  price: number
  status: ApptStatus
  kind?: 'block'
  note?: string
}

export type Pro = {
  id: string
  user_id?: string | null
  slug: string
  business_name: string
  profession: string
  bio?: string | null
  address: string
  city: string
  latitude?: number | null
  longitude?: number | null
  rating: number
  review_count: number
  avatar_url?: string | null
  cover_url?: string | null
  is_paused?: boolean
  buffer_minutes?: number
}

export type WorkingHours = {
  id?: string
  pro_id?: string
  day_of_week: number
  day_name: string
  start_time: string
  end_time: string
  is_enabled: boolean
}

export type PortfolioItem = {
  id: number | string
  pro_id?: string
  image: string
  images: string[]
  caption: string
  album: string
  service: string
  price: number
  views: number
  saves: number
  bookings: number
}

export type Review = {
  id: string
  pro_id: string
  client_name: string
  rating: number
  comment: string
  created_at?: string
}

export type ClientRecord = {
  id: string
  pro_id: string
  name: string
  phone: string
  email?: string | null
  visits: number
  spent: number
  last_visit?: string | null
}

export type ClientNote = {
  id: string
  pro_id: string
  client_name: string
  note: string
  updated_at?: string
}

export type Expense = {
  id: string
  pro_id: string
  label: string
  amount: number
  created_at?: string
}

export type Payout = {
  id: string
  pro_id: string
  date: string
  amount: number
  status: 'Processing' | 'Paid'
  created_at?: string
}

export const SAMI_PRO_ID = '11111111-1111-1111-1111-111111111111'
export const SAMI_PRO_SLUG = 'sami-barber'

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  )
}

function logError(scope: string, error: unknown) {
  console.warn(`[Ravoo] ${scope} failed:`, error)
}

function number(value: unknown, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function mapAppointment(row: any): Appt {
  return {
    id: row.id,
    pro_id: row.pro_id,
    client_id: row.client_id || undefined,
    client: row.client_name || 'Client',
    service: row.service_name || 'Service',
    service_id: row.service_id || undefined,
    day: row.day,
    time: row.time,
    price: number(row.price),
    status: row.status as ApptStatus,
    kind: row.is_block ? 'block' : undefined,
    note: row.notes || undefined,
  }
}

// --- PROS ---
export async function fetchPros(): Promise<Pro[]> {
  try {
    const { data, error } = await supabase
      .from('pros')
      .select('*')
      .order('rating', { ascending: false })
    if (error) throw error
    return (data || []).map((row) => ({
      ...row,
      rating: number(row.rating, 0),
      review_count: number(row.review_count, 0),
    })) as Pro[]
  } catch (err) {
    logError('fetchPros', err)
    return []
  }
}

export async function fetchProProfile(slug = SAMI_PRO_SLUG): Promise<Pro | null> {
  try {
    const { data, error } = await supabase
      .from('pros')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
    if (error) throw error
    return data as Pro | null
  } catch (err) {
    logError('fetchProProfile', err)
    return null
  }
}

export async function updateProProfile(
  proId: string,
  patch: Partial<Pro>,
): Promise<boolean> {
  try {
    const { error } = await supabase.from('pros').update(patch).eq('id', proId)
    if (error) throw error
    return true
  } catch (err) {
    logError('updateProProfile', err)
    return false
  }
}

export async function setProPaused(proId: string, paused: boolean) {
  return updateProProfile(proId, { is_paused: paused })
}

// --- SERVICES ---
export async function fetchServices(proId?: string): Promise<Service[]> {
  try {
    let request = supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('price', { ascending: true })
    if (proId) request = request.eq('pro_id', proId)

    const { data, error } = await request
    if (error) throw error
    return (data || []).map((item) => ({
      id: item.id,
      pro_id: item.pro_id,
      name: item.name,
      duration: item.duration || `${item.duration_minutes || 30} min`,
      duration_minutes: number(item.duration_minutes, 30),
      price: number(item.price),
      is_active: item.is_active,
    }))
  } catch (err) {
    logError('fetchServices', err)
    return []
  }
}

export async function saveServicesToDb(
  proId = SAMI_PRO_ID,
  services: Service[],
): Promise<boolean> {
  try {
    const existing = await fetchServices(proId)
    const keptIds = new Set(services.map((service) => service.id).filter(Boolean))

    // Deactivate services that were removed in the editor.
    const removed = existing.filter((service) => service.id && !keptIds.has(service.id))
    if (removed.length > 0) {
      const { error } = await supabase
        .from('services')
        .update({ is_active: false })
        .in(
          'id',
          removed.map((service) => service.id),
        )
      if (error) throw error
    }

    for (const service of services) {
      const row = {
        pro_id: proId,
        name: service.name,
        duration: service.duration,
        duration_minutes: Number.parseInt(service.duration, 10) || 30,
        price: service.price,
        is_active: true,
      }
      if (service.id) {
        const { error } = await supabase
          .from('services')
          .update(row)
          .eq('id', service.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('services').insert(row)
        if (error) throw error
      }
    }
    return true
  } catch (err) {
    logError('saveServicesToDb', err)
    return false
  }
}

// --- WORKING HOURS ---
export async function fetchWorkingHours(proId?: string): Promise<WorkingHours[]> {
  try {
    let request = supabase
      .from('working_hours')
      .select('*')
      .order('day_of_week', { ascending: true })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []) as WorkingHours[]
  } catch (err) {
    logError('fetchWorkingHours', err)
    return []
  }
}

export async function saveWorkingHours(
  proId: string,
  hours: WorkingHours[],
): Promise<boolean> {
  try {
    for (const slot of hours) {
      const row = {
        pro_id: proId,
        day_of_week: slot.day_of_week,
        day_name: slot.day_name,
        start_time: slot.start_time,
        end_time: slot.end_time,
        is_enabled: slot.is_enabled,
      }
      const { error } = await supabase
        .from('working_hours')
        .upsert(row, { onConflict: 'pro_id,day_of_week' })
      if (error) throw error
    }
    return true
  } catch (err) {
    logError('saveWorkingHours', err)
    return false
  }
}

// --- APPOINTMENTS ---
export async function fetchAppointments(proId?: string): Promise<Appt[]> {
  try {
    let request = supabase
      .from('appointments')
      .select('*')
      .order('created_at', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []).map(mapAppointment)
  } catch (err) {
    logError('fetchAppointments', err)
    return []
  }
}

export async function createAppointment(appt: {
  pro_id?: string
  client_id?: string | null
  client: string
  service: string
  service_id?: string | null
  day: string
  time: string
  price: number
  status?: ApptStatus
  is_block?: boolean
  notes?: string
}): Promise<Appt | null> {
  try {
    const row = {
      pro_id: appt.pro_id || SAMI_PRO_ID,
      client_id: appt.client_id || null,
      client_name: appt.client,
      service_name: appt.service,
      service_id: appt.service_id || null,
      day: appt.day,
      time: appt.time,
      price: appt.price,
      status: appt.status || 'Pending',
      is_block: Boolean(appt.is_block),
      notes: appt.notes || '',
    }
    const { data, error } = await supabase
      .from('appointments')
      .insert(row)
      .select()
      .single()
    if (error) throw error
    return data ? mapAppointment(data) : null
  } catch (err) {
    logError('createAppointment', err)
    return null
  }
}

export async function updateAppointment(
  id: string,
  patch: {
    day?: string
    time?: string
    price?: number
    status?: ApptStatus
    notes?: string
    client_name?: string
    service_name?: string
    is_block?: boolean
  },
): Promise<boolean> {
  try {
    const { error } = await supabase.from('appointments').update(patch).eq('id', id)
    if (error) throw error
    return true
  } catch (err) {
    logError('updateAppointment', err)
    return false
  }
}

export async function updateAppointmentStatusInDb(
  id: string | number,
  status: ApptStatus,
): Promise<boolean> {
  if (!isUuid(id)) return false
  return updateAppointment(id, { status })
}

export async function deleteAppointment(id: string | number): Promise<boolean> {
  if (!isUuid(id)) return false
  try {
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (error) throw error
    return true
  } catch (err) {
    logError('deleteAppointment', err)
    return false
  }
}

// --- PORTFOLIO ---
function mapPortfolio(row: any): PortfolioItem {
  const images = Array.isArray(row.images) && row.images.length > 0
    ? row.images
    : row.image
      ? [row.image]
      : []
  return {
    id: row.id,
    pro_id: row.pro_id,
    image: row.image || images[0] || '',
    images,
    caption: row.caption || '',
    album: row.album || 'All',
    service: row.service || '',
    price: number(row.price),
    views: number(row.views),
    saves: number(row.saves),
    bookings: number(row.bookings),
  }
}

export async function fetchPortfolio(proId?: string): Promise<PortfolioItem[]> {
  try {
    let request = supabase
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []).map(mapPortfolio)
  } catch (err) {
    logError('fetchPortfolio', err)
    return []
  }
}

export async function createPortfolioItem(
  proId: string,
  item: Omit<PortfolioItem, 'id'>,
): Promise<PortfolioItem | null> {
  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .insert({
        pro_id: proId,
        image: item.image,
        images: item.images,
        caption: item.caption,
        album: item.album,
        service: item.service,
        price: item.price,
        views: item.views,
        saves: item.saves,
        bookings: item.bookings,
      })
      .select()
      .single()
    if (error) throw error
    return data ? mapPortfolio(data) : null
  } catch (err) {
    logError('createPortfolioItem', err)
    return null
  }
}

export async function updatePortfolioItem(
  id: string,
  item: Partial<PortfolioItem>,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('portfolio_items')
      .update({
        image: item.image,
        images: item.images,
        caption: item.caption,
        album: item.album,
        service: item.service,
        price: item.price,
        views: item.views,
        saves: item.saves,
        bookings: item.bookings,
      })
      .eq('id', id)
    if (error) throw error
    return true
  } catch (err) {
    logError('updatePortfolioItem', err)
    return false
  }
}

export async function deletePortfolioItem(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('portfolio_items').delete().eq('id', id)
    if (error) throw error
    return true
  } catch (err) {
    logError('deletePortfolioItem', err)
    return false
  }
}

// --- REVIEWS ---
export async function fetchReviews(proId?: string): Promise<Review[]> {
  try {
    let request = supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []).map((row) => ({
      ...row,
      rating: number(row.rating, 5),
    })) as Review[]
  } catch (err) {
    logError('fetchReviews', err)
    return []
  }
}

// --- CLIENTS (CRM) ---
export async function fetchClients(proId?: string): Promise<ClientRecord[]> {
  try {
    let request = supabase.from('clients').select('*').order('name')
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []).map((row) => ({
      ...row,
      visits: number(row.visits),
      spent: number(row.spent),
    })) as ClientRecord[]
  } catch (err) {
    logError('fetchClients', err)
    return []
  }
}

export async function upsertClient(
  proId: string,
  client: { name: string; phone?: string; email?: string },
): Promise<ClientRecord | null> {
  try {
    const { data, error } = await supabase
      .from('clients')
      .upsert(
        {
          pro_id: proId,
          name: client.name,
          phone: client.phone || '',
          email: client.email || null,
        },
        { onConflict: 'pro_id,name' },
      )
      .select()
      .single()
    if (error) throw error
    return data as ClientRecord | null
  } catch (err) {
    logError('upsertClient', err)
    return null
  }
}

export async function fetchClientNotes(proId?: string): Promise<ClientNote[]> {
  try {
    let request = supabase.from('pro_client_notes').select('*')
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []) as ClientNote[]
  } catch (err) {
    logError('fetchClientNotes', err)
    return []
  }
}

export async function saveClientNote(
  proId: string,
  clientName: string,
  note: string,
): Promise<ClientNote | null> {
  try {
    const { data: existing, error: findError } = await supabase
      .from('pro_client_notes')
      .select('id')
      .eq('pro_id', proId)
      .eq('client_name', clientName)
      .maybeSingle()
    if (findError) throw findError

    if (existing?.id) {
      const { data, error } = await supabase
        .from('pro_client_notes')
        .update({ note, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select()
        .single()
      if (error) throw error
      return data as ClientNote
    }

    const { data, error } = await supabase
      .from('pro_client_notes')
      .insert({ pro_id: proId, client_name: clientName, note })
      .select()
      .single()
    if (error) throw error
    return data as ClientNote
  } catch (err) {
    logError('saveClientNote', err)
    return null
  }
}

// --- FINANCES ---
export async function fetchExpenses(proId?: string): Promise<Expense[]> {
  try {
    let request = supabase
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []).map((row) => ({
      ...row,
      amount: number(row.amount),
    })) as Expense[]
  } catch (err) {
    logError('fetchExpenses', err)
    return []
  }
}

export async function addExpense(
  proId: string,
  label: string,
  amount: number,
): Promise<Expense | null> {
  try {
    const { data, error } = await supabase
      .from('expenses')
      .insert({ pro_id: proId, label, amount })
      .select()
      .single()
    if (error) throw error
    return data as Expense
  } catch (err) {
    logError('addExpense', err)
    return null
  }
}

export async function deleteExpense(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (error) throw error
    return true
  } catch (err) {
    logError('deleteExpense', err)
    return false
  }
}

export async function fetchPayouts(proId?: string): Promise<Payout[]> {
  try {
    let request = supabase
      .from('payouts')
      .select('*')
      .order('date', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data || []).map((row) => ({
      ...row,
      amount: number(row.amount),
    })) as Payout[]
  } catch (err) {
    logError('fetchPayouts', err)
    return []
  }
}

export async function createPayout(
  proId: string,
  date: string,
  amount: number,
): Promise<Payout | null> {
  try {
    const { data, error } = await supabase
      .from('payouts')
      .insert({ pro_id: proId, date, amount, status: 'Processing' })
      .select()
      .single()
    if (error) throw error
    return data as Payout
  } catch (err) {
    logError('createPayout', err)
    return null
  }
}

// --- REALTIME ---
export function subscribeToAppointments(callback: (payload: any) => void) {
  const channel = supabase
    .channel('public:appointments')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'appointments' },
      (payload) => callback(payload),
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
