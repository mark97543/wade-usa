/**
 * Reusable 5-Star Rating component (`StarRating`).
 *  - Display mode (`readOnly={true}`): Renders filled/partial/empty Ignition Amber stars
 *    plus optional numeric score & review count for cards, popups, headers, and AARs.
 *  - Input mode (`readOnly={false}`): Accessible clickable/hoverable 1–5 star selector
 *    for the AAR composer and inline editor.
 */
import { useState } from 'react'

const RATING_LABELS = {
  1: 'Skip / Rough',
  2: 'Below Average',
  3: 'Solid Run',
  4: 'Great Ride',
  5: 'Must-Do Classic',
}

function StarSvg({ filled, half = false, size = 16 }) {
  if (half) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="star-svg"
      >
        <defs>
          <linearGradient id="iter-half-star">
            <stop offset="50%" stopColor="currentColor" />
            <stop offset="50%" stopColor="transparent" />
          </linearGradient>
        </defs>
        <polygon
          points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          fill="url(#iter-half-star)"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
      className="star-svg"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

export default function StarRating({
  value = 0,
  count = null,
  readOnly = true,
  onChange,
  size = 16,
  showNumeric = true,
  emptyLabel = 'No AARs yet',
}) {
  const [hoverVal, setHoverVal] = useState(0)
  const numericVal = Number(value) || 0

  if (readOnly) {
    if (numericVal <= 0) {
      return (
        <span className="star-rating-empty">
          <StarSvg filled={false} size={size} />
          <span>{emptyLabel}</span>
        </span>
      )
    }

    return (
      <span
        className="star-rating-display"
        aria-label={`Rated ${numericVal.toFixed(1)} out of 5 stars${count != null ? ` from ${count} reviews` : ''}`}
      >
        <span className="star-rating-stars">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = numericVal >= star - 0.2
            const half = !filled && numericVal >= star - 0.75
            return (
              <span
                key={star}
                className={filled || half ? 'star-filled' : 'star-empty'}
              >
                <StarSvg filled={filled} half={half} size={size} />
              </span>
            )
          })}
        </span>
        {showNumeric && (
          <span className="star-rating-score">{numericVal.toFixed(1)}</span>
        )}
        {count != null && (
          <span className="star-rating-count">({count})</span>
        )}
      </span>
    )
  }

  const activeVal = hoverVal || numericVal

  return (
    <div className="star-picker-wrap">
      <div
        className="star-picker"
        role="radiogroup"
        aria-label="Star rating"
        onMouseLeave={() => setHoverVal(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= activeVal
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={numericVal === star}
              aria-label={`${star} ${star === 1 ? 'star' : 'stars'} — ${RATING_LABELS[star]}`}
              className={`star-picker-btn${isFilled ? ' active' : ''}`}
              onMouseEnter={() => setHoverVal(star)}
              onClick={() => onChange?.(star)}
            >
              <StarSvg filled={isFilled} size={size + 6} />
            </button>
          )
        })}
      </div>
      {activeVal > 0 && (
        <span className="star-picker-label">
          {activeVal}/5 &mdash; {RATING_LABELS[activeVal]}
        </span>
      )}
    </div>
  )
}
