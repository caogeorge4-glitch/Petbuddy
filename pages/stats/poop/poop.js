const db = wx.cloud.database();
const _ = db.command;

const STATUS_COLORS = ['#E74C3C', '#E67E22', '#F1C40F', '#2ECC71', '#27AE60'];
const STATUS_TEXTS = ['很差', '较差', '一般', '良好', '优秀'];
const COLOR_MAP = { brown: '棕色', black: '黑色', green: '绿色', red: '带血', other: '其他' };

Page({
  data: {
    petList: [],
    petIndex: 0,
    selectedDate: '',
    todayRecords: [],
    calendarDays: []
  },

  onShow() {
    const today = new Date().toISOString().split('T')[0];
    this.setData({ selectedDate: today });
    this.loadPets();
  },

  async loadPets() {
    const { data } = await db.collection('pets').get();
    this.setData({ petList: data });
    if (data.length > 0) {
      this.loadData(data[0]._id);
    }
  },

  onPetChange(e) {
    const idx = e.detail.value;
    this.setData({ petIndex: idx });
    this.loadData(this.data.petList[idx]._id);
  },

  onDateChange(e) {
    const date = e.detail.value;
    this.setData({ selectedDate: date });
    if (this.data.petList.length > 0) {
      this.loadDayData(this.data.petList[this.data.petIndex]._id, date);
    }
  },

  async loadData(petId) {
    await this.loadDayData(petId, this.data.selectedDate);
    await this.loadCalendarData(petId);
    await this.loadTrendData(petId);
  },

  async loadDayData(petId, date) {
    const dateStart = new Date(date + 'T00:00:00');
    const dateEnd = new Date(date + 'T23:59:59');

    const { data } = await db.collection('records')
      .where({
        petId: petId,
        type: 'poop',
        createTime: _.gte(dateStart).and(_.lte(dateEnd))
      })
      .orderBy('createTime', 'asc')
      .get();

    const records = data.map(item => ({
      ...item,
      time: new Date(item.createTime).toLocaleTimeString('zh-CN', {hour: '2-digit', minute:'2-digit'}),
      statusColor: STATUS_COLORS[(item.status || 3) - 1],
      statusText: STATUS_TEXTS[(item.status || 3) - 1],
      colorText: COLOR_MAP[item.color] || item.color
    }));

    this.setData({ todayRecords: records });
  },

  async loadCalendarData(petId) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(year, month, 1 - firstDay.getDay());
    const endDate = new Date(year, month + 1, 6 - lastDay.getDay());

    const { data } = await db.collection('records')
      .where({
        petId: petId,
        type: 'poop',
        createTime: _.gte(startDate).and(_.lte(endDate))
      })
      .get();

    // 按日期分组计算平均状态
    const dayMap = {};
    data.forEach(item => {
      const date = new Date(item.createTime).toISOString().split('T')[0];
      if (!dayMap[date]) dayMap[date] = { total: 0, count: 0 };
      dayMap[date].total += item.status || 3;
      dayMap[date].count += 1;
    });

    const days = [];
    const today = new Date().toISOString().split('T')[0];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const dayData = dayMap[dateStr];
      const avgStatus = dayData ? Math.round(dayData.total / dayData.count) : 0;

      days.push({
        date: dateStr,
        day: d.getDate(),
        hasRecord: !!dayData,
        avgStatus: avgStatus,
        statusColor: avgStatus > 0 ? STATUS_COLORS[avgStatus - 1] : '',
        isToday: dateStr === today
      });
    }

    this.setData({ calendarDays: days });
  },

  async loadTrendData(petId) {
    const now = new Date();
    const startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const { data } = await db.collection('records')
      .where({
        petId: petId,
        type: 'poop',
        createTime: _.gte(startDate)
      })
      .orderBy('createTime', 'asc')
      .get();

    // 按日期分组取平均
    const dayMap = {};
    data.forEach(item => {
      const date = new Date(item.createTime).toISOString().split('T')[0];
      if (!dayMap[date]) dayMap[date] = { total: 0, count: 0 };
      dayMap[date].total += item.status || 3;
      dayMap[date].count += 1;
    });

    const trendData = Object.keys(dayMap).map(date => ({
      date: date.slice(5),
      avgStatus: Math.round(dayMap[date].total / dayMap[date].count)
    }));

    this.drawChart(trendData);
  },

  drawChart(data) {
    const ctx = wx.createCanvasContext('poopChart');
    const info = wx.getSystemInfoSync();
    const rpx = info.windowWidth / 750;
    const width = info.windowWidth - 80 * rpx;
    const height = 400 * rpx;
    const padding = 60 * rpx;

    const points = data.map((item, idx) => ({
      x: padding + (idx / (data.length - 1 || 1)) * (width - padding * 2),
      y: height - padding - (item.avgStatus / 5) * (height - padding * 2),
      label: item.date
    }));

    // 网格
    ctx.setStrokeStyle('#eee');
    ctx.setLineWidth(1);
    for (let i = 0; i <= 5; i++) {
      const y = padding + (i / 5) * (height - padding * 2);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // 折线
    if (points.length > 0) {
      ctx.beginPath();
      ctx.setStrokeStyle('#2ECC71');
      ctx.setLineWidth(3);
      ctx.moveTo(points[0].x, points[0].y);
      points.forEach(p => ctx.lineTo(p.x, p.y));
      ctx.stroke();

      // 数据点
      points.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.setFillStyle('#2ECC71');
        ctx.fill();
        ctx.setStrokeStyle('#fff');
        ctx.setLineWidth(2);
        ctx.stroke();
      });
    }

    // X轴标签
    ctx.setFillStyle('#999');
    ctx.setFontSize(22 * rpx);
    ctx.setTextAlign('center');
    points.forEach((p, idx) => {
      ctx.fillText(p.label, p.x, height - 20 * rpx);
    });

    ctx.draw();
  },

  onDayClick(e) {
    const date = e.currentTarget.dataset.date;
    this.setData({ selectedDate: date });
    if (this.data.petList.length > 0) {
      this.loadDayData(this.data.petList[this.data.petIndex]._id, date);
    }
  }
});