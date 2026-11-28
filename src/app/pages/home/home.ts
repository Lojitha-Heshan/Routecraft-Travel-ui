import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Service {
  title: string;
  description: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  protected readonly services: Service[] = [
    { title: 'Airport transfer', description: 'One-way or return pickup and drop-off, on time.' },
    { title: 'Day hire', description: 'A van and driver for the day, for an agreed duration.' },
    { title: 'Outstation trips', description: 'Travel beyond the normal service area.' },
    { title: 'Multi-day tours', description: 'Island tours with an agreed itinerary.' },
    { title: 'Events', description: 'Weddings, functions, family and corporate events.' },
    { title: 'Custom journeys', description: 'Tell us your route and schedule and we will quote.' },
  ];
}
