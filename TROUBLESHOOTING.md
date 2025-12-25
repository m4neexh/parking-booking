# Troubleshooting Guide

## "This site can't be reached" Error

If you're getting "This site can't be reached", follow these steps:

### Step 1: Check if Server is Running

Open a new terminal/command prompt and run:
```bash
cd c:\xampp\htdocs\kishan
node server.js
```

You should see:
```
MongoDB Connected: localhost:27017
Server running in development mode on port 3000
```

If you see errors, continue with the steps below.

### Step 2: Check MongoDB Connection

**If using Local MongoDB:**
1. Make sure MongoDB is installed and running
2. Check if MongoDB service is running:
   - Open Services (services.msc)
   - Look for "MongoDB" service
   - Make sure it's running

**If using MongoDB Atlas (Cloud):**
1. Make sure your `.env` file has the correct connection string
2. Make sure your IP address is whitelisted in MongoDB Atlas
3. Check your username and password in the connection string

### Step 3: Verify .env File

Make sure your `.env` file exists and has these values:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/parking_booking
JWT_SECRET=parking_booking_secret_key_2024_change_in_production
JWT_EXPIRE=7d
```

**Important:** 
- If using MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string
- Change `JWT_SECRET` to a random strong password

### Step 4: Install Dependencies

If you haven't installed dependencies yet:
```bash
cd c:\xampp\htdocs\kishan
npm install
```

### Step 5: Common Errors and Solutions

#### Error: "Cannot find module"
**Solution:** Run `npm install` again

#### Error: "MongoDB connection failed"
**Solution:** 
- Check if MongoDB is running (local) or connection string is correct (Atlas)
- For local MongoDB, start the MongoDB service
- For Atlas, check your connection string and IP whitelist

#### Error: "Port 3000 already in use"
**Solution:** 
- Change PORT in `.env` to another number (e.g., 3001)
- Or stop the process using port 3000

#### Error: "EADDRINUSE"
**Solution:** Another application is using port 3000. Change the port in `.env` file.

### Step 6: Test the Server

Once the server is running, test it:

1. **Open browser and go to:**
   ```
   http://localhost:3000
   ```

2. **Or test the health endpoint:**
   ```
   http://localhost:3000/api/health
   ```

3. **Using curl (if available):**
   ```bash
   curl http://localhost:3000/api/health
   ```

### Step 7: Check Server Logs

When you start the server, you should see:
- MongoDB connection message
- Server running message
- Any error messages

Read the error messages carefully - they will tell you what's wrong.

### Quick Fix Checklist

- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file exists and is configured
- [ ] MongoDB is running (local) or connection string is correct (Atlas)
- [ ] Server is started (`node server.js` or `npm start`)
- [ ] No port conflicts
- [ ] Firewall is not blocking port 3000

### Still Having Issues?

1. **Check if Node.js is installed:**
   ```bash
   node --version
   ```
   Should show v14 or higher

2. **Check if npm is installed:**
   ```bash
   npm --version
   ```

3. **Try running in development mode:**
   ```bash
   npm run dev
   ```
   This uses nodemon which auto-restarts on changes

4. **Check the exact error message** in the terminal where you started the server

### Alternative: Use Different Port

If port 3000 is busy, edit `.env` file:
```env
PORT=3001
```

Then access the API at: `http://localhost:3001`

