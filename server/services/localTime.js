/**
 * Local time helpers: Vedic weekday (sunrise to sunrise) and the user's UTC offset.
 *
 * The server clock and timezone must never decide the day lord or a predicted
 * calendar date; both depend on where the question is asked.
 */
const Astronomy = require('astronomy-engine');

const MS_PER_MIN = 60000;

/**
 * Vedic weekday: the day runs from local sunrise to the next sunrise.
 * A question asked at 03:00 on Tuesday morning still belongs to Monday.
 *
 * @returns {{ dayIndex: number, sunrise: string|null, method: string }}
 *          dayIndex 0=Sunday ... 6=Saturday
 */
function getVedicDay(date, latitude, longitude) {
  // Local mean time is enough to name the calendar day a sunrise falls on:
  // sunrise is hours away from local midnight everywhere outside the polar regions.
  const lmtMs = (ms) => ms + longitude * 4 * MS_PER_MIN;

  try {
    const observer = new Astronomy.Observer(latitude, longitude, 0);
    const rise = Astronomy.SearchRiseSet('Sun', observer, +1, date, -2);
    if (rise && rise.date.getTime() <= date.getTime() &&
        date.getTime() - rise.date.getTime() < 36 * 3600000) {
      return {
        dayIndex: new Date(lmtMs(rise.date.getTime())).getUTCDay(),
        sunrise: rise.date.toISOString(),
        method: 'sunrise',
      };
    }
  } catch (e) {
    // fall through to the civil-day fallback
  }

  // Polar day/night (no sunrise in the last 36 hours): use the local civil day.
  return {
    dayIndex: new Date(lmtMs(date.getTime())).getUTCDay(),
    sunrise: null,
    method: 'local-mean-time',
  };
}

/**
 * UTC offset in minutes for an IANA zone at a given instant (DST-aware).
 * Returns null when the zone name is missing or unknown.
 */
function offsetFromTimeZone(timeZone, date) {
  if (!timeZone || typeof timeZone !== 'string') return null;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(date);
    const get = (t) => parseInt(parts.find(p => p.type === t).value, 10);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / MS_PER_MIN);
  } catch (e) {
    return null;
  }
}

/**
 * Decide the user's UTC offset (minutes east of UTC).
 * Order: IANA zone from the browser, explicit offset from the browser,
 * then a guess from the longitude (India is treated as +05:30).
 */
function resolveTzOffsetMinutes({ timeZone, tzOffsetMinutes, latitude, longitude, date }) {
  const fromZone = offsetFromTimeZone(timeZone, date || new Date());
  if (fromZone !== null) return { offsetMinutes: fromZone, source: 'timezone' };

  const n = Number(tzOffsetMinutes);
  if (tzOffsetMinutes !== undefined && tzOffsetMinutes !== null && tzOffsetMinutes !== '' &&
      Number.isFinite(n) && Math.abs(n) <= 14 * 60) {
    return { offsetMinutes: Math.round(n), source: 'offset' };
  }

  if (latitude >= 6 && latitude <= 37.5 && longitude >= 68 && longitude <= 97.5) {
    return { offsetMinutes: 330, source: 'longitude' };
  }
  return { offsetMinutes: Math.round((longitude * 4) / 30) * 30, source: 'longitude' };
}

function formatOffset(offsetMinutes) {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const abs = Math.abs(offsetMinutes);
  return 'UTC' + sign + String(Math.floor(abs / 60)).padStart(2, '0') + ':' + String(abs % 60).padStart(2, '0');
}

module.exports = {
  getVedicDay,
  offsetFromTimeZone,
  resolveTzOffsetMinutes,
  formatOffset,
};
