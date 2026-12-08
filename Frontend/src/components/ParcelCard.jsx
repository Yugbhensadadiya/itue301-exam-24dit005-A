const STATUS_COLORS = {
  booked: { backgroundColor: '#2563eb', color: '#ffffff' },
  'in-transit': { backgroundColor: '#ea580c', color: '#ffffff' },
  'out-for-delivery': { backgroundColor: '#7c3aed', color: '#ffffff' },
  delivered: { backgroundColor: '#16a34a', color: '#ffffff' },
  cancelled: { backgroundColor: '#6b7280', color: '#ffffff' },
};

function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const statusStyle = STATUS_COLORS[status] || {
    backgroundColor: '#6b7280',
    color: '#ffffff',
  };

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span className="status-pill" style={statusStyle}>
            {status}
          </span>
        </div>
      </div>

      <dl className="parcel-details">
        <div className="parcel-detail-row">
          <dt>Destination City</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Service Type</dt>
          <dd>{serviceType}</dd>
        </div>
        <div className="parcel-detail-row">
          <dt>Charge</dt>
          <dd>₹{charge}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel && onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default ParcelCard;
