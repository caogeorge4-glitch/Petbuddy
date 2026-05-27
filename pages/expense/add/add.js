const db = wx.cloud.database();

Page({
  data: {
    petList: [],
    petIndex: 0,
    categories: [
      { label: '食品', value: 'food', icon: '🍖' },
      { label: '医疗', value: 'medical', icon: '🏥' },
      { label: '用品', value: 'supplies', icon: '🧴' },
      { label: '服务', value: 'service', icon: '✂️' },
      { label: '玩具', value: 'toy', icon: '🎾' },
      { label: '其他', value: 'other', icon: '📦' }
    ],
    form: {
      petId: '',
      category: 'food',
      amount: '',
      date: '',
      merchant: '',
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
      this.setData({ 'form.petId': data[0]._id });
    }
  },

  onPetChange(e) {
    const idx = e.detail.value;
    this.setData({ petIndex: idx, 'form.petId': this.data.petList[idx]._id });
  },

  selectCategory(e) {
    this.setData({ 'form.category': e.currentTarget.dataset.value });
  },

  onAmountInput(e) {
    this.setData({ 'form.amount': e.detail.value });
  },

  onDateChange(e) {
    this.setData({ 'form.date': e.detail.value });
  },

  onMerchantInput(e) {
    this.setData({ 'form.merchant': e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ 'form.note': e.detail.value });
  },

  async submit() {
    const { form } = this.data;
    if (!form.petId) return wx.showToast({ title: '请选择宠物', icon: 'none' });
    if (!form.amount || form.amount <= 0) return wx.showToast({ title: '请输入金额', icon: 'none' });

    wx.showLoading({ title: '保存中' });
    try {
      await db.collection('expenses').add({
        data: {
          ...form,
          amount: parseFloat(form.amount),
          createTime: new Date()
        }
      });
      wx.showToast({ title: '已记录', icon: 'success' });
      setTimeout(() => {
        wx.navigateTo({ url: '/pages/expense/list/list' });
      }, 800);
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  }
});