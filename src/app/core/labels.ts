import {
  BookingStatus,
  ChargeType,
  PaymentMethod,
  PaymentSummaryStatus,
  PaymentType,
  Quotation,
  ServiceType,
} from './models/booking';
import { todayIso } from './date-utils';
import { ExpenseCategory } from './models/admin';
import { VehicleStatus } from './models/admin';
import { DueReason, MaintenanceStatus, MaintenanceType } from './models/fleet';

export const SERVICE_TYPES: { value: ServiceType; label: string }[] = [
  { value: 'AIRPORT_TRANSFER', label: 'Airport transfer' },
  { value: 'DAY_HIRE', label: 'Day hire' },
  { value: 'OUTSTATION', label: 'Outstation trip' },
  { value: 'MULTI_DAY', label: 'Multi-day trip' },
  { value: 'EVENT', label: 'Event transport' },
  { value: 'CUSTOM', label: 'Custom journey' },
];

export const SERVICE_LABEL: Record<ServiceType, string> = {
  AIRPORT_TRANSFER: 'Airport transfer',
  DAY_HIRE: 'Day hire',
  OUTSTATION: 'Outstation trip',
  MULTI_DAY: 'Multi-day trip',
  EVENT: 'Event transport',
  CUSTOM: 'Custom journey',
};

export const STATUS_INFO: Record<BookingStatus, { label: string; badge: string; meaning: string }> =
  {
    REQUESTED: {
      label: 'Request received',
      badge: 'bg-secondary-subtle text-secondary-emphasis',
      meaning: 'We have your request and will review it soon.',
    },
    UNDER_REVIEW: {
      label: 'Under review',
      badge: 'bg-info-subtle text-info-emphasis',
      meaning: 'We are checking availability and preparing your quotation.',
    },
    QUOTATION_SENT: {
      label: 'Quotation ready',
      badge: 'bg-warning-subtle text-warning-emphasis',
      meaning: 'Your quotation is ready. Please review it and accept or decline.',
    },
    CONFIRMED: {
      label: 'Confirmed',
      badge: 'bg-success-subtle text-success-emphasis',
      meaning: 'Your trip is confirmed.',
    },
    IN_PROGRESS: {
      label: 'In progress',
      badge: 'bg-primary-subtle text-primary-emphasis',
      meaning: 'Your trip is under way.',
    },
    COMPLETED: {
      label: 'Completed',
      badge: 'bg-dark-subtle text-dark-emphasis',
      meaning: 'This trip is complete. Thank you for travelling with us.',
    },
    DECLINED: {
      label: 'Declined',
      badge: 'bg-danger-subtle text-danger-emphasis',
      meaning: 'We could not take this request. You are welcome to send a new one.',
    },
    CANCELLED: {
      label: 'Cancelled',
      badge: 'bg-secondary-subtle text-secondary-emphasis',
      meaning: 'This booking was cancelled.',
    },
  };

export const CHARGE_LABEL: Record<ChargeType, string> = {
  BASE_HIRE: 'Base hire',
  DISTANCE_CHARGE: 'Distance charge',
  DURATION_CHARGE: 'Duration charge',
  DRIVER_ALLOWANCE: 'Driver allowance',
  WAITING_TIME: 'Waiting time',
  OTHER: 'Other',
};

export const PAYMENT_TYPE_LABEL: Record<PaymentType, string> = {
  DEPOSIT: 'Deposit',
  PARTIAL: 'Partial payment',
  FINAL: 'Full or final payment',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  OTHER: 'Other',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentSummaryStatus, string> = {
  UNPAID: 'Unpaid',
  PARTIALLY_PAID: 'Partly paid',
  PAID: 'Paid in full',
};

export function isQuotationExpired(q: Quotation): boolean {
  return q.validUntil < todayIso();
}

export function quotationLabel(q: Quotation): string {
  if (q.status === 'SENT' && isQuotationExpired(q)) return 'Expired';
  switch (q.status) {
    case 'SENT':
      return 'Awaiting your reply';
    case 'ACCEPTED':
      return 'Accepted';
    case 'DECLINED':
      return 'Declined';
    case 'SUPERSEDED':
      return 'Replaced by a newer quotation';
    case 'EXPIRED':
      return 'No longer valid';
    default:
      return 'Draft';
  }
}

export function quotationBadge(q: Quotation): string {
  if (q.status === 'SENT' && isQuotationExpired(q))
    return 'bg-secondary-subtle text-secondary-emphasis';
  switch (q.status) {
    case 'SENT':
      return 'bg-warning-subtle text-warning-emphasis';
    case 'ACCEPTED':
      return 'bg-success-subtle text-success-emphasis';
    case 'DECLINED':
      return 'bg-danger-subtle text-danger-emphasis';
    default:
      return 'bg-secondary-subtle text-secondary-emphasis';
  }
}

export const CHARGE_TYPES: { value: ChargeType; label: string }[] = [
  { value: 'BASE_HIRE', label: 'Base hire' },
  { value: 'DISTANCE_CHARGE', label: 'Distance charge' },
  { value: 'DURATION_CHARGE', label: 'Duration charge' },
  { value: 'DRIVER_ALLOWANCE', label: 'Driver allowance' },
  { value: 'WAITING_TIME', label: 'Waiting time' },
  { value: 'OTHER', label: 'Other' },
];

export const TRIP_STATUS_LABEL: Record<string, string> = {
  PLANNED: 'Planned',
  READY: 'Ready',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

/** Staff-facing wording (the customer-facing versions are above). */
export function adminQuotationLabel(q: Quotation): string {
  switch (q.status) {
    case 'DRAFT':
      return 'Draft';
    case 'SENT':
      return 'Sent, awaiting customer';
    case 'ACCEPTED':
      return 'Accepted by customer';
    case 'DECLINED':
      return 'Declined by customer';
    case 'SUPERSEDED':
      return 'Replaced by a newer version';
    default:
      return 'Closed';
  }
}

export function adminQuotationBadge(q: Quotation): string {
  switch (q.status) {
    case 'SENT':
      return 'bg-warning-subtle text-warning-emphasis';
    case 'ACCEPTED':
      return 'bg-success-subtle text-success-emphasis';
    case 'DECLINED':
      return 'bg-danger-subtle text-danger-emphasis';
    default:
      return 'bg-secondary-subtle text-secondary-emphasis';
  }
}

export const TRIP_BADGE: Record<string, string> = {
  PLANNED: 'bg-secondary-subtle text-secondary-emphasis',
  READY: 'bg-info-subtle text-info-emphasis',
  IN_PROGRESS: 'bg-primary-subtle text-primary-emphasis',
  COMPLETED: 'bg-dark-subtle text-dark-emphasis',
  CANCELLED: 'bg-danger-subtle text-danger-emphasis',
};

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'FUEL', label: 'Fuel' },
  { value: 'PARKING', label: 'Parking' },
  { value: 'TOLL', label: 'Toll' },
  { value: 'MEALS', label: 'Meals' },
  { value: 'ACCOMMODATION', label: 'Accommodation' },
  { value: 'REPAIR', label: 'Repair' },
  { value: 'MISCELLANEOUS', label: 'Miscellaneous' },
];

