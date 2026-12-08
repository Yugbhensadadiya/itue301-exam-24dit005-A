import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_COLORS = {
  booked: { backgroundColor: '#2563eb', color: '#ffffff' },
  'in-transit': { backgroundColor: '#ea580c', color: '#ffffff' },
  'out-for-delivery': { backgroundColor: '#7c3aed', color: '#ffffff' },
  delivered: { backgroundColor: '#16a34a', color: '#ffffff' },
  cancelled: { backgroundColor: '#6b7280', color: '#ffffff' },
};

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

function AgentPanel() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notification, setNotification] = useState({ type: '', text: '' });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [updatingParcelId, setUpdatingParcelId] = useState('');
  const [updatingHubId, setUpdatingHubId] = useState('');
  const [selectedParcel, setSelectedParcel] = useState(null);

  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();
  const displayName = customer?.name || customer?.email || customer;

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/v1/parcels`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_BASE_URL}/api/v1/hubs`),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const parcelsData = await parcelsRes.json();
        const hubsData = await hubsRes.json();

        if (!isMounted) return;

        if (!parcelsRes.ok) {
          setError(parcelsData.message || 'Unable to load parcels.');
          return;
        }

        setError('');
        setParcels(Array.isArray(parcelsData.parcels) ? parcelsData.parcels : []);
        if (hubsRes.ok && Array.isArray(hubsData.hubs)) {
          setHubs(hubsData.hubs);
        }
      } catch {
        if (isMounted) {
          setError('Unable to load dashboard data. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate, reloadTick]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadTick((prev) => prev + 1);
  };

  const handleUpdateStatus = async (parcel) => {
    const nextStatus = NEXT_STATUS[parcel.status];
    if (!nextStatus) return;

    setNotification({ type: '', text: '' });
    setUpdatingParcelId(parcel._id);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/parcels/${parcel._id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (response.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setNotification({
          type: 'error',
          text: data.message || 'Failed to update parcel status.',
        });
        return;
      }

      const updatedParcel = data.parcel;
      setParcels((prev) =>
        prev.map((item) =>
          item._id === updatedParcel._id ? updatedParcel : item
        )
      );
      if (selectedParcel?._id === updatedParcel._id) {
        setSelectedParcel(updatedParcel);
      }
      setNotification({
        type: 'success',
        text: `Parcel ${updatedParcel.trackingId} updated to "${updatedParcel.status}".`,
      });
    } catch {
      setNotification({
        type: 'error',
        text: 'Unable to update parcel status. Please try again.',
      });
    } finally {
      setUpdatingParcelId('');
    }
  };

  const handleToggleHub = async (hub) => {
    const actionLabel = hub.isOperational ? 'disable' : 'enable';
    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} "${hub.name}"?`
    );
    if (!confirmed) return;

    setNotification({ type: '', text: '' });
    setUpdatingHubId(hub._id);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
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
        setNotification({
          type: 'error',
          text: data.message || 'Failed to update hub status.',
        });
        return;
      }

      const updatedHub = data.hub;
      setHubs((prev) =>
        prev.map((item) => (item._id === updatedHub._id ? updatedHub : item))
      );
      setNotification({
        type: 'success',
        text: `${updatedHub.name} is now ${
          updatedHub.isOperational ? 'Operational' : 'Non-Operational'
        }.`,
      });
    } catch {
      setNotification({
        type: 'error',
        text: 'Unable to update hub status. Please try again.',
      });
    } finally {
      setUpdatingHubId('');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('All');
  };

  // Dynamic statistics from fetched parcels
  const totalParcels = parcels.length;
  const bookedParcels = parcels.filter((p) => p.status === 'booked').length;
  const inTransitParcels = parcels.filter(
    (p) => p.status === 'in-transit'
  ).length;
  const deliveredParcels = parcels.filter(
    (p) => p.status === 'delivered'
  ).length;

  // Client-side search and status filtering
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredParcels = parcels.filter((parcel) => {
    const matchesStatus =
      statusFilter === 'All' || parcel.status === statusFilter;

    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;

    const trackingMatch = parcel.trackingId
      ?.toLowerCase()
      .includes(normalizedQuery);
    const nameMatch = parcel.customerId?.name
      ?.toLowerCase()
      .includes(normalizedQuery);
    const emailMatch = parcel.customerId?.email
      ?.toLowerCase()
      .includes(normalizedQuery);
    const cityMatch = parcel.destinationCity
      ?.toLowerCase()
      .includes(normalizedQuery);

    return Boolean(trackingMatch || nameMatch || emailMatch || cityMatch);
  });

  const formatDate = (dateValue) => {
    if (!dateValue) return 'N/A';
    return new Date(dateValue).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const showParcelsSection =
    activeSection === 'dashboard' || activeSection === 'parcels';
  const showHubsSection =
    activeSection === 'dashboard' || activeSection === 'hubs';

  return (
    <section className="page-container">
      <div className="agent-header">
        <div>
          <h1>Agent Dashboard</h1>
          <p className="page-subtitle">
            Signed in as agent <strong>{displayName}</strong>. Manage all
            customer shipments and courier hubs.
          </p>
        </div>

        <div className="agent-section-tabs" role="tablist" aria-label="Agent sections">
          <button
            type="button"
            className={`filter-btn ${activeSection === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveSection('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`filter-btn ${activeSection === 'parcels' ? 'active' : ''}`}
            onClick={() => setActiveSection('parcels')}
          >
            Parcel Management
          </button>
          <button
            type="button"
            className={`filter-btn ${activeSection === 'hubs' ? 'active' : ''}`}
            onClick={() => setActiveSection('hubs')}
          >
            Hub Management
          </button>
        </div>
      </div>

      {notification.text && (
        <p
          className={
            notification.type === 'error' ? 'form-error' : 'form-success'
          }
          role={notification.type === 'error' ? 'alert' : 'status'}
        >
          {notification.text}
        </p>
      )}

      {loading && (
        <p className="loading-fallback">Loading agent dashboard data...</p>
      )}

      {!loading && error && (
        <div className="card">
          <p className="form-error" role="alert">
            {error}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: '12px' }}
            onClick={handleRetry}
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          {activeSection === 'dashboard' && (
            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">Total Parcels</span>
                <strong className="stat-value">{totalParcels}</strong>
              </div>
              <div className="stat-card stat-booked">
                <span className="stat-label">Booked Parcels</span>
                <strong className="stat-value">{bookedParcels}</strong>
              </div>
              <div className="stat-card stat-transit">
                <span className="stat-label">In Transit Parcels</span>
                <strong className="stat-value">{inTransitParcels}</strong>
              </div>
              <div className="stat-card stat-delivered">
                <span className="stat-label">Delivered Parcels</span>
                <strong className="stat-value">{deliveredParcels}</strong>
              </div>
            </div>
          )}

          {showParcelsSection && (
            <div className="card">
              <div className="section-header-row">
                <h2>Parcel Management</h2>
                <span className="record-count">
                  Showing {filteredParcels.length} of {parcels.length} parcels
                </span>
              </div>

              <div className="toolbar-row">
                <input
                  type="text"
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by tracking ID, customer name, email, or city..."
                  aria-label="Search parcels"
                />

                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleResetFilters}
                >
                  Reset Filters
                </button>
              </div>

              <div
                className="filter-bar"
                style={{ marginBottom: '16px' }}
                role="group"
                aria-label="Filter parcels by status"
              >
                {STATUS_FILTERS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`filter-btn ${
                      statusFilter === status ? 'active' : ''
                    }`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {filteredParcels.length === 0 ? (
                <p className="page-subtitle" style={{ marginBottom: 0 }}>
                  No parcels match the current search or filter criteria.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tracking ID</th>
                        <th>Customer Name</th>
                        <th>Customer Email</th>
                        <th>Origin Hub</th>
                        <th>Destination</th>
                        <th>Weight</th>
                        <th>Service</th>
                        <th>Charge</th>
                        <th>Status</th>
                        <th>Booking Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredParcels.map((parcel) => {
                        const nextStatus = NEXT_STATUS[parcel.status];
                        const statusStyle = STATUS_COLORS[parcel.status] || {
                          backgroundColor: '#6b7280',
                          color: '#ffffff',
                        };

                        return (
                          <tr key={parcel._id}>
                            <td className="mono-cell">{parcel.trackingId}</td>
                            <td>
                              {parcel.customerId?.name ||
                                'Customer information unavailable'}
                            </td>
                            <td>{parcel.customerId?.email || 'N/A'}</td>
                            <td>
                              {parcel.originHubId
                                ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                                : 'N/A'}
                            </td>
                            <td>{parcel.destinationCity}</td>
                            <td>{parcel.weightKg} kg</td>
                            <td className="capitalize-cell">
                              {parcel.serviceType}
                            </td>
                            <td>₹{parcel.charge}</td>
                            <td>
                              <span className="status-pill" style={statusStyle}>
                                {parcel.status}
                              </span>
                            </td>
                            <td>{formatDate(parcel.createdAt)}</td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setSelectedParcel(parcel)}
                                >
                                  View Details
                                </button>

                                {nextStatus ? (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    disabled={updatingParcelId === parcel._id}
                                    onClick={() => handleUpdateStatus(parcel)}
                                    title={`Advance to ${nextStatus}`}
                                  >
                                    {updatingParcelId === parcel._id
                                      ? 'Updating...'
                                      : 'Update Status'}
                                  </button>
                                ) : parcel.status === 'delivered' ? (
                                  <span className="completed-badge">
                                    Completed
                                  </span>
                                ) : (
                                  <span className="cancelled-badge">
                                    Cancelled
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {showHubsSection && (
            <div className="card">
              <div className="section-header-row">
                <h2>Hub Management</h2>
                <span className="record-count">{hubs.length} hubs</span>
              </div>

              {hubs.length === 0 ? (
                <p className="page-subtitle" style={{ marginBottom: 0 }}>
                  No hubs found.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Hub Name</th>
                        <th>City</th>
                        <th>Pincode</th>
                        <th>Operational Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hubs.map((hub) => (
                        <tr key={hub._id}>
                          <td>{hub.name}</td>
                          <td>{hub.city}</td>
                          <td>{hub.pincode}</td>
                          <td>
                            <span
                              className="status-pill"
                              style={{
                                backgroundColor: hub.isOperational
                                  ? '#16a34a'
                                  : '#6b7280',
                                color: '#ffffff',
                              }}
                            >
                              {hub.isOperational
                                ? 'Operational'
                                : 'Non-Operational'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                hub.isOperational
                                  ? 'btn-danger'
                                  : 'btn-primary'
                              }`}
                              disabled={updatingHubId === hub._id}
                              onClick={() => handleToggleHub(hub)}
                            >
                              {updatingHubId === hub._id
                                ? 'Updating...'
                                : hub.isOperational
                                  ? 'Disable'
                                  : 'Enable'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {selectedParcel && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="parcel-details-title"
          onClick={() => setSelectedParcel(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="parcel-details-title">
                Parcel Details: {selectedParcel.trackingId}
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedParcel(null)}
              >
                Close
              </button>
            </div>

            <dl className="details-grid">
              <div>
                <dt>Tracking ID</dt>
                <dd>{selectedParcel.trackingId}</dd>
              </div>
              <div>
                <dt>Customer Name</dt>
                <dd>
                  {selectedParcel.customerId?.name ||
                    'Customer information unavailable'}
                </dd>
              </div>
              <div>
                <dt>Customer Email</dt>
                <dd>{selectedParcel.customerId?.email || 'N/A'}</dd>
              </div>
              <div>
                <dt>Customer Phone</dt>
                <dd>{selectedParcel.customerId?.phone || 'N/A'}</dd>
              </div>
              <div>
                <dt>Origin Hub Name</dt>
                <dd>{selectedParcel.originHubId?.name || 'N/A'}</dd>
              </div>
              <div>
                <dt>Origin City</dt>
                <dd>{selectedParcel.originHubId?.city || 'N/A'}</dd>
              </div>
              <div>
                <dt>Destination City</dt>
                <dd>{selectedParcel.destinationCity}</dd>
              </div>
              <div>
                <dt>Weight</dt>
                <dd>{selectedParcel.weightKg} kg</dd>
              </div>
              <div>
                <dt>Service Type</dt>
                <dd className="capitalize-cell">{selectedParcel.serviceType}</dd>
              </div>
              <div>
                <dt>Booking Charge</dt>
                <dd>₹{selectedParcel.charge}</dd>
              </div>
              <div>
                <dt>Current Status</dt>
                <dd className="capitalize-cell">{selectedParcel.status}</dd>
              </div>
              <div>
                <dt>Booking Date</dt>
                <dd>{formatDate(selectedParcel.createdAt)}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}

export default AgentPanel;
