import exec from 'k6/execution';

export function generateUniqueUser() {
  const vuId = exec.vu.idInTest || 0;
  const iterId = exec.vu.iterationInScenario || 0;
  const timestamp = Date.now();
  const randomSuffix = Math.floor(Math.random() * 100000);

  return {
    name: `Usuario Perf VU${vuId} I${iterId}`,
    email: `perf.vu${vuId}.it${iterId}.${timestamp}.${randomSuffix}@ecommerce.local`,
    password: `Pass#${vuId}${randomSuffix}`,
  };
}

export function generateUniqueCategoryName() {
  const vuId = exec.vu.idInTest || 0;
  const randomSuffix = Math.floor(Math.random() * 100000);
  return `PerfCat_${vuId}_${Date.now()}_${randomSuffix}`;
}

export function randomThinkTime(min, max) {
  if (max <= min) {
    return min;
  }
  return min + Math.random() * (max - min);
}
