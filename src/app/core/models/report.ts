export interface BookingReport {
  from: string;
  to: string;
  total: number;
  byStatus: Record<string, number>;
}

export interface TripProfitRow {
  tripId: number;
  bookingReference: string;
  completedOn: string;
  revenue: number;
  expenses: number;
  estimatedProfit: number;
}

export interface FinanceReport {
  from: string;
  to: string;
  currency: string;
  collected: number;
  collectedByMethod: Record<string, number>;
  recordedExpenses: number;
  expensesByCategory: Record<string, number>;
  netCashMovement: number;
  completedTrips: TripProfitRow[];
  estimatedProfitOfCompletedTrips: number;
  note: string;
}
