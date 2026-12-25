export function Logo({ className = 'logo' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#1F3A5F" />
      <path d="M19 11h18l9 9v31a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V14a3 3 0 0 1 3-3z" fill="#fff" />
      <path d="M37 11v6a3 3 0 0 0 3 3h6z" fill="#C9D6E8" />
      <rect x="22" y="25" width="16" height="3" rx="1.5" fill="#1F3A5F" />
      <rect x="22" y="31" width="20" height="3" rx="1.5" fill="#B8C4D4" />
      <line x1="21" y1="44" x2="43" y2="44" stroke="#1F3A5F" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="44" r="5" fill="#fff" stroke="#1F3A5F" strokeWidth="3" />
    </svg>
  );
}
