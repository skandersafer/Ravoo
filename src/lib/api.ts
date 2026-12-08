import { supabase } from './supabase'
import type {
  Appt,
  ApptStatus,
  ClientNote,
  ClientRecord,
  Expense,
  Payout,
  PortfolioItem,
  Pro,
  Review,
  Service,
  WorkingHours,
} from './types'

export const SAMI_PRO_ID = '11111111-1111-1111-1111-111111111111'
export const SAMI_PRO_SLUG = 'sami-barber'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && UUID_RE.test(value)

function logError(scope: string, error: unknown) {
  console.warn(`[Ravoo] ${scope} failed:`, error)
}

function number(value: unknown, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/* -------------------------------------------------------------------------- */
/*  Pros                                                                      */
/* -------------------------------------------------------------------------- */

function mapPro(row: any): Pro {
  return {
    ...row,
    rating: number(row.rating),
    review_count: number(row.review_count),
    is_paused: Boolean(row.is_paused),
  }
}

export async function fetchPros(): Promise<Pro[]> {
  try {
    const { data, error } = await supabase
      .from('pros')
      .select('*')
      .order('rating', { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapPro)
  } catch (error) {
    logError('fetchPros', error)
    return []
  }
}

export async function fetchProProfile(
  slug = SAMI_PRO_SLUG,
): Promise<Pro | null> {
  try {
    const { data, error } = await supabase
      .from('pros')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
    if (error) throw error
    return data ? mapPro(data) : null
  } catch (error) {
    logError('fetchProProfile', error)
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
  } catch (error) {
    logError('updateProProfile', error)
    return false
  }
}

export async function setProPaused(proId: string, paused: boolean) {
  return updateProProfile(proId, { is_paused: paused })
}

/* -------------------------------------------------------------------------- */
/*  Services                                                                  */
/* -------------------------------------------------------------------------- */

const mapService = (item: any): Service => ({
  id: item.id,
  pro_id: item.pro_id,
  name: item.name,
  duration: item.duration || `${item.duration_minutes || 30} min`,
  duration_minutes: number(item.duration_minutes, 30),
  price: number(item.price),
  is_active: item.is_active,
})

export async function fetchServices(
  proId: string = SAMI_PRO_ID,
): Promise<Service[]> {
  try {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('pro_id', proId)
      .eq('is_active', true)
      .order('price', { ascending: true })
    if (error) throw error
    return (data ?? []).map(mapService)
  } catch (error) {
    logError('fetchServices', error)
    return []
  }
}

export async function saveServicesToDb(
  services: Service[],
  proId: string = SAMI_PRO_ID,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const existing = await fetchServices(proId)
    const kept = new Set(services.map((service) => service.id).filter(Boolean))
    const removed = existing.filter(
      (service) => service.id && !kept.has(service.id),
    )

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
      if (isUuid(service.id)) {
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

    return { ok: true }
  } catch (error) {
    logError('saveServicesToDb', error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Could not publish prices',
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Working hours                                                             */
/* -------------------------------------------------------------------------- */

export async function fetchWorkingHours(
  proId: string = SAMI_PRO_ID,
): Promise<WorkingHours[]> {
  try {
    const { data, error } = await supabase
      .from('working_hours')
      .select('*')
      .eq('pro_id', proId)
      .order('day_of_week', { ascending: true })
    if (error) throw error
    return (data ?? []) as WorkingHours[]
  } catch (error) {
    logError('fetchWorkingHours', error)
    return []
  }
}

export async function saveWorkingHours(
  proId: string,
  hours: WorkingHours[],
): Promise<boolean> {
  try {
    for (const slot of hours) {
      const { error } = await supabase.from('working_hours').upsert(
        {
          pro_id: proId,
          day_of_week: slot.day_of_week,
          day_name: slot.day_name,
          start_time: slot.start_time,
          end_time: slot.end_time,
          is_enabled: slot.is_enabled,
        },
        { onConflict: 'pro_id,day_of_week' },
      )
      if (error) throw error
    }
    return true
  } catch (error) {
    logError('saveWorkingHours', error)
    return false
  }
}

/* -------------------------------------------------------------------------- */
/*  Appointments                                                              */
/* -------------------------------------------------------------------------- */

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

export async function fetchAppointments(proId?: string): Promise<Appt[]> {
  try {
    let request = supabase
      .from('appointments')
      .select('*')
      .order('created_at', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data ?? []).map(mapAppointment)
  } catch (error) {
    logError('fetchAppointments', error)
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
    const { data, error } = await supabase
      .from('appointments')
      .insert({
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
      })
      .select()
      .single()
    if (error) throw error
    return data ? mapAppointment(data) : null
  } catch (error) {
    logError('createAppointment', error)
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
    const { error } = await supabase
      .from('appointments')
      .update(patch)
      .eq('id', id)
    if (error) throw error
    return true
  } catch (error) {
    logError('updateAppointment', error)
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

export async function deleteAppointment(
  id: string | number,
): Promise<boolean> {
  if (!isUuid(id)) return false
  try {
    const { error } = await supabase.from('appointments').delete().eq('id', id)
    if (error) throw error
    return true
  } catch (error) {
    logError('deleteAppointment', error)
    return false
  }
}

export function subscribeToAppointments(onChange: () => void) {
  const channel = supabase
    .channel('ravoo:appointments')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'appointments' },
      onChange,
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

/* -------------------------------------------------------------------------- */
/*  Portfolio                                                                 */
/* -------------------------------------------------------------------------- */

function mapPortfolio(row: any): PortfolioItem {
  const images =
    Array.isArray(row.images) && row.images.length > 0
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

export async function fetchPortfolio(
  proId: string = SAMI_PRO_ID,
): Promise<PortfolioItem[]> {
  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .select('*')
      .eq('pro_id', proId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapPortfolio)
  } catch (error) {
    logError('fetchPortfolio', error)
    return []
  }
}

/** Portfolio across every pro, used by the client inspiration feed. */
export async function fetchAllPortfolio(): Promise<PortfolioItem[]> {
  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60)
    if (error) throw error
    return (data ?? []).map(mapPortfolio)
  } catch (error) {
    logError('fetchAllPortfolio', error)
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
  } catch (error) {
    logError('createPortfolioItem', error)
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
  } catch (error) {
    logError('updatePortfolioItem', error)
    return false
  }
}

export async function deletePortfolioItem(id: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('portfolio_items')
      .delete()
      .eq('id', id)
    if (error) throw error
    return true
  } catch (error) {
    logError('deletePortfolioItem', error)
    return false
  }
}

/* -------------------------------------------------------------------------- */
/*  Reviews                                                                   */
/* -------------------------------------------------------------------------- */

export async function fetchReviews(proId?: string): Promise<Review[]> {
  try {
    let request = supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
    if (proId) request = request.eq('pro_id', proId)
    const { data, error } = await request
    if (error) throw error
    return (data ?? []).map((row) => ({
      ...row,
      rating: number(row.rating, 5),
    })) as Review[]
  } catch (error) {
    logError('fetchReviews', error)
    return []
  }
}

export async function createReview(
  proId: string,
  review: { client_name: string; rating: number; comment: string },
): Promise<Review | null> {
  try {
    const { data, error } = await supabase
      .from('reviews')
      .insert({
        pro_id: proId,
        client_name: review.client_name,
        rating: review.rating,
        comment: review.comment,
      })
      .select('*')
      .single()
    if (error) throw error
    return {
      ...data,
      rating: number(data.rating, 5),
    } as Review
  } catch (error) {
    logError('createReview', error)
    return null
  }
}

/* -------------------------------------------------------------------------- */
/*  Clients                                                                   */
/* -------------------------------------------------------------------------- */

export async function fetchClients(
  proId: string = SAMI_PRO_ID,
): Promise<ClientRecord[]> {
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('pro_id', proId)
      .order('name')
    if (error) throw error
    return (data ?? []).map((row) => ({
      ...row,
      phone: row.phone || '',
      visits: number(row.visits),
      spent: number(row.spent),
    })) as ClientRecord[]
  } catch (error) {
    logError('fetchClients', error)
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
  } catch (error) {
    logError('upsertClient', error)
    return null
  }
}

export async function fetchClientNotes(
  proId: string = SAMI_PRO_ID,
): Promise<ClientNote[]> {
  try {
    const { data, error } = await supabase
      .from('pro_client_notes')
      .select('*')
      .eq('pro_id', proId)
    if (error) throw error
    return (data ?? []) as ClientNote[]
  } catch (error) {
    logError('fetchClientNotes', error)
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
  } catch (error) {
    logError('saveClientNote', error)
    return null
  }
}

/* -------------------------------------------------------------------------- */
/*  Finances                                                                  */
/* -------------------------------------------------------------------------- */

export async function fetchExpenses(
  proId: string = SAMI_PRO_ID,
): Promise<Expense[]> {
  try {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('pro_id', proId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map((row) => ({
      ...row,
      amount: number(row.amount),
    })) as Expense[]
  } catch (error) {
    logError('fetchExpenses', error)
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
    return data ? ({ ...data, amount: number(data.amount) } as Expense) : null
  } catch (error) {
    logError('addExpense', error)
    return null
  }
}

export async function deleteExpense(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (error) throw error
    return true
  } catch (error) {
    logError('deleteExpense', error)
    return false
  }
}

export async function fetchPayouts(
  proId: string = SAMI_PRO_ID,
): Promise<Payout[]> {
  try {
    const { data, error } = await supabase
      .from('payouts')
      .select('*')
      .eq('pro_id', proId)
      .order('date', { ascending: false })
    if (error) throw error
    return (data ?? []).map((row) => ({
      ...row,
      amount: number(row.amount),
    })) as Payout[]
  } catch (error) {
    logError('fetchPayouts', error)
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
    return data ? ({ ...data, amount: number(data.amount) } as Payout) : null
  } catch (error) {
    logError('createPayout', error)
    return null
  }
}
