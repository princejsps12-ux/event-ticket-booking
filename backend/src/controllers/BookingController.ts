import { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { BookTicketsBody } from '../schemas/bookingSchemas';
import { BookingService } from '../services/BookingService';

/** authenticate guarantees req.user on every booking route; this just narrows the type. */
function currentUserId(req: Request): string {
  if (!req.user) throw new UnauthorizedError();
  return req.user.userId;
}

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  listForUser = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.bookingService.listForUser(currentUserId(req)));
  };

  cancel = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    res.status(200).json(await this.bookingService.cancel(currentUserId(req), req.params.id));
  };

  book = async (
    req: Request<{ id: string }, unknown, BookTicketsBody>,
    res: Response,
  ): Promise<void> => {
    const booking = await this.bookingService.book(
      currentUserId(req),
      req.params.id,
      req.body.tickets,
    );
    res.status(201).json(booking);
  };
}
