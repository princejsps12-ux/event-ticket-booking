import { execSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './test-env';

// Runs once before all suites: bring the (tmpfs) test database up to the latest schema.
export default function globalSetup(): void {
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
