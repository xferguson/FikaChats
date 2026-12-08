/** Decorative cup-barista avatar (direction F). Purely presentational, hidden from AT. */
export function BaristaAvatar() {
  return (
    <svg class="bubble__avatar" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="19" fill="#1f5fa8" />
      <path d="M9 15 h18 v8 a8 8 0 0 1 -8 8 h-2 a8 8 0 0 1 -8 -8 z" fill="#f6d36b" />
      <path d="M27 17 h2 a4 4 0 0 1 0 8 h-2" fill="none" stroke="#f6d36b" stroke-width="2.5" />
      <path d="M9 15 h18 v2.5 h-18 z" fill="#fecc02" />
      <circle cx="15" cy="21" r="1.4" fill="#23395d" />
      <circle cx="21" cy="21" r="1.4" fill="#23395d" />
      <circle cx="13" cy="24" r="1.3" fill="#f6c9bd" />
      <circle cx="23" cy="24" r="1.3" fill="#f6c9bd" />
      <path
        d="M15.5 25 q2.5 2 5 0"
        fill="none"
        stroke="#23395d"
        stroke-width="1.3"
        stroke-linecap="round"
      />
    </svg>
  );
}
