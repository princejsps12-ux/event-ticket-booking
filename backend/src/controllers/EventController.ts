import { Request, Response } from 'express';
import { EventService } from '../services/EventService';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.create(req.body);
    res.status(201).json(event);
  };
}
