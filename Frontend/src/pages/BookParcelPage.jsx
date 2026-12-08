import { useState } from 'react';

function BookParcelPage() {
  const [originHub, setOriginHub] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [submittedParcel, setSubmittedParcel] = useState(null);

  const numericWeight = Number(weightKg);
  const hasValidWeight =
    weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight > 0;
  const baseCharge = hasValidWeight ? 50 + 20 * numericWeight : 0;
  const estimatedCharge = hasValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : 0;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!originHub.trim() || !destinationCity.trim() || !hasValidWeight) {
      return;
    }

    setSubmittedParcel({
      originHub: originHub.trim(),
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge: estimatedCharge,
    });
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="page-subtitle">
          Enter shipment details to calculate charges and prepare a booking.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="originHub">Origin Hub</label>
            <input
              id="originHub"
              type="text"
              value={originHub}
              onChange={(e) => setOriginHub(e.target.value)}
              placeholder="e.g. Ahmedabad Central Hub"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="weightKg">Weight (kg)</label>
            <input
              id="weightKg"
              type="number"
              min="0.1"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="e.g. 2"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="serviceType">Service Type</label>
            <select
              id="serviceType"
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">standard</option>
              <option value="express">express</option>
            </select>
          </div>

          <div className="charge-preview">
            Estimated charge: ₹{estimatedCharge}
          </div>

          <button type="submit" className="btn btn-primary">
            Confirm Booking
          </button>
        </form>

        {submittedParcel && (
          <div className="booking-summary" role="status">
            <h2>Booking Summary</h2>
            <p>
              {submittedParcel.originHub} → {submittedParcel.destinationCity} (
              {submittedParcel.weightKg} kg, {submittedParcel.serviceType}) — ₹
              {submittedParcel.charge}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default BookParcelPage;
