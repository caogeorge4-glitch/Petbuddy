const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    petList: [],
    petIndex: 0,
    currentWeight: null,
    weightChange: null,
    ranges: ['近1个月', '近3个月', '近6个月', '近1年', '全部'],
    rangeIndex: 2,
    weightList: []
  },

  onShow() {
    this.loadPets();
  },

  async loadPets() {
    const { data } = await db.collection('pets').get();
    this.setData({ petList: data });
    if (data.length > 0) {
      this.loadWeightData(data[0]._id, this.data.rangeIndex);
    }
  },

  onRangeChange(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    this.setData({ rangeIndex: index });
    const petId = this.data.petList[this.data.petIndex]?._id;
    if (petId) {
      this.loadWeightData(petId, index);
    }
  },

  async loadWeightData(petId, rangeIndex) {
    const now = new Date();
    let startDate;

    switch(rangeIndex) {
      case 0: // 近1个月
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        break;
      case 1: // 近3个月
        startDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        break;
      case 2: // 近6个月
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
        break;
      case 3: // 近1年
        startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        break;
      case 4: // 全部
        startDate = new Date(2000, 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    }

    const { data } = await db.collection('records')
      .where({
        petId: petId,
        type: 'weight',
        createTime: _.gte(startDate).and(_.lte(now))
      })
      .orderBy('createTime', 'asc')
      .get();

    if (data.length === 0) {
      this.setData({
        currentWeight: null,
        weightChange: null,
        weightList: []
      });
      this.drawChart([]);
      return;
    }

    // 获取当前体重（最新记录）
    const currentWeight = data[data.length - 1].weight;
    const firstWeight = data[0].weight;
    const weightChange = currentWeight - firstWeight;

    // 处理数据用于图表
    const chartData = data.map(item => ({
      date: this.formatDate(item.createTime),
      weight: item.weight
    }));

    this.setData({
      currentWeight,
      weightChange,
      weightList: data
    });

    this.drawChart(chartData);
  },

  formatDate(date) {
    const d = new Date(date);
    return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },

  drawChart(data) {
    const ctx = wx.createCanvasContext('weightChart');
    const info = wx.getSystemInfoSync();
    const rpx = info.windowWidth / 750;
    const width = info.windowWidth - 80 * rpx;
    const height = 400 * rpx;
    const padding = 60 * rpx;

    // 清空画布
    ctx.clearRect(0, 0, width, height);

    if (data.length === 0) {
      ctx.setFillStyle('#999');
      ctx.setFontSize(28 * rpx);
      ctx.setTextAlign('center');
      ctx.fillText('暂无数据', width / 2, height / 2);
      ctx.draw();
      return;
    }

    const weights = data.map(d => d.weight);
    const minWeight = Math.min(...weights) - 0.5;
    const maxWeight = Math.max(...weights) + 0.5;
    const range = maxWeight - minWeight || 1;

    const points = data.map((item, idx) => ({
      x: padding + (idx / (data.length - 1 || 1)) * (width - padding * 2),
      y: height - padding - ((item.weight - minWeight) / range) * (height - padding * 2)
    }));

    // 绘制网格线
    ctx.setStrokeStyle('#eee');
    ctx.setLineWidth(1);
    for (let i = 0; i <= 4; i++) {
      const y = padding + (i / 4) * (height - padding * 2);
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(width - padding, y);
      ctx.stroke();
    }

    // 绘制折线
    ctx.beginPath();
    ctx.setStrokeStyle('#FF9F43');
    ctx.setLineWidth(3);
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.stroke();

    // 填充区域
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

    // 绘制数据点
    points.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.setFillStyle('#FF9F43');
      ctx.fill();
      ctx.setStrokeStyle('#fff');
      ctx.setLineWidth(2);
      ctx.stroke();

      // 显示数值
      ctx.setFillStyle('#333');
      ctx.setFontSize(22 * rpx);
      ctx.setTextAlign('center');
      ctx.fillText(data[idx].weight.toFixed(1), p.x, p.y - 15);
    });

    // X轴标签
    ctx.setFillStyle('#999');
    ctx.setFontSize(22 * rpx);
    ctx.setTextAlign('center');
    data.forEach((item, idx) => {
      ctx.fillText(item.date, points[idx].x, height - 20 * rpx);
    });

    ctx.draw();
  }
});

module.exports = {};
