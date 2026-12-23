import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  imageFilter?: string;
  imageScale?: number;
  fallbackTitle?: string;
  loading?: 'eager' | 'lazy';
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  objectPosition,
  imageFilter,
  imageScale,
  fallbackTitle,
  loading = 'lazy',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-6 text-center select-none"
        style={{
          background:
            'linear-gradient(135deg, var(--tb-surface-alt) 0%, var(--tb-bg) 100%)',
          color: 'var(--tb-primary)',
        }}
        role="img"
        aria-label={alt}
      >
        <svg
          width="48"
          height="48"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className="mb-3 opacity-70"
        >
          <rect
            x="6"
            y="6"
            width="36"
            height="36"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle
            cx="24"
            cy="24"
            r="9"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <path
            d="M24 10V15M24 33V38M10 24H15M33 24H38"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="24" cy="24" r="2.5" fill="currentColor" />
        </svg>
        <span className="font-serif-display text-sm tracking-wide">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={{
        objectPosition: objectPosition || '50% 50%',
        transformOrigin: objectPosition || '50% 50%',
        transform: imageScale && imageScale > 1 ? `scale(${imageScale})` : undefined,
        filter: imageFilter || undefined,
      }}
    />
  );
}
