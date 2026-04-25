const express = require('express');
const router = express.Router();
const RecoveryRequest = require('../models/RecoveryRequest');
const { verifyToken, authorizeRole } = require('../middleware/auth');

router.get('/jobs', verifyToken, authorizeRole('affiliate'), async (req, res) => {
  try {
    const jobs = await RecoveryRequest.find({
      $or: [
        { assignedTo: req.user.id },
        { status: 'pending', assignedTo: { $exists: false } } // For test purposes
      ]
    }).sort({ reportedAt: -1 });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/job/:id/accept', verifyToken, authorizeRole('affiliate'), async (req, res) => {
  try {
    const request = await RecoveryRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Job not found' });
    
    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Job is no longer available' });
    }

    request.assignedTo = req.user.id;
    request.status = 'accepted';
    request.stages.push({ status: 'accepted' });
    
    await request.save();

    const io = req.app.get('io');
    if (io) io.emit('recovery:status_change', request);

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/commission', verifyToken, authorizeRole('affiliate'), async (req, res) => {
  try {
    const completedJobs = await RecoveryRequest.find({
      assignedTo: req.user.id,
      status: 'completed'
    });
    
    const totalCommission = completedJobs.reduce((acc, job) => acc + (job.commissionAmount || 0), 0);
    
    res.json({
      totalCommission,
      jobs: completedJobs
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
