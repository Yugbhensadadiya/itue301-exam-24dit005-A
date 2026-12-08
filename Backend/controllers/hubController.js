const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const getHubs = async (req, res, next) => {
  try {
    const hubs = await Hub.find({}).sort({ name: 1 });
    return res.status(200).json({
      success: true,
      hubs,
    });
  } catch (error) {
    return next(error);
  }
};

const toggleHubOperational = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid hub ID',
      });
    }

    const hub = await Hub.findById(id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    return res.status(200).json({
      success: true,
      message: 'Hub operational status updated',
      hub,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getHubs,
  toggleHubOperational,
};
