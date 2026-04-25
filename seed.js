require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const TrainCoach = require('./models/TrainCoach');

mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

async function seedData() {
  await User.deleteMany({});
  await TrainCoach.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const password = await bcrypt.hash('password123', salt);

  const users = [
    { name: 'Admin One', email: 'admin@turmas.com', password, role: 'admin', isApproved: true },
    { name: 'Operator Bob', email: 'operator_bob@turmas.com', password, role: 'operator', isApproved: true },
    { name: 'Operator Alice', email: 'operator_alice@turmas.com', password, role: 'operator', isApproved: true },
    { name: 'Tow Shop A', email: 'tow_a@turmas.com', password, role: 'affiliate', isApproved: true, location: { lat: 40.71, lng: -74.00 } },
    { name: 'Fix It Repairs', email: 'fix_it@turmas.com', password, role: 'affiliate', isApproved: true, location: { lat: 40.72, lng: -74.01 } },
    { name: 'Rapid Recovery', email: 'rapid@turmas.com', password, role: 'affiliate', isApproved: false, location: { lat: 40.73, lng: -74.02 } }
  ];

  await User.insertMany(users);

  const coaches = [
    { coachId: 'C-1001', route: 'North Line', status: 'Active', currentLocation: { lat: 40.712, lng: -74.006 } },
    { coachId: 'C-1002', route: 'South Line', status: 'Warning', currentLocation: { lat: 40.715, lng: -74.001 } },
    { coachId: 'C-1003', route: 'East Line', status: 'Broken', currentLocation: { lat: 40.718, lng: -73.998 } },
    { coachId: 'C-1004', route: 'West Line', status: 'Active', currentLocation: { lat: 40.705, lng: -74.015 } },
    { coachId: 'C-1005', route: 'Central Line', status: 'Under Repair', currentLocation: { lat: 40.720, lng: -73.990 } }
  ];

  await TrainCoach.insertMany(coaches);

  console.log('Database seeded successfully');
  process.exit();
}

seedData();
