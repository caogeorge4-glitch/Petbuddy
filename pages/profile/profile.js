const app = getApp();

Page({
  data: {
    userInfo: {}
  },

  onShow() {
    this.setData({ userInfo: app.globalData.userInfo || {} });
  },

  goExpense() {
    wx.navigateTo({ url: '/pages/expense/expense' });
  },

  goStatsWalk() {
    wx.navigateTo({ url: '/pages/stats/walk/walk' });
  },

  goStatsPoop() {
    wx.navigateTo({ url: '/pages/stats/poop/poop' });
  },

  goStatsWeight() {
    wx.navigateTo({ url: '/pages/stats/weight/weight' });
  },

  goStatsVaccine() {
    wx.navigateTo({ url: '/pages/stats/vaccine/vaccine' });
  }
});
