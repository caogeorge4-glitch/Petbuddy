const db = wx.cloud.database();

Page({
  data: {
    form: {
      name: '',
      species: 'cat',
      breed: '',
      gender: 'male',
      birthday: '',
      weight: '',
      sterilized: false,
      avatar: ''
    }
  },

  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },

  setSpecies(e) {
    this.setData({ 'form.species': e.currentTarget.dataset.val });
  },

  setGender(e) {
    this.setData({ 'form.gender': e.currentTarget.dataset.val });
  },

  onBirthdayChange(e) {
    this.setData({ 'form.birthday': e.detail.value });
  },

  onSterilizedChange(e) {
    this.setData({ 'form.sterilized': e.detail.value });
  },

  chooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempPath = res.tempFiles[0].tempFilePath;
        this.uploadToCloud(tempPath);
      }
    });
  },

  uploadToCloud(filePath) {
    wx.showLoading({ title: '上传中' });
    const cloudPath = `pets/avatar_${Date.now()}_${Math.random().toString(36).slice(-6)}.jpg`;

    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: filePath,
      success: (res) => {
        this.setData({ 'form.avatar': res.fileID });
        wx.showToast({ title: '上传成功', icon: 'success' });
      },
      fail: (err) => {
        wx.showToast({ title: '上传失败', icon: 'none' });
        console.error(err);
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  async submit() {
    const { form } = this.data;
    if (!form.name) return wx.showToast({ title: '请输入昵称', icon: 'none' });

    wx.showLoading({ title: '保存中' });

    const age = form.birthday ? this.calcAge(form.birthday) : 0;

    try {
      await db.collection('pets').add({
        data: {
          ...form,
          weight: form.weight ? parseFloat(form.weight) : null,
          age: age,
          createTime: new Date(),
          updateTime: new Date()
        }
      });
      wx.showToast({ title: '添加成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (err) {
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  },

  calcAge(birthday) {
    const birth = new Date(birthday);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) {
      age--;
    }
    return Math.max(0, age);
  }
});