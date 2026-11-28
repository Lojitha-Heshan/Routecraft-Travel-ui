import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <div class="text-center py-5">
      <h1 class="h3">No access</h1>
      <p class="text-secondary">You do not have permission to open this page.</p>
      <a routerLink="/" class="btn btn-outline-primary">Back to home</a>
    </div>
  `,
})
export class Forbidden {}
