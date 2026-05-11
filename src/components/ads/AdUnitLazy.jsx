import React, { useEffect, useRef } from 'react';

export default function AdUnitLazy({ slot, format, className }) {
  const insRef = useRef(null);

  useEffect(() => {
    const ins = insRef.current;
    if (!ins || ins.getAttribute('data-adsbygoogle-status')) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {}
  }, []);

  const isRectangle = format === 'rectangle';

  return (
    <ins
      ref={insRef}
      className={`adsbygoogle ${className}`}
      style={{ display: 'block', minHeight: isRectangle ? '250px' : '90px' }}
      data-ad-client="ca-pub-4546643342940027"
      data-ad-slot={slot}
      data-ad-format={format}
      data-full-width-responsive="true"
    ></ins>
  );
}
