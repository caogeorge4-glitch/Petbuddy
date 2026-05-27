const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    petList: [],
    petIndex: 0,
    form: {
      petId: '',
      date: '',
      count: '',
      duration: '',
      note: ''
    }
  },

  onLoad() {
    const today = new Date().toISOString().split('T')[0];
    this.setData({ 'form.date': today });
    this.loadPets();
  },

  async loadPets() {
    const { data } = await db.collection('pets').get();
    this.setData({ petList: data });

    if (data.length > 0) {
      const currentId = app.globalData.currentPetId;

      if (currentId) {
        const idx = data.findIndex(p => p._id === currentId);
        if (idx !== -1) {
          this.setData({ petIndex: idx, 'form.petId': currentId });
          return;
        }
      }

      this.setData({ 'form.petId': data[0]._id });
    }
  },

  onPetChange(e) {
    const idx = e.detail.value;
    this.setData({ petIndex: idx, 'form.petId': this.data.petList[idx]._id });
  },

  onDateChange(e) {
    this.setData({ 'form.date': e.detail.value });
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  async submit() {
    const { form } = this.data;
    if (!form.petId) return wx.showToast({ title: '请选择宠物', icon: 'none' });
    if (!form.count) return wx.showToast({ title: '请输入遛狗次数', icon: 'none' });

    wx.showLoading({ title: '保存中' });

    try {
      await db.collection('records').add({
        data: {
          petId: form.petId,
          type: 'walk',
          count: parseInt(form.count),
          duration: form.duration ? parseFloat(form.duration) : 0,
          note: form.note,
          createTime: new Date(form.date + 'T12:00:00'),
          date: form.date
        }
      });
      wx.showToast({ title: '已记录', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  }
});
