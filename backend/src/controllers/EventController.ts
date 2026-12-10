import { Request, Response } from 'express';
import { EventService } from '../services/EventService';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.create(req.body);
    res.status(201).json(event);
  };

  update = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.update(req.params.id, req.body));
  };

  addSeats = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.addSeats(req.params.id, req.body.seats));
  };

  remove = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    await this.eventService.delete(req.params.id);
    res.status(204).send();
  };

  list = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.listUpcoming());
  };

  search = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.eventService.search(res.locals.query));
  };
}
