App({
  globalData: {
    currentPetId: null,
    userInfo: null
  },

  onLaunch() {
    wx.cloud.init({
      env: 'petpro-d0guko13t4a61c912',
      traceUser: true
    });
    this.checkLogin();
  },

  checkLogin() {
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.userInfo']) {
          wx.getUserInfo({
            success: (res) => {
              this.globalData.userInfo = res.userInfo;
            }
          });
        }
      }
    });
  },

  switchPet(petId) {
    this.globalData.currentPetId = petId;
    wx.setStorageSync('currentPetId', petId);
  }
});