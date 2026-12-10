export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ticket:ticket@localhost:5435/ticket_test?schema=public';
