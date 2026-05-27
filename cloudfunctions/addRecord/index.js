const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { petId, type, ...data } = event;

  const record = await db.collection('records').add({
    data: {
      petId,
      type,
      createTime: new Date(),
      ...data
    }
  });

  if (type === 'weight' && data.weight) {
    await db.collection('pets').doc(petId).update({
      data: { weight: data.weight, updateTime: new Date() }
    });
  }

  return { success: true, recordId: record._id };
};