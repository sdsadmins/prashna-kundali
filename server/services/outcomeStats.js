/**
 * Hit rates from the outcome log.
 *
 * Once an admin records what actually happened to a question, every method's answer to
 * that question can be scored:
 *   - Yes/No : right when it said Yes and the thing happened, or No and it did not.
 *              Unclear answers are counted as abstentions, neither right nor wrong.
 *   - Date   : only where the thing happened, the real date is known, and the method said
 *              Yes with a date window. "Days off" is 0 inside the window, otherwise the
 *              distance to its nearer edge.
 *
 * Rows saved before the seven methods existed carry only the KP horary verdict; they are
 * scored for KP horary alone.
 */
const METHOD_ORDER = ['kp_horary', 'kp_moment', 'tajika', 'classical', 'panchanga', 'arudha', 'ank'];
const FALLBACK_NAME = {
  kp_horary: { en: 'KP horary (number 1-249)', mr: 'केपी होरारी (क्रमांक १-२४९)', hi: 'केपी होरारी (संख्या 1-249)' },
};

const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 86400000);

function daysOff(actual, when) {
  if (actual < when.from) return dayDiff(when.from, actual);
  if (actual > when.to) return dayDiff(actual, when.to);
  return 0;
}

function median(nums) {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function emptyScore(id, name) {
  return { id, name, judged: 0, correct: 0, wrong: 0, abstained: 0, hitRate: null,
    dated: 0, withinWindow: 0, medianDaysOff: null, _days: [] };
}

function score(entry, verdict, when, happened, actualDate) {
  if (verdict === 'YES' || verdict === 'NO') {
    entry.judged++;
    if ((verdict === 'YES') === happened) entry.correct++; else entry.wrong++;
  } else {
    entry.abstained++;
  }
  if (happened && actualDate && verdict === 'YES' && when && when.from && when.to) {
    const off = daysOff(actualDate, when);
    entry.dated++;
    if (off === 0) entry.withinWindow++;
    entry._days.push(off);
  }
}

function finish(entry) {
  entry.hitRate = entry.judged ? Math.round((entry.correct / entry.judged) * 100) : null;
  entry.medianDaysOff = median(entry._days);
  delete entry._days;
  return entry;
}

/** The methods of one stored row, including rows from before the seven methods. */
function methodsOfRow(row) {
  if (Array.isArray(row.methods) && row.methods.length) return row.methods.filter(m => m.status === 'ok');
  if (row.mode === 'kp' && row.kp_verdict) {
    const best = row.best;
    return [{
      id: 'kp_horary', name: FALLBACK_NAME.kp_horary,
      verdict: row.kp_verdict === 'NO' ? 'NO' : row.kp_verdict === 'UNCLEAR' ? 'UNCLEAR' : 'YES',
      when: best && best.date ? { from: best.windowFrom || best.date, to: best.windowTo || best.date } : null,
    }];
  }
  return [];
}

/**
 * @param {Array} rows [{ outcome, outcome_date, mode, methods, consensus, kp_verdict, best }]
 */
function computeOutcomeStats(rows) {
  const byId = {};
  const consensus = emptyScore('consensus', { en: 'Combined answer', mr: 'एकत्रित उत्तर', hi: 'संयुक्त उत्तर' });
  let judgedRows = 0, happenedRows = 0;

  for (const row of rows) {
    if (row.outcome !== 'happened' && row.outcome !== 'not_happened') continue;
    const methods = methodsOfRow(row);
    if (!methods.length) continue;
    judgedRows++;
    const happened = row.outcome === 'happened';
    if (happened) happenedRows++;
    const actualDate = row.outcome_date || null;
    for (const m of methods) {
      const entry = byId[m.id] || (byId[m.id] = emptyScore(m.id, m.name));
      score(entry, m.verdict, m.when, happened, actualDate);
    }
    if (row.consensus && row.consensus.verdict) {
      score(consensus, row.consensus.verdict, row.consensus.when, happened, actualDate);
    }
  }

  const methods = Object.values(byId)
    .sort((a, b) => (METHOD_ORDER.indexOf(a.id) + 100) % 100 - (METHOD_ORDER.indexOf(b.id) + 100) % 100)
    .map(finish);
  return { judgedRows, happenedRows, notHappenedRows: judgedRows - happenedRows, consensus: finish(consensus), methods };
}

module.exports = { computeOutcomeStats, daysOff, median };
