const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Slot = require('../models/Slot');
const ParkingLot = require('../models/ParkingLot');
const { vendorProtect, protect } = require('../middleware/auth');

// @route   GET /api/slots/parking-lot/:parkingLotId
// @desc    Get all slots for a parking lot
// @access  Public
router.get('/parking-lot/:parkingLotId', async (req, res) => {
  try {
    const { status } = req.query;
    let query = { parkingLotId: req.params.parkingLotId, isActive: true };

    if (status) {
      query.status = status;
    }

    const slots = await Slot.find(query).sort({ slotNumber: 1 });

    res.json({
      success: true,
      count: slots.length,
      data: slots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/slots/:id
// @desc    Get single slot
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id)
      .populate('parkingLotId');

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      });
    }

    res.json({
      success: true,
      data: slot
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   POST /api/slots
// @desc    Create new slot
// @access  Private (Vendor)
router.post('/', vendorProtect, [
  body('parkingLotId').notEmpty().withMessage('Parking lot ID is required'),
  body('slotNumber').trim().notEmpty().withMessage('Slot number is required'),
  body('slotType').isIn(['car', 'bike', 'truck', 'disabled', 'ev_charging']).withMessage('Invalid slot type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    // Check if parking lot exists and belongs to vendor
    const parkingLot = await ParkingLot.findById(req.body.parkingLotId);
    if (!parkingLot) {
      return res.status(404).json({
        success: false,
        message: 'Parking lot not found'
      });
    }

    if (parkingLot.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add slots to this parking lot'
      });
    }

    const slot = await Slot.create(req.body);

    // Update parking lot total slots
    await ParkingLot.findByIdAndUpdate(req.body.parkingLotId, {
      totalSlots: await Slot.countDocuments({ parkingLotId: req.body.parkingLotId, isActive: true })
    });

    res.status(201).json({
      success: true,
      data: slot
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   POST /api/slots/bulk
// @desc    Create multiple slots at once
// @access  Private (Vendor)
router.post('/bulk', vendorProtect, [
  body('parkingLotId').notEmpty().withMessage('Parking lot ID is required'),
  body('slots').isArray({ min: 1 }).withMessage('Slots array is required'),
  body('slots.*.slotNumber').trim().notEmpty().withMessage('Slot number is required'),
  body('slots.*.slotType').isIn(['car', 'bike', 'truck', 'disabled', 'ev_charging']).withMessage('Invalid slot type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { parkingLotId, slots } = req.body;

    // Check if parking lot exists and belongs to vendor
    const parkingLot = await ParkingLot.findById(parkingLotId);
    if (!parkingLot) {
      return res.status(404).json({
        success: false,
        message: 'Parking lot not found'
      });
    }

    if (parkingLot.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add slots to this parking lot'
      });
    }

    // Add parkingLotId to each slot
    const slotsToCreate = slots.map(slot => ({
      ...slot,
      parkingLotId
    }));

    const createdSlots = await Slot.insertMany(slotsToCreate);

    // Update parking lot total slots
    await ParkingLot.findByIdAndUpdate(parkingLotId, {
      totalSlots: await Slot.countDocuments({ parkingLotId, isActive: true })
    });

    res.status(201).json({
      success: true,
      count: createdSlots.length,
      data: createdSlots
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/slots/:id
// @desc    Update slot
// @access  Private (Vendor)
router.put('/:id', vendorProtect, async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id).populate('parkingLotId');

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      });
    }

    // Check if vendor owns the parking lot
    if (slot.parkingLotId.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this slot'
      });
    }

    const updatedSlot = await Slot.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      data: updatedSlot
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   DELETE /api/slots/:id
// @desc    Delete slot
// @access  Private (Vendor)
router.delete('/:id', vendorProtect, async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id).populate('parkingLotId');

    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Slot not found'
      });
    }

    if (slot.parkingLotId.vendorId.toString() !== req.vendor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this slot'
      });
    }

    await Slot.findByIdAndUpdate(req.params.id, { isActive: false });

    // Update parking lot total slots
    const parkingLotId = slot.parkingLotId._id;
    await ParkingLot.findByIdAndUpdate(parkingLotId, {
      totalSlots: await Slot.countDocuments({ parkingLotId, isActive: true })
    });

    res.json({
      success: true,
      message: 'Slot deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;

