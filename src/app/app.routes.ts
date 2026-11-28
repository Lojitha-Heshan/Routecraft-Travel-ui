import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Packages } from './pages/packages/packages';
import { NotFound } from './pages/not-found/not-found';

export const routes: Routes = [
  { path: '', component: Home, title: 'DriveWise Travel' },
  { path: 'packages', component: Packages, title: 'Tour packages | DriveWise' },
  { path: '**', component: NotFound, title: 'Page not found | DriveWise' },
];
