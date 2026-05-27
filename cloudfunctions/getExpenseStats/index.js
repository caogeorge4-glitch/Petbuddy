const cloud = require('wx-server-sdk');
cloud.init();
const db = cloud.database();
const $ = db.command.aggregate;

exports.main = async (event) => {
  const { startDate, endDate } = event;

  const { list } = await db.collection('expenses')
    .aggregate()
    .match({
      date: db.command.gte(startDate).and(db.command.lte(endDate))
    })
    .group({
      _id: '$category',
      total: $.sum('$amount'),
      count: $.sum(1)
    })
    .end();

  return { categoryStats: list };
};