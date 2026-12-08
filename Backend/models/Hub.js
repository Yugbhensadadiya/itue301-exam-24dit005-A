const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'Hub',
  }
);

const Hub = mongoose.model('Hub', hubSchema, 'Hub');

module.exports = Hub;
