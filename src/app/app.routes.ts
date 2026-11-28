import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Packages } from './pages/packages/packages';
import { PackageDetail } from './pages/package-detail/package-detail';
import { NotFound } from './pages/not-found/not-found';

export const routes: Routes = [
  { path: '', component: Home, title: 'Routecraft Travel' },
  { path: 'packages', component: Packages, title: 'Tour packages | Routecraft Travel' },
  { path: 'packages/:id', component: PackageDetail, title: 'Package details | Routecraft Travel' },
  { path: '**', component: NotFound, title: 'Page not found | Routecraft Travel' },
];
