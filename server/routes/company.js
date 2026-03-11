const express = require('express');
const Company = require('../models/Company');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// GET /api/company/profile
router.get('/profile', async (req, res) => {
  try {
    const company = await Company.findOne({ userId: req.userId });
    if (!company) return res.status(404).json({ message: 'Company profile not found' });
    res.json(company);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/company/profile
router.post('/profile', async (req, res) => {
  try {
    const { name, address, phone, email, logoUrl } = req.body;
    if (!name) return res.status(400).json({ message: 'Company name is required' });

    const existing = await Company.findOne({ userId: req.userId });
    if (existing) return res.status(409).json({ message: 'Profile already exists, use PUT to update' });

    const company = await Company.create({ userId: req.userId, name, address, phone, email, logoUrl });
    res.status(201).json(company);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/company/profile
router.put('/profile', async (req, res) => {
  try {
    const { name, address, phone, email, logoUrl } = req.body;
    const company = await Company.findOneAndUpdate(
      { userId: req.userId },
      { name, address, phone, email, logoUrl },
      { new: true, upsert: true, runValidators: true }
    );
    res.json(company);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
