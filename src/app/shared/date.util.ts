export function formatDdMmYyyy(isoDate?: string | null): string {
  if (!isoDate) return '';
  // supports 'yyyy-mm-dd' or full ISO
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return String(isoDate);

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}