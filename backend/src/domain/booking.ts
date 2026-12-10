export const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** The event's price when this was booked, as an exact decimal string (e.g. "49.99"). */
  unitPrice: string;
  /** unitPrice x tickets, as an exact decimal string. */
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

/** A booking as listed to its owner, with the bits of the event they need to recognise it. */
export interface BookingWithEvent extends Booking {
  event: { name: string; venue: string; dateTime: Date };
}

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
}
