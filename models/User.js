const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['admin', 'affiliate', 'operator'], 
    required: true 
  },
  phone: { type: String },
  location: {
    lat: { type: Number },
    lng: { type: Number }
  },
  isApproved: { type: Boolean, default: false }, // for affiliates
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
