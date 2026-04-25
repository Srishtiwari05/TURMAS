const express = require('express');
const router = express.Router();
const User = require('../models/User');
const TrainCoach = require('../models/TrainCoach');
const RecoveryRequest = require('../models/RecoveryRequest');
const { verifyToken, authorizeRole } = require('../middleware/auth');

router.get('/stats', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const totalCoaches = await TrainCoach.countDocuments();
    const activeRecoveries = await RecoveryRequest.countDocuments({ status: { $nin: ['completed'] } });
    const completedRecoveries = await RecoveryRequest.countDocuments({ status: 'completed' });
    const totalAffiliates = await User.countDocuments({ role: 'affiliate' });

    res.json({
      totalCoaches,
      activeRecoveries,
      completedRecoveries,
      totalAffiliates
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/reports', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const requests = await RecoveryRequest.find()
      .populate('reportedBy', 'name')
      .populate('assignedTo', 'name')
      .sort({ reportedAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/affiliates/:id/approve', verifyToken, authorizeRole('admin'), async (req, res) => {
  try {
    const affiliate = await User.findById(req.params.id);
    if (!affiliate || affiliate.role !== 'affiliate') {
      return res.status(404).json({ message: 'Affiliate not found' });
    }

    affiliate.isApproved = true;
    await affiliate.save();

    res.json({ message: 'Affiliate approved successfully', affiliate });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