export const EXPENSE_LABEL: Record<ExpenseCategory, string> = {
  FUEL: 'Fuel',
  PARKING: 'Parking',
  TOLL: 'Toll',
  MEALS: 'Meals',
  ACCOMMODATION: 'Accommodation',
  REPAIR: 'Repair',
  MISCELLANEOUS: 'Miscellaneous',
};

export const PAYMENT_TYPES: { value: PaymentType; label: string }[] = [
  { value: 'DEPOSIT', label: 'Deposit' },
  { value: 'PARTIAL', label: 'Partial payment' },
  { value: 'FINAL', label: 'Full or final payment' },
];

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'OTHER', label: 'Other' },
];

export const VEHICLE_STATUSES: { value: VehicleStatus; label: string }[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'RESERVED', label: 'Reserved' },
  { value: 'ON_TRIP', label: 'On a trip' },
  { value: 'MAINTENANCE', label: 'In maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  ON_TRIP: 'On a trip',
  MAINTENANCE: 'In maintenance',
  INACTIVE: 'Inactive',
};

export const VEHICLE_BADGE: Record<VehicleStatus, string> = {
  AVAILABLE: 'bg-success-subtle text-success-emphasis',
  RESERVED: 'bg-info-subtle text-info-emphasis',
  ON_TRIP: 'bg-primary-subtle text-primary-emphasis',
  MAINTENANCE: 'bg-warning-subtle text-warning-emphasis',
  INACTIVE: 'bg-secondary-subtle text-secondary-emphasis',
};

export const MAINTENANCE_TYPES: { value: MaintenanceType; label: string }[] = [
  { value: 'ROUTINE_SERVICE', label: 'Routine service' },
  { value: 'REPAIR', label: 'Repair' },
  { value: 'TYRES', label: 'Tyres' },
  { value: 'INSPECTION', label: 'Inspection' },
  { value: 'OTHER', label: 'Other' },
];

export const MAINTENANCE_TYPE_LABEL: Record<MaintenanceType, string> = {
  ROUTINE_SERVICE: 'Routine service',
  REPAIR: 'Repair',
  TYRES: 'Tyres',
  INSPECTION: 'Inspection',
  OTHER: 'Other',
};

export const MAINTENANCE_STATUS_LABEL: Record<MaintenanceStatus, string> = {
  SCHEDULED: 'Scheduled',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const MAINTENANCE_STATUS_BADGE: Record<MaintenanceStatus, string> = {
  SCHEDULED: 'bg-info-subtle text-info-emphasis',
  COMPLETED: 'bg-success-subtle text-success-emphasis',
  CANCELLED: 'bg-secondary-subtle text-secondary-emphasis',
};

export const DUE_REASON: Record<DueReason, { label: string; badge: string }> = {
  OVERDUE_DATE: { label: 'Overdue', badge: 'bg-danger-subtle text-danger-emphasis' },
  DUE_SOON_DATE: { label: 'Due soon', badge: 'bg-warning-subtle text-warning-emphasis' },
  OVERDUE_MILEAGE: { label: 'Overdue by mileage', badge: 'bg-danger-subtle text-danger-emphasis' },
  DUE_SOON_MILEAGE: {
    label: 'Due soon by mileage',
    badge: 'bg-warning-subtle text-warning-emphasis',
  },
};
