import Image from 'next/image';

type LogoProps = {
  variant?: 'full' | 'icon';
  theme?: 'light' | 'dark';
  className?: string;
  size?: 'sm' | 'md' | 'lg';
};

export function Logo({
  variant = 'full',
  theme = 'light',
  className = '',
  size = 'md',
}: LogoProps) {
  // Symbole géométrique entrelacé « S » en Teal (#0D9488) et Emerald (#10B981)
  // STRICTEMENT sans fond, sans cadre, sans bordure ni ombre.
  const iconDimensions = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textClasses = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const iconSvg = (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${iconDimensions} shrink-0`}
      aria-label="Syncrolum"
    >
      {/* Ruban supérieur entrelacé en Teal (#0D9488) */}
      <path
        d="M20 4.5C24.4183 4.5 28 8.08172 28 12.5C28 16.9183 24.4183 20.5 20 20.5H13C10.7909 20.5 9 18.7091 9 16.5C9 14.2909 10.7909 12.5 13 12.5H21"
        stroke="#0D9488"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ruban inférieur entrelacé en Emerald (#10B981) */}
      <path
        d="M12 27.5C7.58172 27.5 4 23.9183 4 19.5C4 15.0817 7.58172 11.5 12 11.5H19C21.2091 11.5 23 13.2909 23 15.5C23 17.7091 21.2091 19.5 19 19.5H11"
        stroke="#10B981"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (variant === 'icon') {
    return <div className={`inline-flex items-center ${className}`}>{iconSvg}</div>;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {iconSvg}
      <span
        className={`font-bold tracking-tight font-sans ${textClasses} ${
          theme === 'dark' ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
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
