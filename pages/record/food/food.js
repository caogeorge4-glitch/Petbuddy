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
      time: '',
      note: ''
    }
  },

  onLoad() {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    this.setData({ 'form.time': time });
    this.loadPets();
  },

  async loadPets() {
    const { data } = await db.collection('pets').get();
    this.setData({ petList: data });
    if (data.length > 0) {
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

  onTimeChange(e) {
    this.setData({ 'form.time': e.detail.value });
  },

  async submit() {
    const { form } = this.data;
    if (!form.petId) return wx.showToast({ title: '请选择宠物', icon: 'none' });
    if (!form.amount) return wx.showToast({ title: '请输入喂食量', icon: 'none' });

    wx.showLoading({ title: '保存中' });

    const [hours, minutes] = form.time.split(':');
    const createTime = new Date();
    createTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    // 生成日期字符串，用于按天查询
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;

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
          date: dateStr  // 新增：日期字符串
        }
      });
      wx.showToast({ title: '已记录', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  }
});
