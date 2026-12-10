// Point every test at the test database before any app code loads.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://ticket:ticket@localhost:5435/ticket_test?schema=public';
