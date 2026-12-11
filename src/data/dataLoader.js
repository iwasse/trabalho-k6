import { SharedArray } from 'k6/data';

export const testUsers = new SharedArray('ecommerce-test-users', () => {
  return JSON.parse(open('./users.json'));
});

export function getTestDataRow(index) {
  const safeIndex = Math.abs(index) % testUsers.length;
  return testUsers[safeIndex];
}
