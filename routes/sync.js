const express = require('express');
const router = express.Router();
const OfflineQueue = require('../models/OfflineQueue');
const RecoveryRequest = require('../models/RecoveryRequest');
const TrainCoach = require('../models/TrainCoach');
const { verifyToken } = require('../middleware/auth');

// Upload offline actions
router.post('/upload', verifyToken, async (req, res) => {
  try {
    const { actions } = req.body;
    if (!actions || !Array.isArray(actions)) {
      return res.status(400).json({ message: 'Invalid actions array' });
    }

    const results = [];

    for (const action of actions) {
      const { type, data, timestamp } = action;

      // Ensure idempotency based on timestamp or local ID
      // If we implemented UUID for local items, we'd check it here.

      try {
        if (type === 'REPORT_INCIDENT') {
          const request = new RecoveryRequest({
            coachId: data.coachId,
            reportedBy: req.user.id,
            location: data.location,
            description: data.description,
            reportedAt: timestamp || Date.now(),
            stages: [{ status: 'pending', timestamp: timestamp || Date.now() }]
          });
          await request.save();

          const coach = await TrainCoach.findOne({ coachId: data.coachId });
          if (coach) {
            coach.status = 'Broken';
            await coach.save();
            const io = req.app.get('io');
            if(io) {
               io.emit('coach:location_update', coach);
               io.emit('recovery:new_request', request);
            }
          }
          results.push({ actionId: action.id, status: 'success' });
        } else if (type === 'UPDATE_RECOVERY_STATUS') {
          const request = await RecoveryRequest.findById(data.requestId);
          if (request) {
            request.status = data.status;
            request.stages.push({ status: data.status, timestamp: timestamp || Date.now() });
            if (data.status === 'completed') {
               request.completedAt = timestamp || Date.now();
               request.commissionAmount = 500;
               const coach = await TrainCoach.findOne({ coachId: request.coachId });
               if (coach) {
                 coach.status = 'Under Repair';
                 await coach.save();
                 const io = req.app.get('io');
                 if(io) io.emit('coach:location_update', coach);
               }
            }
            await request.save();
            const io = req.app.get('io');
            if(io) io.emit('recovery:status_change', request);
          }
          results.push({ actionId: action.id, status: 'success' });
        } else {
          results.push({ actionId: action.id, status: 'ignored' });
        }
      } catch (err) {
        results.push({ actionId: action.id, status: 'error', error: err.message });
      }
    }

    res.json({ results });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Download latest data for offline cache
router.get('/download', verifyToken, async (req, res) => {
  try {
    const coaches = await TrainCoach.find();
    let requests = [];

    if (req.user.role === 'admin' || req.user.role === 'operator') {
       requests = await RecoveryRequest.find();
    } else if (req.user.role === 'affiliate') {
       requests = await RecoveryRequest.find({
          $or: [
             { assignedTo: req.user.id },
             { status: 'pending' }
          ]
       });
    }

    res.json({ coaches, requests });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
