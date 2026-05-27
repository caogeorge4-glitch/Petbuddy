const db = wx.cloud.database();

Page({
  data: {
    pet: null,
    isEditing: false,
    editPet: {}
  },

  onLoad(options) {
    this.loadPet(options.id);
  },

  async loadPet(id) {
    const { data } = await db.collection('pets').doc(id).get();
    this.setData({ 
      pet: data,
      editPet: { ...data }
    });
  },

  // ========== 编辑模式控制 ==========
  toggleEdit() {
    this.setData({ 
      isEditing: true,
      editPet: { ...this.data.pet }
    });
  },

  cancelEdit() {
    this.setData({ 
      isEditing: false,
      editPet: { ...this.data.pet }
    });
  },

  // ========== 昵称输入 ==========
  onNameInput(e) {
    this.setData({ 'editPet.name': e.detail.value });
  },

  // ========== 生日选择 ==========
  onBirthdayChange(e) {
    this.setData({ 'editPet.birthday': e.detail.value });
  },

  // ========== 保存修改 ==========
  async savePet() {
    const { editPet, pet } = this.data;

    if (!editPet.name || editPet.name.trim() === '') {
      wx.showToast({ title: '昵称不能为空', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '保存中' });

    try {
      const updateData = {
        name: editPet.name.trim(),
        birthday: editPet.birthday || ''
      };

      await db.collection('pets').doc(pet._id).update({ data: updateData });

      this.setData({
        pet: { ...pet, ...updateData },
        isEditing: false
      });

      wx.showToast({ title: '保存成功', icon: 'success' });
    } catch (err) {
      console.error('保存失败:', err);
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  // ========== 头像更换 ==========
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
        const { isEditing, editPet, pet } = this.data;
        const newAvatar = res.fileID;

        await db.collection('pets').doc(pet._id).update({
          data: { avatar: newAvatar }
        });

        const updateObj = { 'pet.avatar': newAvatar };
        if (isEditing) {
          updateObj['editPet.avatar'] = newAvatar;
        }

        this.setData(updateObj);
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

  // ========== 删除宠物 ==========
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
