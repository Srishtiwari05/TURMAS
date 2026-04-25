const mongoose = require('mongoose');

const recoveryRequestSchema = new mongoose.Schema({
  coachId: { type: String, required: true },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reportedAt: { type: Date, default: Date.now },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  description: { type: String },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'on_site', 'recovering', 'completed'], 
    default: 'pending' 
  },
  stages: [{
    status: String,
    timestamp: { type: Date, default: Date.now }
  }],
  completedAt: { type: Date },
  commissionAmount: { type: Number, default: 0 }
});

module.exports = mongoose.model('RecoveryRequest', recoveryRequestSchema);
