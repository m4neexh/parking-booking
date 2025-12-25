const mongoose = require('mongoose');

const parkingLotSchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: [true, 'Vendor ID is required']
  },
  name: {
    type: String,
    required: [true, 'Please provide parking lot name'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  address: {
    street: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      required: true,
      trim: true
    },
    zipCode: {
      type: String,
      required: true,
      trim: true
    },
    country: {
      type: String,
      default: 'India',
      trim: true
    },
    coordinates: {
      latitude: {
        type: Number,
        required: true
      },
      longitude: {
        type: Number,
        required: true
      }
    }
  },
  totalSlots: {
    type: Number,
    required: [true, 'Please provide total number of slots'],
    min: 1
  },
  availableSlots: {
    type: Number,
    default: function() {
      return this.totalSlots;
    }
  },
  pricing: {
    hourly: {
      type: Number,
      required: true,
      min: 0
    },
    daily: {
      type: Number,
      required: true,
      min: 0
    },
    currency: {
      type: String,
      default: 'INR'
    }
  },
  operatingHours: {
    openTime: {
      type: String,
      required: true,
      default: '00:00'
    },
    closeTime: {
      type: String,
      required: true,
      default: '23:59'
    },
    is24Hours: {
      type: Boolean,
      default: false
    }
  },
  amenities: [{
    type: String,
    enum: ['security', 'cctv', 'covered', 'valet', 'ev_charging', 'disabled_access', 'washroom', 'wifi']
  }],
  images: [{
    type: String
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  totalBookings: {
    type: Number,
    default: 0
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

// Update available slots when slots are created/deleted
parkingLotSchema.methods.updateAvailableSlots = async function() {
  const Slot = mongoose.model('Slot');
  const bookedSlots = await Slot.countDocuments({ 
    parkingLotId: this._id, 
    status: 'booked' 
  });
  this.availableSlots = this.totalSlots - bookedSlots;
  await this.save();
};

module.exports = mongoose.model('ParkingLot', parkingLotSchema);

