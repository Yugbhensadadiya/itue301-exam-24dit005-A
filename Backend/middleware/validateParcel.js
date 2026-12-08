const validateParcel = (req, res, next) => {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (!destinationCity || String(destinationCity).trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and cannot be empty',
    });
  }

  const numericWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    !Number.isFinite(numericWeight) ||
    numericWeight <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid positive number',
    });
  }

  if (serviceType !== 'standard' && serviceType !== 'express') {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express',
    });
  }

  return next();
};

module.exports = validateParcel;
