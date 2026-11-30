export interface VehiclePayload {
  registrationNo: string;
  make: string;
  model: string;
  manufactureYear: number;
  colour: string | null;
  passengerCapacity: number;
  description: string | null;
}

export interface DriverPayload {
  fullName: string;
  phone: string;
  licenceNo: string;
  licenceExpiry: string;
  notes: string | null;
}

export type MaintenanceType = 'ROUTINE_SERVICE' | 'REPAIR' | 'TYRES' | 'INSPECTION' | 'OTHER';
export type MaintenanceStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
export type DueReason = 'OVERDUE_DATE' | 'DUE_SOON_DATE' | 'OVERDUE_MILEAGE' | 'DUE_SOON_MILEAGE';

export interface MaintenanceRecord {
  id: number;
  vehicleId: number;
  vehicleRegistrationNo: string;
  maintenanceType: MaintenanceType;
  status: MaintenanceStatus;
  scheduledDate: string;
  dueMileageKm: number | null;
  downtimeStart: string | null;
  downtimeEnd: string | null;
  completedDate: string | null;
  mileageKm: number | null;
  cost: number | null;
  provider: string | null;
  notes: string | null;
}

export interface MaintenancePayload {
  vehicleId: number;
  maintenanceType: MaintenanceType;
  scheduledDate: string;
  dueMileageKm: number | null;
  downtimeStart: string | null;
  downtimeEnd: string | null;
  provider: string | null;
  notes: string | null;
}

export interface CompleteMaintenancePayload {
  completedDate: string;
  mileageKm: number;
  cost: number;
  provider: string | null;
  notes: string | null;
}

export interface MaintenanceDue {
  maintenanceId: number;
  vehicleId: number;
  vehicleRegistrationNo: string;
  maintenanceType: MaintenanceType;
  scheduledDate: string;
  dueMileageKm: number | null;
  currentOdometerKm: number | null;
  reason: DueReason;
}
