const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    months: [],
    monthIndex: 0,
    list: [],
    groupedList: [],
    monthTotal: '0.00'
  },

  onShow() {
    this.initMonths();
  },

  initMonths() {
    const months = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const str = d.toISOString().slice(0, 7);
      months.push(str);
    }
    this.setData({ months, monthIndex: 0 });
    this.loadData(months[0]);
  },

  onMonthChange(e) {
    const idx = e.detail.value;
    this.setData({ monthIndex: idx });
    this.loadData(this.data.months[idx]);
  },

  async loadData(monthStr) {
    const start = `${monthStr}-01`;
    const [y, m] = monthStr.split('-').map(Number);
    const endDay = new Date(y, m, 0).getDate();
    const end = `${monthStr}-${endDay}`;

    const { data } = await db.collection('expenses')
      .where({
        date: _.gte(start).and(_.lte(end))
      })
      .orderBy('date', 'desc')
      .orderBy('createTime', 'desc')
      .get();

    const categoryMap = { food: '🍖', medical: '🏥', supplies: '🧴', service: '✂️', toy: '🎾', other: '📦' };
    const textMap = { food: '食品', medical: '医疗', supplies: '用品', service: '服务', toy: '玩具', other: '其他' };

    const list = data.map(item => ({
      ...item,
      icon: categoryMap[item.category],
      categoryText: textMap[item.category]
    }));

    const groups = {};
    let total = 0;
    list.forEach(item => {
      total += item.amount;
      if (!groups[item.date]) groups[item.date] = { date: item.date, items: [], dayTotal: 0 };
      groups[item.date].items.push(item);
      groups[item.date].dayTotal += item.amount;
    });

    const groupedList = Object.values(groups).map(g => ({
      ...g,
      dayTotal: g.dayTotal.toFixed(2)
    }));

    this.setData({
      list,
      groupedList,
      monthTotal: total.toFixed(2)
    });
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/expense/add/add' });
  }
});