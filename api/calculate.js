// Vercel serverless function wrapping the calculation logic
const { calculateChart, calculateLagnaChangeTiming } = require('../server/services/ephemeris');
const { calculateRulingPlanets } = require('../server/services/rulingPlanets');
const { calculateAnswer } = require('../server/services/ankShastra');
const { PLANETS } = require('../server/data/constants');
const { hiOf } = require('../server/data/hiNames');
const { getSignFromDegree, getNakshatraFromDegree } = require('../server/services/nakshatra');
const { saveCalculation, initDb } = require('../server/services/db');
const { calculateKPHorary } = require('../server/services/kpHorary');
const { runAllMethods, tally } = require('../server/services/methods');
const { buildConsensus } = require('../server/services/methods/consensus');

module.exports = async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { optionsCount, question, options, mode, horaryNumber, questionCategory, kpQuestionType, timeZone, tzOffsetMinutes, arudhaNumber } = req.body || {};

    // 0 is a valid latitude/longitude, so test for real numbers in range (not truthiness)
    const rawLat = req.body ? req.body.latitude : undefined;
    const rawLon = req.body ? req.body.longitude : undefined;
    const latitude = (rawLat === null || rawLat === '' || rawLat === undefined) ? NaN : Number(rawLat);
    const longitude = (rawLon === null || rawLon === '' || rawLon === undefined) ? NaN : Number(rawLon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return res.status(400).json({ error: 'Valid latitude and longitude are required' });
    }
    if (question !== undefined && question !== null && (typeof question !== 'string' || question.length > 2000)) {
      return res.status(400).json({ error: 'Question is too long' });
    }
    // ── KP Horary mode ──────────────────────────────────────
    if (mode === 'kp') {
      const num = parseInt(horaryNumber);
      if (!num || num < 1 || num > 249) {
        return res.status(400).json({ error: 'Horary number must be between 1 and 249' });
      }
      const category = questionCategory || 'general';
      const now = new Date();
      const kpResult = calculateKPHorary(num, now, latitude, longitude, category,
        { timeZone, tzOffsetMinutes, stability: true });
      // The other methods, each in the same shape. A failure here never blocks the KP answer.
      let methods = [];
      try {
        methods = runAllMethods({
          date: now, latitude, longitude, questionCategory: category,
          kpHorary: kpResult, arudhaNumber, timeZone, tzOffsetMinutes,
        });
      } catch (methodError) {
        console.error('Methods error:', methodError.message);
      }
      const responseData = {
        success: true,
        mode: 'kp',
        timestamp: now.toISOString(),
        location: { latitude, longitude },
        question,
        questionCategory: category,
        kpQuestionType: kpQuestionType || 'yesno',
        ...kpResult,
        methods,
        methodTally: tally(methods),
        consensus: methods.length ? buildConsensus(methods) : null,
      };
      // Save to DB before responding (Vercel kills background work after res.end())
      // Aggressively strip debug/display-only fields to keep DB payload small (~5KB)
      let saved = false;
      try {
        await initDb();
        const { success: s, ...dataToStore } = responseData;
        // Strip large timing sub-fields (kept in response for client display)
        if (dataToStore.timing) {
          const { targetPositions, moonTransitAll, nearTermMoon, sunTransitAll,
                  dashaTiming, prominentDates, fastPlanetTransits,
                  transitDashaIntersections, ...lightTiming } = dataToStore.timing;
          dataToStore.timing = lightTiming;
        }
        // Strip dashaBalance anthras (81 objects, ~15-25KB) — keep only bhukti summaries
        if (dataToStore.dashaBalance?.bhuktis) {
          dataToStore.dashaBalance = {
            ...dataToStore.dashaBalance,
            bhuktis: dataToStore.dashaBalance.bhuktis.map(b => {
              const { anthras, ...rest } = b;
              return rest;
            }),
          };
        }
        // Strip full significator detail — keep just the house-level summary
        if (dataToStore.significators) {
          const sigSummary = {};
          for (const [house, sig] of Object.entries(dataToStore.significators)) {
            sigSummary[house] = { lord: sig.lord };
          }
          dataToStore.significators = sigSummary;
        }
        await saveCalculation(dataToStore);
        saved = true;
      } catch (dbError) {
        console.error('DB save error (KP):', dbError.message, dbError.stack);
      }
      return res.status(200).json({ ...responseData, saved });
    }

    // ── Ank Shastra mode (default) ──────────────────────────
    const optCount = parseInt(optionsCount);
    if (!optCount || optCount < 2 || optCount > 50) {
      return res.status(400).json({ error: 'Between 2 and 50 options are required' });
    }

    const now = new Date();
    const chartData = calculateChart(now, latitude, longitude);
    const { rulingPlanets, details } = calculateRulingPlanets(chartData);
    const calculation = calculateAnswer(rulingPlanets, optCount);

    // Calculate when lagna will change
    const lagnaChangeTiming = calculateLagnaChangeTiming(now, latitude, longitude);

    // Build planet positions for chart display
    const planetHouses = {};
    for (const [key, pos] of Object.entries(chartData.planets)) {
      const signInfo = getSignFromDegree(pos.longitude);
      planetHouses[key] = {
        sign: signInfo.sign,
        signIndex: signInfo.sign.index,
        degree: pos.longitude,
        degreeInSign: signInfo.degreeInSign,
        isRetrograde: pos.isRetrograde,
        planet: PLANETS[key],
      };
    }

    const ascSignIndex = Math.floor(((chartData.ascendant % 360) + 360) % 360 / 30);
    const housePositions = {};
    for (const [key, info] of Object.entries(planetHouses)) {
      const houseNum = ((info.signIndex - ascSignIndex + 12) % 12) + 1;
      housePositions[key] = { ...info, house: houseNum };
    }

    const responseData = {
      success: true,
      mode: 'ank',
      timestamp: now.toISOString(),
      location: { latitude, longitude },
      question,
      options,
      chart: {
        ascendant: chartData.ascendant,
        ascendantSign: details.lagnaSign,
        ascendantSignIndex: ascSignIndex,
        houses: chartData.houses,
        planetPositions: housePositions,
        ayanamsa: chartData.ayanamsa,
      },
      rulingPlanets: rulingPlanets.map((rp) => ({
        slot: rp.slot,
        label: rp.label,
        slotEn: rp.slotEn,
        slotMr: rp.slotMr,
        slotHi: rp.slotHi,
        planetKey: rp.planetKey,
        planetEn: rp.planet.en,
        planetMr: rp.planet.mr,
        planetHi: hiOf(rp.planet),
        ank: rp.ank,
        skipped: rp.skipped,
        skipReason: rp.skipReason,
        isRetrograde: rp.isRetrograde,
        isRahuKetu: rp.isRahuKetu,
        sign: rp.sign,
        nakshatra: rp.nakshatra,
        day: rp.day,
        rahuKetuResolution: rp.rahuKetuResolution,
      })),
      details,
      calculation,
      lagnaInfo: {
        degree: lagnaChangeTiming.currentDegree,
        degreeInSign: lagnaChangeTiming.degreeInSign,
        sign: details.lagnaSign,
        nakshatra: details.lagnaNakshatra,
        pada: details.lagnaPada,
        startTime: lagnaChangeTiming.lagnaStartTime,
        endTime: lagnaChangeTiming.lagnaEndTime,
        nextSign: lagnaChangeTiming.nextSignIndex !== null
          ? require('../server/data/constants').SIGNS[lagnaChangeTiming.nextSignIndex]
          : null,
        nextSignChangeMinutes: lagnaChangeTiming.nextSignChangeMinutes,
        nextNakshatraChange: lagnaChangeTiming.nextNakshatraChange,
        nextNakshatraChangeMinutes: lagnaChangeTiming.nextNakshatraChangeMinutes,
        nextChange: lagnaChangeTiming.nextChange,
        nextChangeType: lagnaChangeTiming.nextChangeType,
        nextChangeMinutes: lagnaChangeTiming.nextChangeMinutes,
        // Moon position info (panchang nakshatra)
        moonSign: details.moonSign,
        moonNakshatra: getNakshatraFromDegree(chartData.planets.moon.longitude).nakshatra,
        moonPada: getNakshatraFromDegree(chartData.planets.moon.longitude).pada,
        moonDegree: chartData.planets.moon.longitude,
      },
    };

    // Save to database (initDb is cached after first call, so fast on warm starts)
    let saved = false;
    try {
      await initDb();
      const { success, ...dataToStore } = responseData;
      await saveCalculation(dataToStore);
      saved = true;
    } catch (dbError) {
      console.error('DB save error (Ank):', dbError.message, dbError.stack);
    }

    res.status(200).json({ ...responseData, saved });
  } catch (error) {
    console.error('Calculation error:', error);
    res.status(500).json({ error: error.message });
  }
};
