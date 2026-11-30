import { useState } from 'react';
import { Package } from 'lucide-react';

export default function SafeImage({
  src,
  alt = '',
  className = 'w-full h-full object-cover',
  fallbackClassName = 'w-5 h-5 text-slate-300',
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <Package className={fallbackClassName} strokeWidth={1.6} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
