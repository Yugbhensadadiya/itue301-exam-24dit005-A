import { useAuth } from '../context/AuthContext';

function AgentPanel() {
  const { customer } = useAuth();
  const displayName = customer?.name || customer?.email || customer;

  return (
    <section className="page-container">
      <div className="card">
        <h1>Agent Panel</h1>
        <p className="page-subtitle">
          Authorized agent workspace for {displayName}.
        </p>

        <div className="agent-info-grid">
          <div className="agent-stat-box">
            <h2>Hub Dispatch</h2>
            <p>Manage incoming and outgoing parcel manifests across hubs.</p>
          </div>
          <div className="agent-stat-box">
            <h2>Delivery Queue</h2>
            <p>Monitor parcels queued for transit and out-for-delivery runs.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AgentPanel;
