import { Request, Response } from 'express';
import { LoginBody, RegisterBody } from '../schemas/authSchemas';
import { AuthService } from '../services/AuthService';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request<object, unknown, RegisterBody>, res: Response): Promise<void> => {
    res.status(201).json(await this.authService.register(req.body));
  };

  login = async (req: Request<object, unknown, LoginBody>, res: Response): Promise<void> => {
    res.status(200).json(await this.authService.login(req.body));
  };
}
