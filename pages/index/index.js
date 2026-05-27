const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    petList: [],
    currentPetId: null,
    currentPet: null,
    nextReminder: null,
    todayRecords: []
  },

  onShow() {
    this.loadPetList();
  },

  async loadPetList() {
    const { data } = await db.collection('pets')
      .orderBy('createTime', 'desc')
      .get();

    if (data.length > 0) {
      const currentId = app.globalData.currentPetId || data[0]._id;
      this.setData({ 
        petList: data,
        currentPetId: currentId
      });
      this.loadCurrentPet(currentId);
      this.loadTodayRecords(currentId);
      this.loadNextReminder(currentId);
    } else {
      this.setData({ petList: [], currentPet: null });
    }
  },

  onSwitchPet(e) {
    const petId = e.currentTarget.dataset.id;
    app.switchPet(petId);
    this.setData({ currentPetId: petId });
    this.loadCurrentPet(petId);
    this.loadTodayRecords(petId);
    this.loadNextReminder(petId);
  },

  loadCurrentPet(petId) {
    const pet = this.data.petList.find(p => p._id === petId);
    this.setData({ currentPet: pet });
  },

  async loadTodayRecords(petId) {
    const today = new Date();
    today.setHours(0,0,0,0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const { data } = await db.collection('records')
      .where({
        petId: petId,
        createTime: db.command.gte(today).and(db.command.lt(tomorrow))
      })
      .orderBy('createTime', 'desc')
      .get();

    const records = data.map(item => ({
      ...item,
      time: this.formatTime(item.createTime),
      typeText: this.getTypeText(item.type),
      detail: this.formatDetail(item)
    }));

    this.setData({ todayRecords: records });
  },

  formatTime(date) {
    const d = new Date(date);
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  },

  getTypeText(type) {
    const map = { 
      food: '饮食', 
      poop: '便便', 
      weight: '测体重', 
      vaccine: '疫苗', 
      deworm: '驱虫', 
      abnormal: '异常',
      walk: '遛狗',
      swim: '游泳',
      expense: '记账'
    };
    return map[type] || type;
  },

  formatDetail(item) {
    if (item.type === 'food') return `${item.foodType || ''} ${item.amount || ''}g`;
    if (item.type === 'poop') return `状态${item.status || ''}`;
    if (item.type === 'weight') return `${item.weight || ''} kg`;
    if (item.type === 'walk') return `遛狗${item.count || 0}次，${item.duration || 0}分钟`;
    if (item.type === 'swim') return `游泳${item.duration ? item.duration + '分钟' : ''}`;
    if (item.type === 'expense') return `¥${item.amount || ''}`;
    return item.note || '';
  },

  async loadNextReminder(petId) {
    const { data } = await db.collection('schedules')
      .where({
        petId: petId,
        nextDate: db.command.gte(new Date()),
        completed: false
      })
      .orderBy('nextDate', 'asc')
      .limit(1)
      .get();

    if (data.length > 0) {
      const item = data[0];
      const days = Math.ceil((new Date(item.nextDate) - new Date()) / (1000 * 60 * 60 * 24));
      this.setData({
        nextReminder: {
          type: item.type,
          name: item.name,
          days: days
        }
      });
    } else {
      this.setData({ nextReminder: null });
    }
  },

  goAddPet() {
    wx.navigateTo({ url: '/pages/pet/add/add' });
  },

  goRecord(e) {
    const type = e.currentTarget.dataset.type;
    const urls = {
      food: '/pages/record/food/food',
      poop: '/pages/record/poop/poop',
      weight: '/pages/record/weight/weight',
      walk: '/pages/record/walk/walk',
      swim: '/pages/record/swim/swim'
    };
    wx.navigateTo({ url: urls[type] });
  },

  goExpense() {
    wx.navigateTo({ url: '/pages/expense/expense' });
  }
});
