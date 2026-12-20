// Tanda merek: kompas di dalam cap bulat, seperti stempel imigrasi.
export default function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      <path d="M24 9 L28.5 24 L24 39 L19.5 24 Z" fill="currentColor" opacity="0.95" />
      <path d="M9 24 L24 19.5 L39 24 L24 28.5 Z" fill="currentColor" opacity="0.45" />
      <circle cx="24" cy="24" r="2.4" fill="var(--emas)" />
    </svg>
  );
}
