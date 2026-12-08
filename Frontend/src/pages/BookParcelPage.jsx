import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [isBooking, setIsBooking] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const refreshHubs = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/hubs`);
      const data = await response.json();
      if (response.ok && Array.isArray(data.hubs)) {
        setHubs(data.hubs);
        setOriginHubId((currentId) => {
          const currentHub = data.hubs.find((h) => h._id === currentId);
          if (currentHub && currentHub.isOperational) {
            return currentId;
          }
          const firstOperational = data.hubs.find((h) => h.isOperational);
          return firstOperational ? firstOperational._id : '';
        });
      }
    } catch {
      setError((prev) =>
        prev || 'Unable to load origin hubs. Please refresh the page.'
      );
    } finally {
      setHubsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadInitialHubs = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/hubs`);
        const data = await response.json();
        if (isMounted && response.ok && Array.isArray(data.hubs)) {
          setHubs(data.hubs);
          const firstOperational = data.hubs.find((h) => h.isOperational);
          setOriginHubId(firstOperational ? firstOperational._id : '');
        }
      } catch {
        if (isMounted) {
          setError('Unable to load origin hubs. Please refresh the page.');
        }
      } finally {
        if (isMounted) {
          setHubsLoading(false);
        }
      }
    };

    loadInitialHubs();

    const handleWindowFocus = () => {
      refreshHubs();
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [refreshHubs]);

  const numericWeight = Number(weightKg);
  const hasValidWeight =
    weightKg !== '' && !Number.isNaN(numericWeight) && numericWeight > 0;
  const baseCharge = hasValidWeight ? 50 + 20 * numericWeight : 0;
  const estimatedCharge = hasValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBookedParcel(null);

    if (!originHubId || !destinationCity.trim() || !hasValidWeight) {
      setError('Please select an operational hub and fill all required fields.');
      return;
    }

    setIsBooking(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to book parcel. Please try again.');
        await refreshHubs();
        return;
      }

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('');
    } catch {
      setError('Unable to connect to the server. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="page-subtitle">
          Enter shipment details to calculate charges and create a booking.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="originHub">Origin Hub</label>
            <select
              id="originHub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading}
              required
            >
              {hubs.length === 0 ? (
                <option value="">
                  {hubsLoading ? 'Loading hubs...' : 'No hubs available'}
                </option>
              ) : (
                <>
                  {!originHubId && (
                    <option value="">Select an operational hub</option>
                  )}
                  {hubs.map((hub) => (
                    <option
                      key={hub._id}
                      value={hub._id}
                      disabled={!hub.isOperational}
                    >
                      {hub.name} ({hub.city}) –{' '}
                      {hub.isOperational ? 'Operational' : 'Non-Operational'}
                    </option>
                  ))}
                </>
              )}
            </select>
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

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={isBooking || hubsLoading || !originHubId}
          >
            {isBooking ? 'Booking Parcel...' : 'Book Parcel'}
          </button>
        </form>

        {bookedParcel && (
          <div className="booking-summary" role="status">
            <h2>Parcel Booked Successfully</h2>
            <p>
              Tracking ID: <strong>{bookedParcel.trackingId}</strong> |{' '}
              Destination: {bookedParcel.destinationCity} | Charge: ₹
              {bookedParcel.charge} | Status: {bookedParcel.status}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default BookParcelPage;
