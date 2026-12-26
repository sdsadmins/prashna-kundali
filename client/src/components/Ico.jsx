// Shared monochrome line icons (no emoji). Colour comes from the parent text colour.
export const IC = {
  pencil: 'M4 20h4L19 9l-4-4L4 16v4z|M13.5 6.5l4 4',
  locate: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z|M12 2v4|M12 18v4|M2 12h4|M18 12h4',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M12 2.5v2|M12 19.5v2|M2.5 12h2|M19.5 12h2|M5.3 5.3l1.4 1.4|M17.3 17.3l1.4 1.4|M5.3 18.7l1.4-1.4|M17.3 6.7l1.4-1.4',
  calc: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z|M8.5 7.5h7|M8.5 12h.01|M12 12h.01|M15.5 12h.01|M8.5 16h.01|M12 16h.01|M15.5 16h.01',
  planet: 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z|M5.2 13.8C2.6 15.6 1.7 17.2 2.4 18c1 1.200 5.600-.5 10.600-3.800S21.9 7.400 21.2 6.200c-.5-.8-2.300-.6-4.700.4',
  shield: 'M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6l7-3z|M9 12l2 2 4-4',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M12 11v5|M12 7.8v.2',
  star: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.900l-5.200 2.700 1-5.800-4.300-4.100 5.900-.8L12 3.500z',
  sparkle: 'M12 3c.6 4.500 2.500 6.400 7 7-4.500.6-6.400 2.500-7 7-.6-4.500-2.500-6.400-7-7 4.500-.6 6.400-2.500 7-7z|M19 16v4|M17 18h4',
  x: 'M6 6l12 12|M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  refresh: 'M20 12a8 8 0 1 1-2.600-5.900|M20 4v4.500h-4.500',
};

export default function Ico({ d, size = 14, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round" className={`inline-block flex-shrink-0 ${className}`} aria-hidden="true">
      {d.split('|').map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}
