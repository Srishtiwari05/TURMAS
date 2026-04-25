const express = require('express');
const router = express.Router();
const RecoveryRequest = require('../models/RecoveryRequest');
const TrainCoach = require('../models/TrainCoach');
const { verifyToken, authorizeRole } = require('../middleware/auth');

router.post('/', verifyToken, authorizeRole('operator', 'admin'), async (req, res) => {
  try {
    const { coachId, location, description } = req.body;

    const request = new RecoveryRequest({
      coachId,
      reportedBy: req.user.id,
      location,
      description,
      stages: [{ status: 'pending' }]
    });

    await request.save();

    // Update coach status
    const coach = await TrainCoach.findOne({ coachId });
    if (coach) {
      coach.status = 'Broken';
      coach.history.push({ status: 'Broken', notes: description });
      await coach.save();
      
      const io = req.app.get('io');
      if (io) {
        io.emit('coach:location_update', coach);
        io.emit('recovery:new_request', request);
      }
    }

    res.status(201).json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

router.get('/', verifyToken, async (req, res) => {
  try {
    const filters = {};
    if (req.query.status) filters.status = req.query.status;
    if (req.query.assignedTo) filters.assignedTo = req.query.assignedTo;
    
    const requests = await RecoveryRequest.find(filters)
      .populate('reportedBy', 'name')
      .populate('assignedTo', 'name')
      .sort({ reportedAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/assign', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const { affiliateId } = req.body;
    const request = await RecoveryRequest.findById(req.params.id);
    
    if (!request) return res.status(404).json({ message: 'Request not found' });

    request.assignedTo = affiliateId;
    // status remains 'pending' until affiliate accepts
    
    await request.save();

    const io = req.app.get('io');
    if (io) io.emit('alert:notify_affiliate', { affiliateId, request });

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id/status', verifyToken, authorizeRole('affiliate', 'admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const request = await RecoveryRequest.findById(req.params.id);
    
    if (!request) return res.status(404).json({ message: 'Request not found' });

    // Assuming affiliate only updates their own tasks
    if (req.user.role === 'affiliate' && request.assignedTo && request.assignedTo.toString() !== req.user.id) {
       return res.status(403).json({ message: 'Not authorized for this request' });
    }

    request.status = status;
    request.stages.push({ status });

    if (status === 'completed') {
      request.completedAt = Date.now();
      request.commissionAmount = 500; // Fixed format for demo
      // Also update coach status back to Active or Under Repair
      const coach = await TrainCoach.findOne({ coachId: request.coachId });
      if (coach) {
        coach.status = 'Under Repair';
        coach.history.push({ status: 'Under Repair', notes: 'Recovery completed' });
        await coach.save();
        
        const io = req.app.get('io');
        if (io) io.emit('coach:location_update', coach);
      }
    }

    await request.save();

    const io = req.app.get('io');
    if (io) io.emit('recovery:status_change', request);

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/track', verifyToken, async (req, res) => {
  try {
    const request = await RecoveryRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
