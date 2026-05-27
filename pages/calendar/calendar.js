const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    petList: [],
    petIndex: 0,
    schedules: [],
    newSchedule: {
      petId: '',
      type: 'vaccine',
      name: '',
      nextDate: ''
    }
  },

  onShow() {
    const today = new Date().toISOString().split('T')[0];
    this.setData({ 'newSchedule.nextDate': today });
    this.loadPets();
  },

  async loadPets() {
    const { data } = await db.collection('pets').get();
    this.setData({ petList: data });
    if (data.length > 0) {
      this.setData({ 'newSchedule.petId': data[0]._id });
      this.loadSchedules(data[0]._id);
    }
  },

  onPetChange(e) {
    const idx = e.detail.value;
    const petId = this.data.petList[idx]._id;
    this.setData({ petIndex: idx, 'newSchedule.petId': petId });
    this.loadSchedules(petId);
  },

  async loadSchedules(petId) {
    const { data } = await db.collection('schedules')
      .where({ petId: petId })
      .orderBy('nextDate', 'asc')
      .get();

    const today = new Date().toISOString().split('T')[0];
    const schedules = data.map(item => ({
      ...item,
      dateStr: item.nextDate,
      isOverdue: item.nextDate < today && !item.completed
    }));

    this.setData({ schedules });
  },

  setType(e) {
    this.setData({ 'newSchedule.type': e.currentTarget.dataset.val });
  },

  onNameInput(e) {
    this.setData({ 'newSchedule.name': e.detail.value });
  },

  onDateChange(e) {
    this.setData({ 'newSchedule.nextDate': e.detail.value });
  },

  async addSchedule() {
    const { newSchedule } = this.data;
    if (!newSchedule.petId || !newSchedule.name || !newSchedule.nextDate) {
      return wx.showToast({ title: '请填写完整', icon: 'none' });
    }

    try {
      await db.collection('schedules').add({
        data: {
          ...newSchedule,
          completed: false,
          createTime: new Date()
        }
      });
      wx.showToast({ title: '添加成功', icon: 'success' });
      this.setData({ 'newSchedule.name': '' });
      this.loadSchedules(newSchedule.petId);
    } catch (err) {
      wx.showToast({ title: '添加失败', icon: 'none' });
    }
  },

  async toggleComplete(e) {
    const id = e.currentTarget.dataset.id;
    const completed = e.detail.value;
    await db.collection('schedules').doc(id).update({ data: { completed } });
    const petId = this.data.petList[this.data.petIndex]._id;
    this.loadSchedules(petId);
  }
});