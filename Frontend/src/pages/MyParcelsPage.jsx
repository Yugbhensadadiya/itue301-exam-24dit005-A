import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchMyParcels = async (showLoader = true) => {
      if (showLoader) {
        setLoading(true);
        setError('');
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          if (isMounted && showLoader) {
            setError('Unable to load your parcels. Please try again.');
          }
          return;
        }

        if (isMounted) {
          setParcels(Array.isArray(data.parcels) ? data.parcels : []);
        }
      } catch {
        if (isMounted && showLoader) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (isMounted && showLoader) {
          setLoading(false);
        }
      }
    };

    fetchMyParcels(true);
    const intervalId = setInterval(() => {
      fetchMyParcels(false);
    }, 15000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    const targetParcel = parcels.find((p) => p.trackingId === trackingId);
    if (!targetParcel) return;

    setError('');
    setSuccessMessage('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/parcels/${targetParcel._id}/cancel`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Unable to cancel parcel.');
        return;
      }

      setParcels((prevParcels) =>
        prevParcels.map((parcel) =>
          parcel._id === targetParcel._id
            ? { ...parcel, status: data.parcel?.status || 'cancelled' }
            : parcel
        )
      );
      setSuccessMessage(`Parcel ${trackingId} cancelled successfully.`);
    } catch {
      setError('Unable to cancel parcel. Please try again.');
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>My Parcels</h1>
        <p className="page-subtitle">
          View your shipment statuses and cancel booked parcels.
        </p>
      </div>

      <div className="filter-bar" role="group" aria-label="Filter parcels by status">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            className={`filter-btn ${statusFilter === status ? 'active' : ''}`}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </button>
        ))}
      </div>

      {loading && <p className="loading-fallback">Loading your parcels...</p>}

      {!loading && error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {!loading && successMessage && (
        <p className="form-success" role="status">
          {successMessage}
        </p>
      )}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card">
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            No parcels found{statusFilter !== 'All' ? ` with status "${statusFilter}"` : ''}.
          </p>
        </div>
      )}

      {!loading && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyParcelsPage;
