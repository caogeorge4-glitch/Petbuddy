const db = wx.cloud.database();

Page({
  data: {
    petList: [],
    petIndex: 0,
    form: {
      petId: '',
      weight: '',
      date: ''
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
      this.setData({ 'form.petId': data[0]._id });
    }
  },

  onPetChange(e) {
    const idx = e.detail.value;
    this.setData({ petIndex: idx, 'form.petId': this.data.petList[idx]._id });
  },

  onInput(e) {
    this.setData({ 'form.weight': e.detail.value });
  },

  onDateChange(e) {
    this.setData({ 'form.date': e.detail.value });
  },

  async submit() {
    const { form } = this.data;
    if (!form.petId) return wx.showToast({ title: '请选择宠物', icon: 'none' });
    if (!form.weight) return wx.showToast({ title: '请输入体重', icon: 'none' });

    wx.showLoading({ title: '保存中' });

    try {
      // 先删除当天已有的体重记录
      const dateStart = new Date(form.date + 'T00:00:00');
      const dateEnd = new Date(form.date + 'T23:59:59');

      const { data: existingRecords } = await db.collection('records')
        .where({
          petId: form.petId,
          type: 'weight',
          createTime: db.command.gte(dateStart).and(db.command.lte(dateEnd))
        })
        .get();

      if (existingRecords.length > 0) {
        for (const record of existingRecords) {
          await db.collection('records').doc(record._id).remove();
        }
      }

      // 保存新记录
      await db.collection('records').add({
        data: {
          petId: form.petId,
          type: 'weight',
          weight: parseFloat(form.weight),
          createTime: new Date(form.date + 'T12:00:00'),
          date: form.date  // 新增：日期字符串
        }
      });

      // 同步更新宠物档案体重
      await db.collection('pets').doc(form.petId).update({
        data: { weight: parseFloat(form.weight) }
      });

      wx.showToast({ title: '已记录', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
      console.error(err);
    }
  }
});
