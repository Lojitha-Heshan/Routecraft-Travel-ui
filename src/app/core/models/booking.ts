export type ServiceType =
  'AIRPORT_TRANSFER' | 'DAY_HIRE' | 'OUTSTATION' | 'MULTI_DAY' | 'EVENT' | 'CUSTOM';

export type BookingStatus =
  | 'REQUESTED'
  | 'UNDER_REVIEW'
  | 'QUOTATION_SENT'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DECLINED'
  | 'CANCELLED';

export type QuotationStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'DECLINED' | 'SUPERSEDED' | 'EXPIRED';

export type ChargeType =
  | 'BASE_HIRE'
  | 'DISTANCE_CHARGE'
  | 'DURATION_CHARGE'
  | 'DRIVER_ALLOWANCE'
  | 'WAITING_TIME'
  | 'OTHER';

export type PaymentType = 'DEPOSIT' | 'PARTIAL' | 'FINAL';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'OTHER';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'VOIDED';
export type PaymentSummaryStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

export interface BookingRequestPayload {
  serviceType: ServiceType;
  pickupDateTime: string;
  pickupLocation: string;
  destinations: string[];
  returnDateTime: string | null;
  passengerCount: number;
  notes: string | null;
  packageId: number | null;
}

export interface Booking {
  id: number;
  reference: string;
  serviceType: ServiceType;
  pickupDateTime: string;
  pickupLocation: string;
  destinations: string[];
  returnDateTime: string | null;
  passengerCount: number;
  notes: string | null;
  status: BookingStatus;
  customerName: string;
  customerPhone: string;
  createdAt: string;
  vehicleId: number | null;
  vehicleRegistrationNo: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  packageId: number | null;
  packageTitle: string | null;
}

export interface QuotationItem {
  chargeType: ChargeType;
  description: string;
  amount: number;
}

// 'createdBy' (staff email) is in the API response but deliberately not modelled or shown
export interface Quotation {
  id: number;
  bookingId: number;
  bookingReference: string;
  version: number;
  status: QuotationStatus;
  currency: string;
  items: QuotationItem[];
  totalAmount: number;
  issueDate: string | null;
  validUntil: string;
  paymentTerms: string;
  notes: string | null;
  sentAt: string | null;
  createdAt: string;
}

// 'recordedBy' (staff email) is likewise not modelled
export interface Payment {
  id: number;
  paymentType: PaymentType;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  paidAt: string;
  referenceNo: string | null;
  voidReason: string | null;
}

export interface PaymentClaimPayload {
  method: PaymentMethod;
  amount: number;
  paidAt: string;
  referenceNo: string | null;
  note: string | null;
}

export interface PaymentSummary {
  bookingId: number;
  bookingReference: string;
  currency: string;
  agreedTotal: number;
  totalPaid: number;
  outstanding: number;
  paymentStatus: PaymentSummaryStatus;
  payments: Payment[];
}
