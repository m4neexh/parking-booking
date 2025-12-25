const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const ParkingLot = require('../models/ParkingLot');
const { protect, vendorProtect } = require('../middleware/auth');

// @route   GET /api/bookings
// @desc    Get all bookings (with filters)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, userId, parkingLotId } = req.query;
    let query = {};

    // Users can only see their own bookings
    if (req.user.role === 'user') {
      query.userId = req.user._id;
    } else if (userId) {
      query.userId = userId;
    }

    if (parkingLotId) {
      query.parkingLotId = parkingLotId;
    }
    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('userId', 'name email phone')
      .populate('vendorId', 'businessName ownerName')
      .populate('parkingLotId', 'name address')
      .populate('slotId', 'slotNumber slotType')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/bookings/vendor/my-bookings
// @desc    Get vendor's bookings
// @access  Private (Vendor)
router.get('/vendor/my-bookings', vendorProtect, async (req, res) => {
  try {
    const { status } = req.query;
    let query = { vendorId: req.vendor._id };

    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('userId', 'name email phone vehicleNumber')
      .populate('parkingLotId', 'name address')
      .populate('slotId', 'slotNumber slotType')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/bookings/:id
// @desc    Get single booking
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('userId', 'name email phone vehicleNumber vehicleType')
      .populate('vendorId', 'businessName ownerName email phone')
      .populate('parkingLotId', 'name address pricing')
      .populate('slotId', 'slotNumber slotType floor');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check authorization
    if (req.user.role === 'user' && booking.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this booking'
      });
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   POST /api/bookings
// @desc    Create new booking
// @access  Private (User)
router.post('/', protect, [
  body('parkingLotId').notEmpty().withMessage('Parking lot ID is required'),
  body('slotId').notEmpty().withMessage('Slot ID is required'),
  body('vehicleNumber').trim().notEmpty().withMessage('Vehicle number is required'),
  body('vehicleType').isIn(['car', 'bike', 'truck', 'other']).withMessage('Invalid vehicle type'),
  body('bookingType').isIn(['hourly', 'daily']).withMessage('Booking type must be hourly or daily'),
  body('startTime').isISO8601().withMessage('Valid start time is required'),
  body('endTime').isISO8601().withMessage('Valid end time is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { parkingLotId, slotId, vehicleNumber, vehicleType, bookingType, startTime, endTime } = req.body;

    // Check if slot exists and is available
    const slot = await Slot.findById(slotId);
    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      });
    }

    if (slot.parkingLotId.toString() !== parkingLotId) {
      return res.status(400).json({
        success: false,
        message: 'Slot does not belong to this parking lot'
      });
    }

    if (slot.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: 'Slot is not available'
      });
    }

    // Check for overlapping bookings
    const overlappingBooking = await Booking.findOne({
      slotId,
      status: { $in: ['pending', 'confirmed', 'active'] },
      $or: [
        {
          startTime: { $lte: new Date(startTime) },
          endTime: { $gte: new Date(startTime) }
        },
        {
          startTime: { $lte: new Date(endTime) },
          endTime: { $gte: new Date(endTime) }
        },
        {
          startTime: { $gte: new Date(startTime) },
          endTime: { $lte: new Date(endTime) }
        }
      ]
    });

    if (overlappingBooking) {
      return res.status(400).json({
        success: false,
        message: 'Slot is already booked for this time period'
      });
    }

    // Get parking lot for pricing
    const parkingLot = await ParkingLot.findById(parkingLotId);
    if (!parkingLot) {
      return res.status(404).json({
        success: false,
        message: 'Parking lot not found'
      });
    }

    // Calculate duration and amount
    const start = new Date(startTime);
    const end = new Date(endTime);
    const durationHours = (end - start) / (1000 * 60 * 60);
    let amount = 0;

    if (bookingType === 'hourly') {
      amount = durationHours * parkingLot.pricing.hourly;
    } else {
      const days = Math.ceil(durationHours / 24);
      amount = days * parkingLot.pricing.daily;
    }

    // Create booking with confirmed status (slot is reserved)
    const booking = await Booking.create({
      userId: req.user._id,
      vendorId: parkingLot.vendorId,
      parkingLotId,
      slotId,
      vehicleNumber,
      vehicleType,
      bookingType,
      startTime,
      endTime,
      duration: durationHours,
      amount,
      status: 'confirmed' // Set to confirmed since slot is reserved
    });

    // Update slot status
    await Slot.findByIdAndUpdate(slotId, { status: 'booked' });

    // Update parking lot stats
    await ParkingLot.findByIdAndUpdate(parkingLotId, {
      $inc: { totalBookings: 1 },
      availableSlots: await Slot.countDocuments({ parkingLotId, status: 'available', isActive: true })
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate('userId', 'name email phone')
      .populate('parkingLotId', 'name address')
      .populate('slotId', 'slotNumber slotType');

    res.status(201).json({
      success: true,
      data: populatedBooking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/bookings/:id/check-in
// @desc    Check in for booking
// @access  Private
router.put('/:id/check-in', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Verify authorization: user must be the booking owner, admin, or the vendor
    const isBookingOwner = booking.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    
    // Check if user is the booking owner or admin
    if (!isBookingOwner && !isAdmin) {
      // Check if user is the vendor (vendors can check-in their own bookings)
      // Note: This assumes vendors can also authenticate as users with role 'vendor'
      // For pure vendor authentication, use vendorProtect middleware on separate endpoints
      const isVendor = req.user.role === 'vendor' && booking.vendorId.toString() === req.user._id.toString();
      
      if (!isVendor) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to check-in this booking. Only the booking owner, vendor, or admin can check-in.'
        });
      }
    }

    if (booking.status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: 'Booking must be confirmed before check-in'
      });
    }

    booking.status = 'active';
    booking.checkInTime = new Date();
    await booking.save();

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/bookings/:id/check-out
// @desc    Check out from booking
// @access  Private
router.put('/:id/check-out', protect, [
  body('paymentStatus').isIn(['pending', 'paid', 'failed']).withMessage('Invalid payment status'),
  body('paymentMethod').optional().isIn(['cash', 'card', 'upi', 'wallet'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Verify authorization: user must be the booking owner, admin, or the vendor
    const isBookingOwner = booking.userId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    
    // Check if user is the booking owner or admin
    if (!isBookingOwner && !isAdmin) {
      // Check if user is the vendor (vendors can check-out their own bookings)
      // Note: This assumes vendors can also authenticate as users with role 'vendor'
      // For pure vendor authentication, use vendorProtect middleware on separate endpoints
      const isVendor = req.user.role === 'vendor' && booking.vendorId.toString() === req.user._id.toString();
      
      if (!isVendor) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to check-out this booking. Only the booking owner, vendor, or admin can check-out.'
        });
      }
    }

    if (booking.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Booking must be active before check-out'
      });
    }

    booking.status = 'completed';
    booking.checkOutTime = new Date();
    booking.paymentStatus = req.body.paymentStatus || 'paid';
    booking.paymentMethod = req.body.paymentMethod || booking.paymentMethod;
    booking.transactionId = req.body.transactionId || booking.transactionId;
    await booking.save();

    // Free up the slot
    await Slot.findByIdAndUpdate(booking.slotId, { status: 'available' });

    // Update parking lot available slots
    const parkingLot = await ParkingLot.findById(booking.parkingLotId);
    if (parkingLot) {
      parkingLot.availableSlots = await Slot.countDocuments({
        parkingLotId: booking.parkingLotId,
        status: 'available',
        isActive: true
      });
      await parkingLot.save();
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/bookings/:id/cancel
// @desc    Cancel booking
// @access  Private
router.put('/:id/cancel', protect, [
  body('cancellationReason').optional().trim()
], async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check authorization
    if (req.user.role === 'user' && booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking'
      });
    }

    if (['completed', 'cancelled'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a completed or already cancelled booking'
      });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = req.body.cancellationReason || 'Cancelled by user';
    booking.cancelledAt = new Date();
    await booking.save();

    // Free up the slot
    await Slot.findByIdAndUpdate(booking.slotId, { status: 'available' });

    // Update parking lot available slots
    const parkingLot = await ParkingLot.findById(booking.parkingLotId);
    if (parkingLot) {
      parkingLot.availableSlots = await Slot.countDocuments({
        parkingLotId: booking.parkingLotId,
        status: 'available',
        isActive: true
      });
      await parkingLot.save();
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/bookings/:id/rate
// @desc    Rate and review booking
// @access  Private (User)
router.put('/:id/rate', protect, [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('review').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to rate this booking'
      });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only rate completed bookings'
      });
    }

    booking.rating = req.body.rating;
    booking.review = req.body.review;
    await booking.save();

    // Update parking lot rating
    const parkingLot = await ParkingLot.findById(booking.parkingLotId);
    if (parkingLot) {
      const allBookings = await Booking.find({
        parkingLotId: booking.parkingLotId,
        status: 'completed',
        rating: { $exists: true, $ne: null }
      });
      const avgRating = allBookings.reduce((sum, b) => sum + b.rating, 0) / allBookings.length;
      parkingLot.rating = Math.round(avgRating * 10) / 10;
      await parkingLot.save();
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;

