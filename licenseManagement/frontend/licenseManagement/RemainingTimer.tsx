import React, { useEffect, useState } from 'react';

interface Props {
  expiryDate: Date;
}
//remaining time with days
const RemainingTimer: React.FC<Props> = ({ expiryDate }) => {
  const [time, setTime] = useState({ days: 0, clock: '0:00:00' });

  useEffect(() => {
    const tick = () => {
      let diff = expiryDate.getTime() - Date.now();
      if (diff < 0) diff = 0;

      const totalHours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTime({
        days: Math.floor(totalHours / 24),
        clock: `${totalHours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
          2,
          '0'
        )}`,
      });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiryDate]);

  return (
    <>
      <div>{time.days} days</div>
      <div style={{ fontSize: 15, color: '#666' }}>{time.clock}</div>
    </>
  );
};

export default React.memo(RemainingTimer);
