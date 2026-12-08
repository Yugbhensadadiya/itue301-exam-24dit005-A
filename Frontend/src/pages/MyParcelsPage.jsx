import { useState } from 'react';
import ParcelCard from '../components/ParcelCard';

const INITIAL_PARCELS = [
  {
    trackingId: 'SP-1001',
    destinationCity: 'Mumbai',
    weightKg: 2,
    serviceType: 'express',
    status: 'booked',
    charge: 135,
  },
  {
    trackingId: 'SP-1002',
    destinationCity: 'Delhi',
    weightKg: 3,
    serviceType: 'standard',
    status: 'in-transit',
    charge: 110,
  },
  {
    trackingId: 'SP-1003',
    destinationCity: 'Bengaluru',
    weightKg: 1.5,
    serviceType: 'express',
    status: 'out-for-delivery',
    charge: 120,
  },
  {
    trackingId: 'SP-1004',
    destinationCity: 'Pune',
    weightKg: 2,
    serviceType: 'standard',
    status: 'delivered',
    charge: 90,
  },
  {
    trackingId: 'SP-1005',
    destinationCity: 'Jaipur',
    weightKg: 4,
    serviceType: 'standard',
    status: 'cancelled',
    charge: 130,
  },
];

function MyParcelsPage() {
  const [parcels, setParcels] = useState(INITIAL_PARCELS);

  const handleCancel = (trackingId) => {
    setParcels((prevParcels) =>
      prevParcels.map((parcel) =>
        parcel.trackingId === trackingId
          ? { ...parcel, status: 'cancelled' }
          : parcel
      )
    );
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>My Parcels</h1>
        <p className="page-subtitle">
          View shipment statuses and cancel booked parcels.
        </p>
      </div>

      <div className="parcel-grid">
        {parcels.map((parcel) => (
          <ParcelCard
            key={parcel.trackingId}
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
    </section>
  );
}

export default MyParcelsPage;
