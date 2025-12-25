const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

// Import models
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const ParkingLot = require('../models/ParkingLot');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');

const setupDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('MongoDB Connected...');

    // Create indexes
    console.log('Creating indexes...');
    
    // User indexes
    await User.collection.createIndex({ email: 1 }, { unique: true });
    
    // Vendor indexes
    await Vendor.collection.createIndex({ email: 1 }, { unique: true });
    
    // ParkingLot indexes
    await ParkingLot.collection.createIndex({ vendorId: 1 });
    await ParkingLot.collection.createIndex({ 'address.city': 1 });
    await ParkingLot.collection.createIndex({ 'address.coordinates': '2dsphere' });
    
    // Slot indexes
    await Slot.collection.createIndex({ parkingLotId: 1, slotNumber: 1 }, { unique: true });
    await Slot.collection.createIndex({ parkingLotId: 1, status: 1 });
    
    // Booking indexes
    await Booking.collection.createIndex({ userId: 1, status: 1 });
    await Booking.collection.createIndex({ parkingLotId: 1, status: 1 });
    await Booking.collection.createIndex({ slotId: 1, startTime: 1, endTime: 1 });

    console.log('Indexes created successfully!');

    // Optional: Create sample data
    const createSampleData = process.argv.includes('--sample');
    
    if (createSampleData) {
      console.log('Creating sample data...');
      
      // Create sample user
      const sampleUser = await User.findOne({ email: 'user@example.com' });
      if (!sampleUser) {
        await User.create({
          name: 'John Doe',
          email: 'user@example.com',
          phone: '1234567890',
          password: 'password123',
          vehicleNumber: 'ABC1234',
          vehicleType: 'car'
        });
        console.log('Sample user created: user@example.com / password123');
      }

      // Create sample vendor
      const sampleVendor = await Vendor.findOne({ email: 'vendor@example.com' });
      if (!sampleVendor) {
        await Vendor.create({
          businessName: 'City Parking Solutions',
          ownerName: 'Jane Smith',
          email: 'vendor@example.com',
          phone: '9876543210',
          password: 'password123',
          address: {
            street: '123 Main Street',
            city: 'Mumbai',
            state: 'Maharashtra',
            zipCode: '400001',
            country: 'India'
          },
          isVerified: true
        });
        console.log('Sample vendor created: vendor@example.com / password123');
      }
    }

    console.log('Database setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error setting up database:', error);
    process.exit(1);
  }
};

setupDatabase();

