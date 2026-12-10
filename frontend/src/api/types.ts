export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const ROLES = ['USER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

/** Mirrors the backend's JSON. Dates are ISO strings and money is an exact decimal string. */
export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: string;
  totalPrice: string;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking as listed to its owner, with the bits of the event needed to recognise it. */
export interface BookingWithEventDto extends BookingDto {
  event: { name: string; venue: string; dateTime: string };
}

/** What an admin sends to create an event. The price is a JSON number, as the backend expects. */
export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/** Seats are left out on purpose: they change only through add-seats and bookings. */
export type EventUpdate = Partial<Omit<EventInput, 'seatsAvailable'>>;

/** What register returns: a user without any password data. */
export interface PublicUserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}
