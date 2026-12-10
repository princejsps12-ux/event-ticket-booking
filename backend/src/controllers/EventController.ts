import { Request, Response } from 'express';
import {
  AddSeatsBody,
  CreateEventBody,
  SearchEventsQuery,
  UpdateEventBody,
} from '../schemas/eventSchemas';
import { EventService } from '../services/EventService';

type WithId = { id: string };

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request<object, unknown, CreateEventBody>, res: Response): Promise<void> => {
    res.status(201).json(await this.eventService.create(req.body));
  };

  update = async (req: Request<WithId, unknown, UpdateEventBody>, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.update(req.params.id, req.body));
  };

  addSeats = async (req: Request<WithId, unknown, AddSeatsBody>, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.addSeats(req.params.id, req.body.seats));
  };

  delete = async (req: Request<WithId>, res: Response): Promise<void> => {
    await this.eventService.delete(req.params.id);
    res.status(204).send();
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.listUpcoming());
  };

  /** validateQuery leaves the parsed query on res.locals (Express 5 makes req.query read-only). */
  search = async (
    _req: Request,
    res: Response<unknown, { query: SearchEventsQuery }>,
  ): Promise<void> => {
    res.status(200).json(await this.eventService.search(res.locals.query));
  };
}
