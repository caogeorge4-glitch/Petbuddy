const db = wx.cloud.database();

Page({
  data: {
    pet: null
  },

  onLoad(options) {
    this.loadPet(options.id);
  },

  async loadPet(id) {
    const { data } = await db.collection('pets').doc(id).get();
    this.setData({ pet: data });
  },

  changeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempPath = res.tempFiles[0].tempFilePath;
        this.uploadAvatar(tempPath);
      }
    });
  },

  uploadAvatar(filePath) {
    wx.showLoading({ title: '上传中' });
    const cloudPath = `pets/avatar_${Date.now()}_${Math.random().toString(36).slice(-6)}.jpg`;

    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: filePath,
      success: async (res) => {
        await db.collection('pets').doc(this.data.pet._id).update({
          data: { avatar: res.fileID }
        });
        this.setData({ 'pet.avatar': res.fileID });
        wx.showToast({ title: '更换成功', icon: 'success' });
      },
      fail: () => {
        wx.showToast({ title: '上传失败', icon: 'none' });
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  deletePet() {
    wx.showModal({
      title: '确认删除',
      content: '删除后不可恢复，确定吗？',
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          await db.collection('pets').doc(this.data.pet._id).remove();
          wx.showToast({ title: '已删除', icon: 'success' });
          setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 800);
        }
      }
    });
  }
});