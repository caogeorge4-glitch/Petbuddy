const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    petList: [],
    petIndex: 0,
    ranges: ['按月统计', '按年统计'],
    rangeIndex: 0,
    summary: { totalCount: 0, totalDuration: 0, avgDuration: 0 },
    detailList: []
  },

  onShow() {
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

  onRangeChange(e) {
    this.setData({ rangeIndex: e.detail.value });
    if (this.data.petList.length > 0) {
      this.loadData(this.data.petList[this.data.petIndex]._id);
    }
  },

  async loadData(petId) {
    const isYear = this.data.rangeIndex === 1;
    const now = new Date();
    let startDate;

    if (isYear) {
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    }

    const { data } = await db.collection('records')
      .where({
        petId: petId,
        type: 'walk',
        createTime: _.gte(startDate)
      })
      .orderBy('createTime', 'asc')
      .get();

    this.processData(data, isYear);
  },

  processData(data, isYear) {
    // 按日期分组
    const groups = {};
    let totalCount = 0;
    let totalDuration = 0;

    data.forEach(item => {
      const date = new Date(item.createTime);
      const key = isYear 
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!groups[key]) {
        groups[key] = { date: key, count: 0, duration: 0 };
      }
      groups[key].count += item.count || 1;
      groups[key].duration += item.duration || 0;
      totalCount += item.count || 1;
      totalDuration += item.duration || 0;
    });

    const detailList = Object.values(groups).map(g => ({
      ...g,
      tag: `${g.count}次`
    }));

    this.setData({
      summary: {
        totalCount,
        totalDuration,
        avgDuration: totalCount > 0 ? Math.round(totalDuration / totalCount) : 0
      },
      detailList
    });

    this.drawChart(detailList, isYear);
  },

  drawChart(data, isYear) {
    const ctx = wx.createCanvasContext('walkChart');
    const info = wx.getSystemInfoSync();
    const rpx = info.windowWidth / 750;
    const width = info.windowWidth - 80 * rpx;
    const height = 400 * rpx;
    const padding = 60 * rpx;

    const maxVal = Math.max(...data.map(d => d.count), 1);
    const points = data.map((item, idx) => ({
      x: padding + (idx / (data.length - 1 || 1)) * (width - padding * 2),
      y: height - padding - (item.count / maxVal) * (height - padding * 2),
      label: item.date.slice(isYear ? 0 : 5)
    }));

    // 网格
    ctx.setStrokeStyle('#eee');
    ctx.setLineWidth(1);
    for (let i = 0; i <= 4; i++) {
      const y = padding + (i / 4) * (height - padding * 2);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // 柱状图
    if (points.length > 0) {
      const barWidth = (width - padding * 2) / points.length * 0.6;
      points.forEach((p, idx) => {
        const barHeight = height - padding - p.y;
        ctx.setFillStyle('#FF9F43');
        ctx.fillRect(p.x - barWidth / 2, p.y, barWidth, barHeight);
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
  }
});