const express = require('express');
const router = express.Router();
const TrainCoach = require('../models/TrainCoach');
const { verifyToken, authorizeRole } = require('../middleware/auth');

router.get('/', verifyToken, async (req, res) => {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    const coaches = await TrainCoach.find(filters);
    res.json(coaches);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { coachId, route, status, currentLocation, sensorData } = req.body;
    
    let coach = await TrainCoach.findOne({ coachId });
    if (coach) {
      return res.status(400).json({ message: 'Coach ID already exists' });
    }

    coach = new TrainCoach({
      coachId,
      route,
      status,
      currentLocation,
      sensorData
    });

    await coach.save();
    
    // Emit socket event to notify clients of new coach
    const io = req.app.get('io');
    if (io) io.emit('coach:location_update', coach);

    res.status(201).json(coach);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.put('/:id', verifyToken, authorizeRole('admin', 'operator'), async (req, res) => {
  try {
    const coach = await TrainCoach.findByIdAndUpdate(
      req.params.id,
      { $set: req.body, lastUpdated: Date.now() },
      { new: true }
    );
    
    if (req.body.status) {
      coach.history.push({ status: req.body.status, notes: 'Status updated' });
      await coach.save();
    }

    const io = req.app.get('io');
    if (io) io.emit('coach:location_update', coach);

    res.json(coach);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    await TrainCoach.findByIdAndDelete(req.params.id);
    res.json({ message: 'Coach deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/nearby', verifyToken, authorizeRole('affiliate'), async (req, res) => {
  try {
    if (!req.query.lat || !req.query.lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }
    
    // Simple filter - in production use MongoDB Geospatial queries $near
    const coaches = await TrainCoach.find({ status: 'Broken' });
    res.json(coaches);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
