import React, { useEffect, useState } from 'react';

interface WaveformProps {
  isActive: boolean;
  color?: string;
}

const Waveform: React.FC<WaveformProps> = ({ isActive, color = 'bg-cyan-400' }) => {
  const [bars, setBars] = useState<number[]>(new Array(12).fill(10));

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isActive) {
      interval = setInterval(() => {
        setBars(prev => prev.map(() => Math.max(10, Math.random() * 60)));
      }, 100);
    } else {
      setBars(new Array(12).fill(4));
    }
    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <div className="flex items-center justify-center gap-1 h-16">
      {bars.map((height, i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full ${color}`}
          style={{ height: `${height}px`, transition: 'height 0.1s ease' }}
        />
      ))}
    </div>
  );
};

export default Waveform;