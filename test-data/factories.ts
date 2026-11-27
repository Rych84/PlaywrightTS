// test-data/factories.ts
//import { randomUUID } from 'crypto';
const randomUUID = () => Math.random().toString(36).slice(2);
export const buildUser = (overrides = {}) => ({
  name: 'QA User',
  email: `qa+${randomUUID()}@example.com`,
  ...overrides,
});