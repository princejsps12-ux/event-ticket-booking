// Point every test at the test database before any app code loads.
import { TEST_DATABASE_URL } from './test-env';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-jwt-secret-at-least-16-chars';
process.env.JWT_EXPIRES_IN = '1h';
process.env.BCRYPT_COST = '4'; // low cost keeps password hashing fast in tests
process.env.CORS_ORIGIN = 'http://frontend.test'; // the one origin the CORS tests allow
