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

// Daily creation counts in Asia/Tashkent for the last `days` days (sparse: only days with data).
export async function createdByDay(Model, days = 90) {
  const since = new Date(Date.now() - days * DAY);
  const rows = await Model.aggregate([
    {$match: {createdAt: {$gte: since}}},
    {
      $group: {
        _id: {$dateToString: {format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Tashkent"}},
        count: {$sum: 1},
      },
    },
    {$sort: {_id: 1}},
  ]);
  return rows.map(({_id, count}) => ({date: _id, count}));
}
