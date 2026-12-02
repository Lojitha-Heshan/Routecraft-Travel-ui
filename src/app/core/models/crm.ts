import { Booking } from './booking';

export interface CustomerSummary {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
  bookingCount: number;
  lastBookingAt: string | null;
  joinedAt: string;
}

export interface CustomerSearch {
  customers: CustomerSummary[];
  mayHaveMore: boolean;
}

export interface CustomerDetail {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  active: boolean;
  joinedAt: string;
  bookings: Booking[];
}

export type ScheduleEntryType = 'BOOKING' | 'MAINTENANCE';

export interface ScheduleEntry {
  type: ScheduleEntryType;
  refId: number;
  label: string;
  start: string;
  end: string;
  status: string;
}

export interface VehicleSchedule {
  vehicleId: number;
  registrationNo: string;
  description: string;
  vehicleStatus: string;
  seats: number;
  entries: ScheduleEntry[];
}

export interface Schedule {
  from: string;
  to: string;
  vehicles: VehicleSchedule[];
}
