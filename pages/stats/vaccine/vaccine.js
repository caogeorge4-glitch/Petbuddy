const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    petList: [],
    petIndex: 0,
    stats: { completed: 0, pending: 0, overdue: 0 },
    vaccineList: [],
    timeline: []
  },

  onShow() {
    this.loadPets();
  },

  async loadPets() {
    const { data } = await db.collection('pets').get();
    this.setData({ petList: data });
    if (data.length > 0) {
      this.loadVaccineData(data[0]._id);
    }
  },

  async loadVaccineData(petId) {
    const { data } = await db.collection('schedules')
      .where({ petId: petId, type: 'vaccine' })
      .orderBy('nextDate', 'asc')
      .get();

    const today = new Date().toISOString().split('T')[0];
    let completed = 0, pending = 0, overdue = 0;

    const vaccineList = data.map(item => {
      let status = 'pending';
      let statusText = '待接种';

      if (item.completed) {
        status = 'completed';
        statusText = '已完成';
        completed++;
      } else if (item.nextDate < today) {
        status = 'overdue';
        statusText = '已逾期';
        overdue++;
      } else {
        pending++;
      }

      return {
        ...item,
        status,
        statusText,
        dateStr: item.nextDate
      };
    });

    const timeline = [...vaccineList].sort((a, b) => {
      return new Date(a.nextDate) - new Date(b.nextDate);
    }).map(item => ({
      ...item,
      note: item.completed ? '已完成接种' : item.nextDate < today ? '请尽快补种' : '即将到期'
    }));

    this.setData({
      stats: { completed, pending, overdue },
      vaccineList,
      timeline
    });
  },

  goAddVaccine() {
    wx.switchTab({ url: '/pages/calendar/calendar' });
  }
});

module.exports = {};
