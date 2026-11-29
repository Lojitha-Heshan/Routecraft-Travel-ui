import { BookingStatus, ChargeType } from './booking';

export type TripStatus = 'PLANNED' | 'READY' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface UpcomingTrip {
  tripId: number;
  bookingReference: string;
  status: TripStatus;
  scheduledStart: string;
  pickupLocation: string;
  vehicleRegistrationNo: string | null;
  driverName: string | null;
}

export interface Dashboard {
  pendingRequests: number;
  quotationsAwaitingResponse: number;
  tripsInProgress: number;
  upcomingTripsNext7Days: number;
  upcomingTrips: UpcomingTrip[];
}

export interface StatusHistoryEntry {
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  reason: string | null;
  changedBy: string;
  changedAt: string;
}

export interface Vehicle {
  id: number;
  registrationNo: string;
  make: string;
  model: string;
  manufactureYear: number;
  colour: string | null;
  passengerCapacity: number;
  status: string;
}

export interface QuotationItemPayload {
  chargeType: ChargeType;
  description: string;
  amount: number;
}

export interface QuotationPayload {
  items: QuotationItemPayload[];
  validUntil: string;
  paymentTerms: string;
  notes: string | null;
}
