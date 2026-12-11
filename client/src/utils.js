export const formatMoney = (n) =>
  '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

// Dates are stored as UTC midnight, so display them in UTC too
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export const currentMonth = () => new Date().toISOString().slice(0, 7); // "2026-12"
export const today = () => new Date().toISOString().slice(0, 10); // "2026-12-11"