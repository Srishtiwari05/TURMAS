const mongoose = require('mongoose');

const trainCoachSchema = new mongoose.Schema({
  coachId: { type: String, required: true, unique: true },
  route: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['Active', 'Warning', 'Broken', 'Under Repair'], 
    default: 'Active' 
  },
  currentLocation: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  lastUpdated: { type: Date, default: Date.now },
  sensorData: {
    temperature: { type: Number },
    vibration: { type: Number }
  },
  history: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    notes: String
  }]
});

module.exports = mongoose.model('TrainCoach', trainCoachSchema);
