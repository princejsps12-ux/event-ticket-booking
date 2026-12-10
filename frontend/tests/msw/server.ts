import { setupServer } from 'msw/node';

/** No default handlers: each test declares the exact responses it needs with server.use(...). */
export const server = setupServer();
