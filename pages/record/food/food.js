const app = getApp();
const db = wx.cloud.database();

Page({
  data: {
    petList: [],
    petIndex: 0,
    form: {
      petId: '',
      foodType: 'dry',
      brand: '',
      amount: '',
      date: '',
      time: '',
      note: ''
    }
  },

  onLoad() {
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    this.setData({ 
      'form.date': date,
      'form.time': time 
    });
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

  setFoodType(e) {
    this.setData({ 'form.foodType': e.currentTarget.dataset.val });
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  onDateChange(e) {
    this.setData({ 'form.date': e.detail.value });
  },

  onTimeChange(e) {
    this.setData({ 'form.time': e.detail.value });
  },

  async submit() {
    const { form } = this.data;
    if (!form.petId) return wx.showToast({ title: '请选择宠物', icon: 'none' });
    if (!form.amount) return wx.showToast({ title: '请输入喂食量', icon: 'none' });

    wx.showLoading({ title: '保存中' });

    const createTime = new Date(form.date + 'T' + form.time + ':00');

    try {
      await db.collection('records').add({
        data: {
          petId: form.petId,
          type: 'food',
          foodType: form.foodType,
          brand: form.brand,
          amount: parseFloat(form.amount),
          note: form.note,
          createTime: createTime,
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
