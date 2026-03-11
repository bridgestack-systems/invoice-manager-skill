const express = require('express');
const Invoice = require('../models/Invoice');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
router.use(authMiddleware);

// POST /api/invoices
router.post('/', async (req, res) => {
  try {
    const { clientName, clientEmail, clientAddress, items, taxRate, status, dueDate, notes } = req.body;
    if (!clientName) return res.status(400).json({ message: 'Client name is required' });
    if (!items || !items.length) return res.status(400).json({ message: 'At least one item is required' });

    const processedItems = items.map(item => ({
      description: item.description,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      total: Number(item.quantity) * Number(item.unitPrice)
    }));

    const subtotal = processedItems.reduce((sum, item) => sum + item.total, 0);
    const tax = subtotal * (Number(taxRate || 0) / 100);
    const total = subtotal + tax;

    const invoice = await Invoice.create({
      userId: req.userId,
      clientName,
      clientEmail,
      clientAddress,
      items: processedItems,
      subtotal,
      taxRate: Number(taxRate || 0),
      tax,
      total,
      status: status || 'draft',
      dueDate,
      notes
    });

    res.status(201).json(invoice);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/invoices
router.get('/', async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = { userId: req.userId };

    if (status) query.status = status;
    if (search) {
      query.$or = [
        { clientName: { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { clientEmail: { $regex: search, $options: 'i' } }
      ];
    }

    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Invoice.countDocuments(query)
    ]);

    res.json({ invoices, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/invoices/:id
router.get('/:id', async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, userId: req.userId });
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/invoices/:id
router.put('/:id', async (req, res) => {
  try {
    const { clientName, clientEmail, clientAddress, items, taxRate, status, dueDate, notes } = req.body;

    const update = { clientName, clientEmail, clientAddress, status, dueDate, notes };

    if (items && items.length) {
      update.items = items.map(item => ({
        description: item.description,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        total: Number(item.quantity) * Number(item.unitPrice)
      }));
      update.subtotal = update.items.reduce((sum, item) => sum + item.total, 0);
      update.taxRate = Number(taxRate || 0);
      update.tax = update.subtotal * (update.taxRate / 100);
      update.total = update.subtotal + update.tax;
    }

    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      update,
      { new: true, runValidators: true }
    );

    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    res.json(invoice);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE /api/invoices/:id
router.delete('/:id', async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!invoice) return res.status(404).json({ message: 'Invoice not found' });
    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
