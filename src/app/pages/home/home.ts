import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/site-info';

interface Service {
  icon: string;
  title: string;
  description: string;
}

interface Step {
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
  protected readonly site = SITE;

  protected readonly services: Service[] = [
    {
      icon: 'bi-airplane',
      title: 'Airport transfers',
      description: 'One-way or return pickup and drop-off, timed to your flight.',
    },
    {
      icon: 'bi-clock',
      title: 'Day hire',
      description: 'A van and driver for the day, for as long as you agree.',
    },
    {
      icon: 'bi-signpost-split',
      title: 'Outstation trips',
      description: 'Travel beyond the usual service area, with a fixed plan.',
    },
    {
      icon: 'bi-calendar3',
      title: 'Multi-day tours',
      description: 'Island tours built around your itinerary.',
    },
    {
      icon: 'bi-people',
      title: 'Events',
      description: 'Weddings, family functions and corporate events.',
    },
    {
      icon: 'bi-map',
      title: 'Custom journeys',
      description: 'Give us the route and schedule and we will quote it.',
    },
  ];

  protected readonly steps: Step[] = [
    {
      title: 'Send your request',
      description: 'Dates, pickup point, destinations and number of passengers.',
    },
    {
      title: 'Get a quotation',
      description: 'We check availability and reply with an itemised price.',
    },
    {
      title: 'Accept and confirm',
      description: 'Accept the quotation and we confirm your van and driver.',
    },
    { title: 'Travel', description: 'Your driver meets you at the pickup point.' },
  ];
}
