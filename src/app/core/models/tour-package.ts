export interface TourPackage {
  id: number;
  title: string;
  description: string;
  durationDays: number;
  destinations: string[];
  inclusions: string[];
  exclusions: string[];
  indicativePrice: number;
  currency: string;
  priceNote: string;
  published: boolean;
  updatedAt: string;
}
export interface PackagePayload {
  title: string;
  description: string;
  durationDays: number;
  destinations: string[];
  inclusions: string[];
  exclusions: string[];
  indicativePrice: number;
}
