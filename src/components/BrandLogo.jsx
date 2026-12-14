/**
 * Custom Roman-moto geometric SVG emblem for Iter Viae.
 * Inherits color from CSS `currentColor` so it adapts cleanly across dark/light themes.
 *
 * @param {{ size?: number, className?: string }} props
 */
export default function BrandLogo({ size = 24, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Roman Scutum / Triumphal Arch Shield */}
      <path
        d="M18 2.5C11 2.5 5.5 6.8 5.5 13V21.5C5.5 27.2 10.6 31.3 18 33.5C25.4 31.3 30.5 27.2 30.5 21.5V13C30.5 6.8 25 2.5 18 2.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Roman Arch Keystone & Moto Tire Rim */}
      <path
        d="M10.5 16.5C10.5 12.1 13.9 8.8 18 8.8C22.1 8.8 25.5 12.1 25.5 16.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Spoked Wheel / Centurion Crest Rays */}
      <path
        d="M18 8.8V14.2M12.8 11.4L16.2 14.8M23.2 11.4L19.8 14.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Moto Handlebar / Horizon Crossbar */}
      <path
        d="M8.5 16.5H14.5M21.5 16.5H27.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Wheel Hub */}
      <circle cx="18" cy="16.5" r="2" fill="currentColor" />
      {/* Vanishing Roman Road (Iter Viae) */}
      <path
        d="M11.5 28.5L16.2 19M24.5 28.5L19.8 19"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 21.5V23.5M18 26V28.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}
