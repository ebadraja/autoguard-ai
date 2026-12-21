import { DEMO_MONITORS, type CarStatus } from '../core/extras'
import type { CarCodes } from '../core/obd/car'
import type { ActiveFault } from '../core/types'

/** Warning light and self-tests: from the car when connected, otherwise what a car with these faults would show. */
export function vehicleStatus(car: { status: CarStatus | null } | null, faults: ActiveFault[]): CarStatus | null {
  if (car) return car.status
  return { mil: faults.length > 0, codeCount: faults.length, monitors: DEMO_MONITORS }
}

/** Codes stored in the car's computer. In the demo these are the codes for the current faults. */
export function vehicleCodes(car: { codes: CarCodes } | null, faults: ActiveFault[]): CarCodes {
  return car ? car.codes : { stored: faults.map((f) => f.dtc.code), pending: [] }
}
