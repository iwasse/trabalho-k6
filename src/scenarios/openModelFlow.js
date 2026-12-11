import { sleep } from 'k6';
import exec from 'k6/execution';
import { ENV } from '../config/env.js';
import { getTestDataRow } from '../data/dataLoader.js';
import { randomThinkTime } from '../utils/dataGenerator.js';
import { loginUser, getAuthenticatedProfile } from '../services/authService.js';
import { searchProducts, getProductStock } from '../services/catalogService.js';

export function runOpenModelFlow(setupData) {
  const baseUrl = ENV.BASE_URL;
  const row = getTestDataRow(exec.scenario.iterationInTest);

  const login = loginUser(baseUrl, row.email, row.password);
  const activeToken = login.ok && login.token ? login.token : setupData.adminToken;

  if (activeToken) {
    getAuthenticatedProfile(baseUrl, activeToken);
  }

  sleep(randomThinkTime(0.2, 0.5));

  const fallbackCategory =
    setupData && setupData.categories && setupData.categories.length > 0
      ? setupData.categories[0].name
      : 'Electronics';
  const category = row.category || fallbackCategory;

  searchProducts(baseUrl, row.searchTerm, category);
  getProductStock(baseUrl, row.productId);
}
