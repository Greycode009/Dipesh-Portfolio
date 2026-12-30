import { useEffect, useState } from 'react';

const format = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kathmandu',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * The time where Dipesh is, so a client abroad knows whether to expect a reply
 * now or tomorrow. Filled in after mount: the prerendered page cannot know it.
 */
export default function LocalTime() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const update = () => setTime(format.format(new Date()));
    update();
    const timer = window.setInterval(update, 10_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!time) return null;
  return (
    <span className="tabular-nums">
      {time} in Nepal <span className="text-muted">(UTC+5:45)</span>
    </span>
  );
}
