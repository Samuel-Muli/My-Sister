// Calendar arithmetic uses local midnight, including daylight-saving transitions.
globalThis.birthdayAt = function birthdayAt(now, { month, day }, fine = false) {
  function occurrence(year) {
    // Celebrate a leap-day birthday on February 28 in a common year.
    return new Date(year, month - 1, Math.min(day, new Date(year, month, 0).getDate()));
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let date = occurrence(today.getFullYear());
  if (date < today) date = occurrence(today.getFullYear() + 1);
  const celebrating = date.getTime() === today.getTime();
  const ms = Math.max(0, date - now);
  const seconds = fine ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
  return {
    date, celebrating, ms,
    parts: [
      Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60, seconds % 60,
      ...(fine ? [ms % 1000] : [])
    ]
  };
};
