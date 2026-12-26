/**
 * Neon Postgres connection utility for serverless environments
 */
const { neon, neonConfig } = require('@neondatabase/serverless');

const QUERY_TIMEOUT_MS = 8000;

// Give every query its own timeout signal. A single shared
// AbortSignal.timeout() fires once and stays aborted, which on a warm
// serverless instance made every query after the first 8 seconds fail.
neonConfig.fetchFunction = (url, init = {}) =>
  fetch(url, { ...init, signal: AbortSignal.timeout(QUERY_TIMEOUT_MS) });

let sql = null;

function getDb() {
  if (sql) return sql;

  const uri = process.env.DATABASE_URL;
  if (!uri) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  sql = neon(uri);
  return sql;
}

let dbInitialized = false;

async function initDb() {
  if (dbInitialized) return;
  const sql = getDb();
  await sql`
    CREATE TABLE IF NOT EXISTS calculations (
      id SERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      timestamp TEXT,
      question TEXT,
      options JSONB,
      location JSONB,
      data JSONB
    )
  `;
  // Outcome log: what actually happened, recorded later by an admin
  await sql`
    ALTER TABLE calculations
      ADD COLUMN IF NOT EXISTS outcome TEXT,
      ADD COLUMN IF NOT EXISTS outcome_date TEXT,
      ADD COLUMN IF NOT EXISTS outcome_note TEXT,
      ADD COLUMN IF NOT EXISTS outcome_at TIMESTAMPTZ
  `;
  dbInitialized = true;
}

async function saveCalculation(calcData) {
  const sql = getDb();
  const { timestamp, question, options, location, ...rest } = calcData;
  await sql`
    INSERT INTO calculations (timestamp, question, options, location, data)
    VALUES (${timestamp}, ${question}, ${options ? JSON.stringify(options) : null}, ${JSON.stringify(location || {})}, ${JSON.stringify(rest)})
  `;
}

async function getCalculations(page = 1, limit = 20, modeFilter = null) {
  const sql = getDb();
  const offset = (page - 1) * limit;

  if (modeFilter) {
    const [countResult, rows] = await Promise.all([
      sql`SELECT COUNT(*) as total FROM calculations WHERE data->>'mode' = ${modeFilter}`,
      sql`SELECT id, created_at, timestamp, question, options, location,
           data->>'mode' as mode,
           data->'calculation'->'answerOption' as answer_option,
           data->'calculation'->'answerExplanation' as answer_explanation,
           data->'lagnaInfo'->'sign' as lagna_sign,
           data->>'questionCategory' as question_category,
           data->>'kpQuestionType' as kp_question_type,
           data->'yesNo'->>'verdict' as kp_verdict,
           data->'subEntry'->>'number' as horary_number,
           data->'consensus'->>'verdict' as consensus_verdict,
           outcome, outcome_date
           FROM calculations WHERE data->>'mode' = ${modeFilter} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
    ]);
    return {
      calculations: rows,
      total: parseInt(countResult[0].total),
      page,
      pages: Math.ceil(parseInt(countResult[0].total) / limit),
    };
  }

  const [countResult, rows] = await Promise.all([
    sql`SELECT COUNT(*) as total FROM calculations`,
    sql`SELECT id, created_at, timestamp, question, options, location,
         data->>'mode' as mode,
         data->'calculation'->'answerOption' as answer_option,
         data->'calculation'->'answerExplanation' as answer_explanation,
         data->'lagnaInfo'->'sign' as lagna_sign,
         data->>'questionCategory' as question_category,
         data->>'kpQuestionType' as kp_question_type,
         data->'yesNo'->>'verdict' as kp_verdict,
         data->'subEntry'->>'number' as horary_number,
         data->'consensus'->>'verdict' as consensus_verdict,
         outcome, outcome_date
         FROM calculations ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
  ]);

  return {
    calculations: rows,
    total: parseInt(countResult[0].total),
    page,
    pages: Math.ceil(parseInt(countResult[0].total) / limit),
  };
}

async function getCalculationById(id) {
  const sql = getDb();
  const rows = await sql`SELECT * FROM calculations WHERE id = ${id}`;
  return rows[0] || null;
}

async function deleteCalculation(id) {
  const sql = getDb();
  await sql`DELETE FROM calculations WHERE id = ${id}`;
}

/** Record (or clear, with outcome null) what actually happened to a question. */
async function setOutcome(id, { outcome, outcomeDate, note }) {
  const sql = getDb();
  const rows = await sql`
    UPDATE calculations
       SET outcome = ${outcome},
           outcome_date = ${outcome === 'happened' ? outcomeDate || null : null},
           outcome_note = ${outcome ? note || null : null},
           outcome_at = ${outcome ? new Date().toISOString() : null}
     WHERE id = ${id}
     RETURNING id, outcome, outcome_date, outcome_note, outcome_at
  `;
  return rows[0] || null;
}

/** Every question with a recorded outcome, with just the fields the hit-rate maths needs. */
async function getJudgedRows() {
  const sql = getDb();
  return sql`
    SELECT id, outcome, outcome_date,
           data->>'mode' as mode,
           data->'methods' as methods,
           data->'consensus' as consensus,
           data->'yesNo'->>'verdict' as kp_verdict,
           data->'timing'->'bestPredictedDate' as best
      FROM calculations
     WHERE outcome IS NOT NULL
  `;
}

/** For tests only: swap the query function. */
function _setSqlForTest(fn) { sql = fn; dbInitialized = false; }

module.exports = { setOutcome, getJudgedRows, _setSqlForTest, initDb, saveCalculation, getCalculations, getCalculationById, deleteCalculation };
