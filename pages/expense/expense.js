const db = wx.cloud.database();
const _ = db.command;

const COLORS = ['#FF9F43', '#2ECC71', '#3498DB', '#E74C3C', '#9B59B6', '#1ABC9C'];
const CAT_MAP = { food: '食品', medical: '医疗', supplies: '用品', service: '服务', toy: '玩具', other: '其他' };

Page({
  data: {
    months: [],
    monthIndex: 0,
    list: [],
    groupedList: [],
    monthTotal: '0.00',
    summary: { total: '0.00', count: 0, avg: '0.00' },
    categoryData: []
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

    const days = Math.max(1, endDay);
    this.setData({
      list,
      groupedList,
      monthTotal: total.toFixed(2),
      summary: {
        total: total.toFixed(2),
        count: data.length,
        avg: (total / days).toFixed(2)
      }
    });

    this.processCategory(data);
    this.processTrend(start, end, data);
  },

  processCategory(data) {
    const map = {};
    data.forEach(item => {
      map[item.category] = (map[item.category] || 0) + item.amount;
    });

    const total = Object.values(map).reduce((a, b) => a + b, 0);
    const arr = Object.keys(map).map((key, idx) => ({
      category: key,
      name: CAT_MAP[key] || key,
      amount: map[key].toFixed(2),
      percent: total > 0 ? ((map[key] / total) * 100).toFixed(1) : 0,
      color: COLORS[idx % COLORS.length]
    })).sort((a, b) => b.amount - a.amount);

    this.setData({ categoryData: arr });
    this.drawPie(arr, total);
  },

  drawPie(data, total) {
    const ctx = wx.createCanvasContext('pieChart');
    const rpx = wx.getSystemInfoSync().windowWidth / 750;
    const cx = 200 * rpx;
    const cy = 200 * rpx;
    const radius = 160 * rpx;
    const innerRadius = 100 * rpx;

    let startAngle = -Math.PI / 2;
    data.forEach(item => {
      if (total <= 0) return;
      const angle = (parseFloat(item.amount) / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, startAngle + angle);
      ctx.arc(cx, cy, innerRadius, startAngle + angle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = item.color;
      ctx.fill();
      startAngle += angle;
    });

    ctx.setFillStyle('#333');
    ctx.setFontSize(28 * rpx);
    ctx.setTextAlign('center');
    ctx.fillText('¥' + Number(total).toFixed(0), cx, cy - 10 * rpx);
    ctx.setFontSize(20 * rpx);
    ctx.setFillStyle('#999');
    ctx.fillText('总支出', cx, cy + 24 * rpx);

    ctx.draw();
  },

  processTrend(startStr, endStr, data) {
    const months = [];
    const monthTotals = {};
    let d = new Date(startStr);
    const endDate = new Date(endStr);
    while (d <= endDate) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!months.includes(key)) {
        months.push(key);
        monthTotals[key] = 0;
      }
      d.setMonth(d.getMonth() + 1);
    }

    data.forEach(item => {
      const key = item.date.slice(0, 7);
      if (monthTotals[key] !== undefined) {
        monthTotals[key] += item.amount;
      }
    });

    const values = months.map(m => monthTotals[m]);
    this.drawLine(months, values);
  },

  drawLine(labels, values) {
    const ctx = wx.createCanvasContext('lineChart');
    const info = wx.getSystemInfoSync();
    const rpx = info.windowWidth / 750;
    const width = info.windowWidth - 80 * rpx;
    const height = 400 * rpx;
    const padding = 60 * rpx;

    const maxVal = Math.max(...values, 1);
    const points = values.map((val, idx) => ({
      x: padding + (idx / (labels.length - 1 || 1)) * (width - padding * 2),
      y: height - padding - (val / maxVal) * (height - padding * 2)
    }));

    ctx.setStrokeStyle('#eee');
    ctx.setLineWidth(1);
    for (let i = 0; i <= 4; i++) {
      const y = padding + (i / 4) * (height - padding * 2);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    if (points.length > 0) {
      ctx.beginPath();
      ctx.setStrokeStyle('#FF9F43');
      ctx.setLineWidth(3);
      ctx.moveTo(points[0].x, points[0].y);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(points[0].x, height - padding);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, height - padding);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, padding, 0, height - padding);
      grad.addColorStop(0, 'rgba(255,159,67,0.2)');
      grad.addColorStop(1, 'rgba(255,159,67,0)');
      ctx.fillStyle = grad;
      ctx.fill();

      points.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.setFillStyle('#FF9F43');
        ctx.fill();
        ctx.setStrokeStyle('#fff');
        ctx.setLineWidth(2);
        ctx.stroke();
      });
    }

    ctx.setFillStyle('#999');
    ctx.setFontSize(22 * rpx);
    ctx.setTextAlign('center');
    labels.forEach((label, idx) => {
      const short = label.slice(5) + '月';
      ctx.fillText(short, points[idx]?.x || padding, height - 20 * rpx);
    });

    ctx.draw();
  },

  goAdd() {
    wx.navigateTo({ url: '/pages/expense/add/add' });
  }
});

// 导出空对象，确保模块被识别
module.exports = {};
