import Image from 'next/image';

type LogoProps = {
  variant?: 'full' | 'icon';
  className?: string;
};

export function Logo({ variant = 'full', className = '' }: LogoProps) {
  if (variant === 'icon') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 text-white">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
          >
            <path
              d="M4 7h3v10H4V7zm5-3h3v16H9V4zm5 6h3v10h-3V10zm5-4h3v14h-3V6z"
              fill="currentColor"
            />
          </svg>
        </div>
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-sm">
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
          <path
            d="M4 7h3v10H4V7zm5-3h3v16H9V4zm5 6h3v10h-3V10zm5-4h3v14h-3V6z"
            fill="currentColor"
          />
        </svg>
      </div>
      <span className="text-xl font-bold tracking-tight text-ink-900">
        Syncrolum
      </span>
    </div>
  );
}

/** Logo image variant — uses the uploaded SYNCROLUM asset. */
export function LogoImage({ className = '', width = 160, height = 40 }) {
  return (
    <Image
      src="/images/logo-syncrolum.webp"
      alt="Syncrolum"
      width={width}
      height={height}
      className={className}
      priority
    />
  );
}
