const mongoose = require('mongoose');

const offlineQueueSchema = new mongoose.Schema({
  actionType: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed },
  timestamp: { type: Date, default: Date.now },
  synced: { type: Boolean, default: false }
});

module.exports = mongoose.model('OfflineQueue', offlineQueueSchema);
