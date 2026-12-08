const crypto = require('crypto');
const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');

const generateTrackingId = () => {
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SP-${randomPart}`;
};

const calculateParcelCharge = (weightKg, serviceType) => {
  const baseCharge = 50 + 20 * weightKg;
  const total = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(total);
};

const getHubs = async (req, res) => {
  try {
    const hubs = await Hub.find({}).sort({ name: 1 });
    return res.status(200).json({
      success: true,
      hubs,
    });
  } catch (error) {
    console.error('Get hubs error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

const bookParcel = async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Only customers can book parcels',
      });
    }

    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!originHubId || !destinationCity || weightKg === undefined || !serviceType) {
      return res.status(400).json({
        success: false,
        message: 'originHubId, destinationCity, weightKg, and serviceType are required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(originHubId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid originHubId',
      });
    }

    const trimmedDestination = String(destinationCity).trim();
    if (!trimmedDestination) {
      return res.status(400).json({
        success: false,
        message: 'Destination city is required',
      });
    }

    const numericWeight = Number(weightKg);
    if (!Number.isFinite(numericWeight) || numericWeight <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Weight must be a positive number',
      });
    }

    if (serviceType !== 'standard' && serviceType !== 'express') {
      return res.status(400).json({
        success: false,
        message: 'Service type must be either standard or express',
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub does not exist.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message:
          'Selected hub is currently non-operational. Please select another hub.',
      });
    }

    const charge = calculateParcelCharge(numericWeight, serviceType);

    let trackingId = generateTrackingId();
    while (await Parcel.exists({ trackingId })) {
      trackingId = generateTrackingId();
    }

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: trimmedDestination,
      weightKg: numericWeight,
      serviceType,
      charge,
      status: 'booked',
    });

    const customerDoc = await Customer.findById(req.user.id)
      .select('email')
      .lean();

    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customerDoc ? customerDoc.email : 'unknown',
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully',
      parcel,
    });
  } catch (error) {
    console.error('Book parcel error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

const getMyParcels = async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Only customers can view their parcels',
      });
    }

    const parcels = await Parcel.find({
      customerId: req.user.id,
    })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (error) {
    console.error('Get my parcels error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

const cancelParcel = async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Only customers can cancel their parcels',
      });
    }

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this parcel',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked parcels can be cancelled',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully',
      parcel,
    });
  } catch (error) {
    console.error('Cancel parcel error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

const VALID_STATUSES = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const getAllParcels = async (req, res) => {
  try {
    const parcels = await Parcel.find({})
      .sort({ createdAt: -1 })
      .populate('customerId', 'name email phone')
      .populate('originHubId', 'name city pincode');

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (error) {
    console.error('Get all parcels error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

const updateParcelStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID',
      });
    }

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    const expectedNextStatus = NEXT_STATUS[parcel.status];
    if (!expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Parcel with status '${parcel.status}' cannot be updated further`,
      });
    }

    if (status !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: '${parcel.status}' can only move to '${expectedNextStatus}'`,
      });
    }

    parcel.status = status;
    await parcel.save();

    await parcel.populate('customerId', 'name email phone');
    await parcel.populate('originHubId', 'name city pincode');

    return res.status(200).json({
      success: true,
      message: 'Parcel status updated successfully',
      parcel,
    });
  } catch (error) {
    console.error('Update parcel status error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

module.exports = {
  getHubs,
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
};
