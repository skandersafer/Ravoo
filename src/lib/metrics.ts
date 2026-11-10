import type { Appt } from './types'

/** Money actually earned: completed or in-progress services, excluding blocks. */
export const earning = (list: Appt[]) =>
  list
    .filter(
      (appt) =>
        !appt.kind &&
        !['Pending', 'Cancelled', 'No-show'].includes(appt.status),
    )
    .reduce((sum, appt) => sum + appt.price, 0)

export const bookedCount = (list: Appt[]) =>
  list.filter(
    (appt) => !appt.kind && !['Pending', 'Cancelled', 'No-show'].includes(appt.status),
  ).length

export const occupancy = (list: Appt[], capacity: number) =>
  Math.min(99, Math.round((bookedCount(list) / Math.max(1, capacity)) * 100))
