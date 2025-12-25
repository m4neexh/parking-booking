const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  parkingLotId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ParkingLot',
    required: [true, 'Parking lot ID is required']
  },
  slotNumber: {
    type: String,
    required: [true, 'Please provide slot number'],
    trim: true
  },
  slotType: {
    type: String,
    enum: ['car', 'bike', 'truck', 'disabled', 'ev_charging'],
    default: 'car',
    required: true
  },
  floor: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['available', 'booked', 'maintenance', 'reserved'],
    default: 'available'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to ensure unique slot numbers per parking lot
slotSchema.index({ parkingLotId: 1, slotNumber: 1 }, { unique: true });

module.exports = mongoose.model('Slot', slotSchema);

