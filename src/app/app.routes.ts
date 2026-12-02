import { Routes } from '@angular/router';
import { guestGuard, roleGuard } from './core/auth.guards';
import { Account } from './pages/account/account';
import { AdminBookingDetail } from './pages/admin/admin-booking-detail/admin-booking-detail';
import { AdminBookings } from './pages/admin/admin-bookings/admin-bookings';
import { AdminDashboard } from './pages/admin/admin-dashboard/admin-dashboard';
import { AdminLayout } from './pages/admin/admin-layout/admin-layout';
import { BookRequest } from './pages/book-request/book-request';
import { BookingDetail } from './pages/booking-detail/booking-detail';
import { Forbidden } from './pages/forbidden/forbidden';
import { Home } from './pages/home/home';
import { Login } from './pages/login/login';
import { NotFound } from './pages/not-found/not-found';
import { PackageDetail } from './pages/package-detail/package-detail';
import { Packages } from './pages/packages/packages';
import { Register } from './pages/register/register';
import { AdminTripDetail } from './pages/admin/admin-trip-detail/admin-trip-detail';
import { AdminTrips } from './pages/admin/admin-trips/admin-trips';
import { AdminDrivers } from './pages/admin/admin-drivers/admin-drivers';
import { AdminMaintenance } from './pages/admin/admin-maintenance/admin-maintenance';
import { AdminReports } from './pages/admin/admin-reports/admin-reports';
import { AdminVehicles } from './pages/admin/admin-vehicles/admin-vehicles';
import { AdminPackages } from './pages/admin/admin-packages/admin-packages';
import { AdminCustomerDetail } from './pages/admin/admin-customer-detail/admin-customer-detail';
import { AdminCustomers } from './pages/admin/admin-customers/admin-customers';
import { AdminSchedule } from './pages/admin/admin-schedule/admin-schedule';


export const routes: Routes = [
  { path: '', component: Home, title: 'Routecraft Travel' },
  { path: 'packages', component: Packages, title: 'Tour packages | Routecraft Travel' },
  { path: 'packages/:id', component: PackageDetail, title: 'Package details | Routecraft Travel' },
  {
    path: 'login',
    component: Login,
    canActivate: [guestGuard],
    title: 'Log in | Routecraft Travel',
  },
  {
    path: 'register',
    component: Register,
    canActivate: [guestGuard],
    title: 'Register | Routecraft Travel',
  },
  {
    path: 'book',
    component: BookRequest,
    canActivate: [roleGuard('CUSTOMER')],
    title: 'Request a quote | Routecraft Travel',
  },
  {
    path: 'account',
    component: Account,
    canActivate: [roleGuard('CUSTOMER')],
    title: 'My bookings | Routecraft Travel',
  },
  {
    path: 'account/bookings/:id',
    component: BookingDetail,
    canActivate: [roleGuard('CUSTOMER')],
    title: 'Booking | Routecraft Travel',
  },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [roleGuard('ADMIN')],
    children: [
      { path: '', component: AdminDashboard, title: 'Dashboard | Routecraft Admin' },
      { path: 'bookings', component: AdminBookings, title: 'Bookings | Routecraft Admin' },
      { path: 'bookings/:id', component: AdminBookingDetail, title: 'Booking | Routecraft Admin' },
      { path: 'trips', component: AdminTrips, title: 'Trips | Routecraft Admin' },
      { path: 'trips/:id', component: AdminTripDetail, title: 'Trip | Routecraft Admin' },
      { path: 'vehicles', component: AdminVehicles, title: 'Vehicles | Routecraft Admin' },
      { path: 'drivers', component: AdminDrivers, title: 'Drivers | Routecraft Admin' },
      { path: 'maintenance', component: AdminMaintenance, title: 'Maintenance | Routecraft Admin' },
      { path: 'reports', component: AdminReports, title: 'Reports | Routecraft Admin' },
      { path: 'packages', component: AdminPackages, title: 'Packages | Routecraft Admin' },
      { path: 'customers', component: AdminCustomers, title: 'Customers | Routecraft Admin' },
      {
        path: 'customers/:id',
        component: AdminCustomerDetail,
        title: 'Customer | Routecraft Admin',
      },
      { path: 'schedule', component: AdminSchedule, title: 'Schedule | Routecraft Admin' },
    ],
  },
  { path: 'forbidden', component: Forbidden, title: 'No access | Routecraft Travel' },
  { path: '**', component: NotFound, title: 'Page not found | Routecraft Travel' },
];
