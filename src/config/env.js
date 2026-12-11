export const ENV = {
  BASE_URL: __ENV.BASE_URL || 'http://localhost:3000',
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',
  THINK_TIME_MIN: Number(__ENV.THINK_TIME_MIN || 1.0),
  THINK_TIME_MAX: Number(__ENV.THINK_TIME_MAX || 1.8),
  CLOSED_TARGET_VUS: Number(__ENV.CLOSED_TARGET_VUS || 3),
  OPEN_PEAK_RPS: Number(__ENV.OPEN_PEAK_RPS || 6),
};

export function buildOptions() {
  const closedPeakVUs = Math.max(1, ENV.CLOSED_TARGET_VUS);
  const openPeakRate = Math.max(1, ENV.OPEN_PEAK_RPS);

  return {
    scenarios: {
      closed_model_checkout: {
        executor: 'ramping-vus',
        exec: 'closedModelScenario',
        startVUs: 0,
        stages: [
          { duration: '5s', target: closedPeakVUs },  
          { duration: '15s', target: closedPeakVUs }, 
          { duration: '5s', target: 0 },            
        ],
        gracefulRampDown: '5s',
      },

      open_model_catalog: {
        executor: 'ramping-arrival-rate',
        exec: 'openModelScenario',
        startTime: '27s',
        startRate: 1,
        timeUnit: '1s',
        preAllocatedVUs: Math.max(5, openPeakRate * 2),
        maxVUs: Math.max(15, openPeakRate * 4),
        stages: [
          { duration: '5s', target: openPeakRate },   
          { duration: '10s', target: openPeakRate },  
          { duration: '5s', target: 1 },              
        ],
      },
    },

    thresholds: {
      http_req_failed: ['rate<0.01'],
      http_req_duration: ['p(95)<500', 'p(99)<1000'],
      checks: ['rate>0.99'],
      auth_register_duration: ['p(95)<500'],
      auth_login_duration: ['p(95)<400'],
      product_search_duration: ['p(95)<400'],
      order_creation_duration: ['p(95)<500'],
      auth_success_rate: ['rate>0.99'],
      checkout_success_rate: ['rate>0.98'],
    },
  };
}
