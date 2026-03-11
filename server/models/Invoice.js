const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true }
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  invoiceNumber: { type: String, unique: true },
  clientName: { type: String, required: true, trim: true },
  clientEmail: { type: String, trim: true, lowercase: true },
  clientAddress: { type: String, trim: true },
  items: [itemSchema],
  subtotal: { type: Number, required: true, default: 0 },
  taxRate: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  total: { type: Number, required: true, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'sent', 'paid'],
    default: 'draft'
  },
  dueDate: { type: Date },
  notes: { type: String }
}, { timestamps: true });

// Auto-generate invoice number before saving
invoiceSchema.pre('save', async function (next) {
  if (this.invoiceNumber) return next();
  const count = await mongoose.model('Invoice').countDocuments({ userId: this.userId });
  this.invoiceNumber = `INV-${String(count + 1).padStart(3, '0')}`;
  next();
});

module.exports = mongoose.model('Invoice', invoiceSchema);
