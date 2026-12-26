const jwt = require('jsonwebtoken');
const { getCalculations, getCalculationById, deleteCalculation, initDb, setOutcome, getJudgedRows } = require('../../server/services/db');
const { computeOutcomeStats } = require('../../server/services/outcomeStats');

function verifyToken(req) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(auth.slice(7), process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!['GET', 'POST', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' });

  const user = verifyToken(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    await initDb();
    const { id, page = '1', limit = '20', mode, stats } = req.query;

    // Delete a calculation
    if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ error: 'id is required' });
      await deleteCalculation(parseInt(id));
      return res.status(200).json({ success: true });
    }

    // Record what actually happened: { outcome: 'happened' | 'not_happened' | null, outcomeDate, note }
    if (req.method === 'POST') {
      if (!id) return res.status(400).json({ error: 'id is required' });
      const { outcome = null, outcomeDate = null, note = null } = req.body || {};
      if (![null, 'happened', 'not_happened'].includes(outcome)) {
        return res.status(400).json({ error: 'outcome must be happened, not_happened or null' });
      }
      // A real calendar date: 2027-02-30 parses leniently, so check it survives a round trip
      const realDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
      if (outcomeDate !== null && !realDate(outcomeDate)) {
        return res.status(400).json({ error: 'outcomeDate must be YYYY-MM-DD' });
      }
      if (note !== null && (typeof note !== 'string' || note.length > 500)) {
        return res.status(400).json({ error: 'note is too long' });
      }
      const saved = await setOutcome(parseInt(id), { outcome, outcomeDate, note });
      if (!saved) return res.status(404).json({ error: 'Not found' });
      return res.status(200).json({ success: true, ...saved });
    }

    // Hit rates of each method against the recorded outcomes
    if (stats) {
      const rows = await getJudgedRows();
      return res.status(200).json({ success: true, stats: computeOutcomeStats(rows) });
    }

    // Single calculation detail
    if (id) {
      const calc = await getCalculationById(parseInt(id));
      if (!calc) return res.status(404).json({ error: 'Not found' });
      return res.status(200).json({ success: true, calculation: calc });
    }

    // Paginated list with optional mode filter
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const modeFilter = (mode === 'kp' || mode === 'ank') ? mode : null;

    const result = await getCalculations(pageNum, limitNum, modeFilter);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Admin calculations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
