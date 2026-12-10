import { TokenPayload } from '../security/TokenService';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware once the bearer token is verified. */
      user?: TokenPayload;
    }
  }
}
