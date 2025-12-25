# Quick Setup Guide

## Step 1: Install MongoDB

### Option A: Local MongoDB Installation
1. Download MongoDB from https://www.mongodb.com/try/download/community
2. Install and start MongoDB service
3. MongoDB will run on `mongodb://localhost:27017` by default

### Option B: MongoDB Atlas (Cloud - Recommended for beginners)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a new cluster (free tier available)
4. Get your connection string
5. Update `MONGODB_URI` in `.env` file

## Step 2: Install Node.js Dependencies

```bash
npm install
```

## Step 3: Configure Environment Variables

1. Copy `env-setup.txt` to `.env`:
   ```bash
   # On Windows PowerShell
   Copy-Item env-setup.txt .env
   
   # On Windows CMD
   copy env-setup.txt .env
   
   # On Linux/Mac
   cp env-setup.txt .env
   ```

2. Edit `.env` file and update:
   - `MONGODB_URI` - Your MongoDB connection string
   - `JWT_SECRET` - A random secret string (use a strong password)

## Step 4: Set Up Database

Run the database setup script to create indexes:

```bash
npm run setup-db
```

To also create sample data:

```bash
npm run setup-db -- --sample
```

## Step 5: Start the Server

```bash
# Development mode (auto-reload on changes)
npm run dev

# Production mode
npm start
```

The API will be running at: `http://localhost:3000`

## Step 6: Test the API

### Test Health Endpoint
```bash
# Using curl
curl http://localhost:3000/api/health

# Or open in browser
http://localhost:3000/api/health
```

### Register a User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"John Doe\",\"email\":\"john@example.com\",\"phone\":\"1234567890\",\"password\":\"password123\",\"vehicleNumber\":\"ABC1234\",\"vehicleType\":\"car\"}"
```

### Register a Vendor
```bash
curl -X POST http://localhost:3000/api/auth/vendor/register \
  -H "Content-Type: application/json" \
  -d "{\"businessName\":\"City Parking\",\"ownerName\":\"Jane Smith\",\"email\":\"vendor@example.com\",\"phone\":\"9876543210\",\"password\":\"password123\",\"address\":{\"street\":\"123 Main St\",\"city\":\"Mumbai\",\"state\":\"Maharashtra\",\"zipCode\":\"400001\"}}"
```

## MongoDB Collections Overview

After setup, your MongoDB database will have these collections:

1. **users** - End users who book parking slots
2. **vendors** - Parking lot owners/vendors
3. **parkinglots** - Parking lot information
4. **slots** - Individual parking slots
5. **bookings** - Booking records

## Common Issues

### MongoDB Connection Error
- Make sure MongoDB is running (if using local)
- Check your `MONGODB_URI` in `.env` file
- For Atlas, ensure your IP is whitelisted

### Port Already in Use
- Change `PORT` in `.env` file
- Or stop the process using port 3000

### Module Not Found
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then run `npm install`

## Next Steps

1. Use Postman or similar tool to test all API endpoints
2. Build a frontend application to consume these APIs
3. Add payment gateway integration
4. Deploy to a cloud platform (Heroku, AWS, etc.)

## API Documentation

See `README.md` for complete API documentation and endpoint details.

