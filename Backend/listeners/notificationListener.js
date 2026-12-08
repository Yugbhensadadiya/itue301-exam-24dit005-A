const parcelEvents = require('../events/parcelEvents');

const registerNotificationListener = () => {
  parcelEvents.on('parcel-booked', ({ trackingId, destinationCity, customerEmail }) => {
    try {
      const startedAt = new Date().toISOString();
      console.log(
        `[NOTIFY] Started: ${trackingId} | To: ${customerEmail || 'N/A'} | Destination: ${destinationCity} | At: ${startedAt}`
      );

      setTimeout(() => {
        try {
          const completedAt = new Date().toISOString();
          console.log(
            `[NOTIFY] Completed: ${trackingId} | To: ${customerEmail || 'N/A'} | Destination: ${destinationCity} | At: ${completedAt}`
          );
        } catch (innerError) {
          console.error('[NOTIFY] Completion handler error:', innerError.message);
        }
      }, 2000);
    } catch (error) {
      console.error('[NOTIFY] Listener error:', error.message);
    }
  });

  parcelEvents.on('error', (error) => {
    console.error('[NOTIFY] EventEmitter error:', error.message);
  });
};

module.exports = registerNotificationListener;
