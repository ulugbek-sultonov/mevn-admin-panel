const DAY = 24 * 60 * 60 * 1000;

// Dashboard counters for any model with timestamps.
export async function createdStats(Model) {
  const now = Date.now();
  const [total, last24h, last3d] = await Promise.all([
    Model.countDocuments(),
    Model.countDocuments({createdAt: {$gte: new Date(now - DAY)}}),
    Model.countDocuments({createdAt: {$gte: new Date(now - 3 * DAY)}}),
  ]);
  return {total, last24h, last3d};
}
