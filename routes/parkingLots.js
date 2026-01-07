const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const ParkingLot = require('../models/ParkingLot');
const Slot = require('../models/Slot');
const { vendorProtect, protect } = require('../middleware/auth');

// @route   GET /api/parking-lots
// @desc    Get all parking lots
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { city, isActive, minPrice, maxPrice } = req.query;
    let query = {};

    if (city) {
      query['address.city'] = new RegExp(city, 'i');
    }
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    let parkingLots = await ParkingLot.find(query)
      .populate('vendorId', 'businessName ownerName email phone')
      .sort({ createdAt: -1 });

    // Filter by price range if provided
    if (minPrice || maxPrice) {
      parkingLots = parkingLots.filter(lot => {
        const hourlyPrice = lot.pricing.hourly;
        if (minPrice && hourlyPrice < parseFloat(minPrice)) return false;
        if (maxPrice && hourlyPrice > parseFloat(maxPrice)) return false;
        return true;
      });
    }

    res.json({
      success: true,
      count: parkingLots.length,
      data: parkingLots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/parking-lots/vendor/my-lots
// @desc    Get vendor's parking lots
// @access  Private (Vendor)
router.get('/vendor/my-lots', vendorProtect, async (req, res) => {
  try {
    const parkingLots = await ParkingLot.find({ vendorId: req.vendor._id })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: parkingLots.length,
      data: parkingLots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/parking-lots/:id
// @desc    Get single parking lot
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const parkingLot = await ParkingLot.findById(req.params.id)
      .populate('vendorId', 'businessName ownerName email phone rating');

    if (!parkingLot) {
      return res.status(404).json({
        success: false,
        message: 'Parking lot not found'
      });
    }

    // Fetch slots separately since they're not a field on ParkingLot
    const Slot = require('../models/Slot');
    const slots = await Slot.find({ 
      parkingLotId: parkingLot._id, 
      isActive: true 
    }).sort({ slotNumber: 1 });

    // Convert parking lot to object and add slots
    const parkingLotData = parkingLot.toObject();
    parkingLotData.slots = slots;

    res.json({
      success: true,
      data: parkingLotData
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   POST /api/parking-lots
// @desc    Create new parking lot
// @access  Private (Vendor)
router.post('/', vendorProtect, [
  body('name').trim().notEmpty().withMessage('Parking lot name is required'),
  body('totalSlots').isInt({ min: 1 }).withMessage('Total slots must be at least 1'),
  body('address.street').trim().notEmpty().withMessage('Street address is required'),
  body('address.city').trim().notEmpty().withMessage('City is required'),
  body('address.state').trim().notEmpty().withMessage('State is required'),
  body('address.coordinates.latitude').isFloat().withMessage('Valid latitude is required'),
  body('address.coordinates.longitude').isFloat().withMessage('Valid longitude is required'),
  body('pricing.hourly').isFloat({ min: 0 }).withMessage('Hourly price must be a positive number'),
  body('pricing.daily').isFloat({ min: 0 }).withMessage('Daily price must be a positive number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const parkingLot = await ParkingLot.create({
      ...req.body,
      vendorId: req.vendor._id,
      availableSlots: req.body.totalSlots
    });

    res.status(201).json({
      success: true,
      data: parkingLot
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/parking-lots/:id
// @desc    Update parking lot
// @access  Private (Vendor)
router.put('/:id', vendorProtect, async (req, res) => {
  try {
    let parkingLot = await ParkingLot.findById(req.params.id);

    if (!parkingLot) {
      return res.status(404).json({
        success: false,
        message: 'Parking lot not found'
      });
    }

    // Check if vendor owns this parking lot
    if (parkingLot.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this parking lot'
      });
    }

    parkingLot = await ParkingLot.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: parkingLot
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   DELETE /api/parking-lots/:id
// @desc    Delete parking lot
// @access  Private (Vendor)
router.delete('/:id', vendorProtect, async (req, res) => {
  try {
    const parkingLot = await ParkingLot.findById(req.params.id);

    if (!parkingLot) {
      return res.status(404).json({
        success: false,
        message: 'Parking lot not found'
      });
    }

    if (parkingLot.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this parking lot'
      });
    }

    await ParkingLot.findByIdAndUpdate(req.params.id, { isActive: false });
    await Slot.updateMany({ parkingLotId: req.params.id }, { isActive: false });

    res.json({
      success: true,
      message: 'Parking lot deactivated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;

