const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const Hub = require('../models/Hub');

const REQUIRED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Vadodara Main Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Surat Regional Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: false,
  },
  {
    name: 'Rajkot Main Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: true,
  },
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
];

const seedHubs = async () => {
  await connectDB();

  try {
    const existingHubs = await Hub.find({}).lean();
    console.log(`Existing hubs before seed: ${existingHubs.length}`);

    const newlyInserted = [];
    const alreadyPresent = [];

    for (const requiredHub of REQUIRED_HUBS) {
      const existing = await Hub.findOne({ name: requiredHub.name });
      if (existing) {
        alreadyPresent.push(existing.name);
      } else {
        const created = await Hub.create(requiredHub);
        newlyInserted.push(created.name);
      }
    }

    const totalHubs = await Hub.find({}).sort({ name: 1 }).lean();
    console.log('Already present:', alreadyPresent);
    console.log('Newly inserted:', newlyInserted);
    console.log('Total hubs in MongoDB:', totalHubs.length);
    console.log(
      'Hubs:',
      JSON.stringify(
        totalHubs.map((h) => ({
          _id: h._id,
          name: h.name,
          city: h.city,
          pincode: h.pincode,
          isOperational: h.isOperational,
        }))
      )
    );
  } finally {
    await mongoose.connection.close();
  }
};

seedHubs();
