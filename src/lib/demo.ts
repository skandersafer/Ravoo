import type { Appt } from './types'

/** Decorative imagery used by marketing surfaces (not business data). */
export const photos = {
  hero: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85',
  cut: 'https://images.unsplash.com/photo-1647140655214-e4a2d914971f?auto=format&fit=crop&w=900&q=85',
  portrait:
    'https://images.unsplash.com/photo-1598524374912-6b0b0bab43dd?auto=format&fit=crop&w=500&q=85',
  fade: 'https://images.unsplash.com/photo-1635273051937-a0ddef9573b6?auto=format&fit=crop&w=700&q=85',
  nails:
    'https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=700&q=85',
  garage:
    'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=85',
}

export const weeklyCapacity = 26

export const addonOptions = [
  { label: '+ Beard line-up', price: 15 },
  { label: '+ Hair wash', price: 8 },
]

export const bookingTimes = [
  '2:00 PM',
  '3:15 PM',
  '4:30 PM',
  '5:30 PM',
  '6:15 PM',
  '7:00 PM',
]

/** Hours rendered in the pro agenda. Includes the 19:00 booking slot. */
export const agendaHours = ['09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19']

export const statusSteps = ['Pending', 'Confirmed', 'In progress', 'Done'] as const

export const statusFlow: Partial<
  Record<Appt['status'], [Appt['status'], string]>
> = {
  Pending: ['Confirmed', 'Accept booking'],
  Confirmed: ['In progress', 'Start appointment'],
  'In progress': ['Done', 'Mark as done'],
}
