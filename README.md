# Parking Slot Booking API

A complete RESTful API for a parking slot booking system built with Node.js, Express, and MongoDB. This system allows users to book parking slots and vendors to manage their parking lots.

## Features

- **User Management**: Registration, login, and profile management for end users
- **Vendor Management**: Registration and management for parking lot owners
- **Parking Lot Management**: Create and manage parking lots with location, pricing, and amenities
- **Slot Management**: Create and manage individual parking slots
- **Booking System**: Book, check-in, check-out, and cancel parking slots
- **Rating & Reviews**: Users can rate and review their parking experience
- **Authentication**: JWT-based authentication for secure API access
- **Authorization**: Role-based access control (User, Vendor, Admin)

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **express-validator** - Input validation

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- npm or yarn

## Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd kishan
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env`
   - Update the following variables:
     ```env
     PORT=3000
     MONGODB_URI=mongodb://localhost:27017/parking_booking
     JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
     JWT_EXPIRE=7d
     ```

4. **Start MongoDB**
   - If using local MongoDB, make sure MongoDB service is running
   - For MongoDB Atlas, use the connection string in `MONGODB_URI`

5. **Set up database and indexes**
   ```bash
   npm run setup-db
   ```

6. **Start the server**
   ```bash
   # Development mode (with auto-reload)
   npm run dev

   # Production mode
   npm start
   ```

The API will be available at `http://localhost:3000`

## Database Collections

The MongoDB database includes the following collections:

### 1. **users**
Stores user information:
- Personal details (name, email, phone)
- Authentication (password - hashed)
- Vehicle information
- Role (user, vendor, admin)

### 2. **vendors**
Stores vendor/owner information:
- Business details (business name, owner name)
- Contact information
- Address
- Business license and tax information
- Bank account details
- Verification status

### 3. **parkinglots**
Stores parking lot information:
- Vendor reference
- Location (address with coordinates)
- Total and available slots
- Pricing (hourly, daily)
- Operating hours
- Amenities
- Ratings and statistics

### 4. **slots**
Stores individual parking slot information:
- Parking lot reference
- Slot number and type
- Floor number
- Status (available, booked, maintenance, reserved)

### 5. **bookings**
Stores booking information:
- User, vendor, parking lot, and slot references
- Vehicle details
- Booking time and duration
- Amount and payment status
- Check-in/check-out times
- Ratings and reviews

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/vendor/register` - Register a new vendor
- `POST /api/auth/vendor/login` - Login vendor
- `GET /api/auth/me` - Get current user (Protected)

### Vendors

- `GET /api/vendors` - Get all vendors
- `GET /api/vendors/:id` - Get single vendor
- `PUT /api/vendors/:id` - Update vendor (Protected - Vendor)
- `DELETE /api/vendors/:id` - Delete vendor (Protected - Vendor)

### Parking Lots

- `GET /api/parking-lots` - Get all parking lots (with filters: city, isActive, minPrice, maxPrice)
- `GET /api/parking-lots/:id` - Get single parking lot
- `POST /api/parking-lots` - Create parking lot (Protected - Vendor)
- `PUT /api/parking-lots/:id` - Update parking lot (Protected - Vendor)
- `DELETE /api/parking-lots/:id` - Delete parking lot (Protected - Vendor)
- `GET /api/parking-lots/vendor/my-lots` - Get vendor's parking lots (Protected - Vendor)

### Slots

- `GET /api/slots/parking-lot/:parkingLotId` - Get slots for a parking lot
- `GET /api/slots/:id` - Get single slot
- `POST /api/slots` - Create slot (Protected - Vendor)
- `POST /api/slots/bulk` - Create multiple slots (Protected - Vendor)
- `PUT /api/slots/:id` - Update slot (Protected - Vendor)
- `DELETE /api/slots/:id` - Delete slot (Protected - Vendor)

### Bookings

- `GET /api/bookings` - Get all bookings (Protected)
- `GET /api/bookings/:id` - Get single booking (Protected)
- `POST /api/bookings` - Create booking (Protected - User)
- `PUT /api/bookings/:id/check-in` - Check in (Protected)
- `PUT /api/bookings/:id/check-out` - Check out (Protected)
- `PUT /api/bookings/:id/cancel` - Cancel booking (Protected)
- `PUT /api/bookings/:id/rate` - Rate booking (Protected - User)
- `GET /api/bookings/vendor/my-bookings` - Get vendor's bookings (Protected - Vendor)

## Authentication

All protected routes require a JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## Example API Requests

### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "1234567890",
  "password": "password123",
  "vehicleNumber": "ABC1234",
  "vehicleType": "car"
}
```

### Create Parking Lot (Vendor)
```bash
POST /api/parking-lots
Authorization: Bearer <vendor_token>
Content-Type: application/json

{
  "name": "Downtown Parking",
  "description": "Secure parking in city center",
  "totalSlots": 50,
  "address": {
    "street": "123 Main St",
    "city": "Mumbai",
    "state": "Maharashtra",
    "zipCode": "400001",
    "coordinates": {
      "latitude": 19.0760,
      "longitude": 72.8777
    }
  },
  "pricing": {
    "hourly": 50,
    "daily": 500
  },
  "operatingHours": {
    "openTime": "06:00",
    "closeTime": "22:00",
    "is24Hours": false
  },
  "amenities": ["security", "cctv", "covered"]
}
```

### Create Booking (User)
```bash
POST /api/bookings
Authorization: Bearer <user_token>
Content-Type: application/json

{
  "parkingLotId": "parking_lot_id",
  "slotId": "slot_id",
  "vehicleNumber": "ABC1234",
  "vehicleType": "car",
  "bookingType": "hourly",
  "startTime": "2024-01-15T10:00:00Z",
  "endTime": "2024-01-15T14:00:00Z"
}
```

## Sample Data

To create sample data for testing, run:

```bash
npm run setup-db -- --sample
```

This will create:
- Sample user: `user@example.com` / `password123`
- Sample vendor: `vendor@example.com` / `password123`

## Project Structure

```
parking-booking-api/
├── config/
│   └── database.js          # MongoDB connection
├── middleware/
│   └── auth.js              # Authentication middleware
├── models/
│   ├── User.js              # User model
│   ├── Vendor.js            # Vendor model
│   ├── ParkingLot.js        # Parking lot model
│   ├── Slot.js              # Slot model
│   └── Booking.js           # Booking model
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── vendors.js           # Vendor routes
│   ├── parkingLots.js       # Parking lot routes
│   ├── slots.js             # Slot routes
│   └── bookings.js          # Booking routes
├── scripts/
│   └── setupDatabase.js     # Database setup script
├── utils/
│   └── generateToken.js     # JWT token generator
├── .env.example             # Environment variables example
├── .gitignore
├── package.json
├── README.md
└── server.js                # Main server file
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error message",
  "errors": [] // For validation errors
}
```

## Security Notes

- Passwords are hashed using bcryptjs
- JWT tokens are used for authentication
- Input validation using express-validator
- Role-based authorization
- MongoDB injection protection via Mongoose

## Future Enhancements

- Payment gateway integration
- Real-time slot availability updates
- Push notifications
- Advanced search with geolocation
- Admin dashboard APIs
- Analytics and reporting
- Multi-language support

## License

ISC

## Support

For issues or questions, please create an issue in the repository.

