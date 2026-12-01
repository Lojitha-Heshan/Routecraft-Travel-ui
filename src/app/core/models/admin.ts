import {
  BookingStatus,
  ChargeType,
  Payment,
  PaymentMethod,
  PaymentSummary,
  PaymentType,
} from './booking';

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

export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'ON_TRIP' | 'MAINTENANCE' | 'INACTIVE';

export interface Vehicle {
  id: number;
  registrationNo: string;
  make: string;
  model: string;
  manufactureYear: number;
  colour: string | null;
  passengerCapacity: number;
  description: string | null;
  status: VehicleStatus;
  odometerKm: number | null;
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

export interface Trip {
  id: number;
  bookingId: number;
  bookingReference: string;
  status: TripStatus;
  vehicleId: number | null;
  vehicleRegistrationNo: string | null;
  driverId: number | null;
  driverName: string | null;
  driverPhone: string | null;
  pickupLocation: string;
  destinations: string[];
  scheduledStart: string | null;
  scheduledEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  completionNotes: string | null;
}

export interface Driver {
  id: number;
  fullName: string;
  phone: string;
  licenceNo: string;
  licenceExpiry: string;
  notes: string | null;
  active: boolean;
}

export type ExpenseCategory =
  'FUEL' | 'PARKING' | 'TOLL' | 'MEALS' | 'ACCOMMODATION' | 'REPAIR' | 'MISCELLANEOUS';

export interface ExpensePayload {
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  description: string;
  receiptRef: string | null;
}

export interface ExpenseCorrectionPayload extends ExpensePayload {
  reason: string;
}

export interface Expense extends ExpensePayload {
  id: number;
  tripId: number;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TripProfit {
  tripId: number;
  bookingReference: string;
  currency: string;
  revenue: number;
  collected: number;
  totalExpenses: number;
  estimatedProfit: number;
  expensesByCategory: Record<string, number>;
  note: string;
}

export interface PaymentPayload {
  paymentType: PaymentType;
  method: PaymentMethod;
  amount: number;
  paidAt: string;
  referenceNo: string | null;
  notes: string | null;
}

export interface AdminPayment extends Payment {
  notes: string | null;
  recordedBy: string;
  voidReason: string | null;
  createdAt: string;
}

export interface AdminPaymentSummary extends Omit<PaymentSummary, 'payments'> {
  payments: AdminPayment[];
}
export interface OutstandingRow {
  bookingId: number;
  reference: string;
  customerName: string;
  customerPhone: string;
  currency: string;
  agreedTotal: number;
  paid: number;
  outstanding: number;
}

export interface Outstanding {
  unpaidAfterTrip: OutstandingRow[];
  cancelledWithPayments: OutstandingRow[];
}
export interface PendingPayment {
  paymentId: number;
  bookingId: number;
  bookingReference: string;
  customerName: string;
  customerPhone: string;
  currency: string;
  method: PaymentMethod;
  amount: number;
  paidAt: string;
  referenceNo: string | null;
  note: string | null;
  createdAt: string;
  outstanding: number;
}
