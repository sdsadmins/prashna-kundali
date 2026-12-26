import { useState, useEffect, useRef } from 'react';
import Ico, { IC } from '../components/Ico';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/useI18n';
import { tr, loc, dateLocale } from '../i18n/tr';
import KundaliChart3D from '../components/KundaliChart3D';
import RulingPlanetsTable from '../components/RulingPlanetsTable';
import CalculationBreakdown from '../components/CalculationBreakdown';
import AnswerDisplay from '../components/AnswerDisplay';
import LagnaInfo from '../components/LagnaInfo';
import LanguageToggle from '../components/LanguageToggle';
import KPResultPanel from '../components/KPResultPanel';
import MethodsPanel from '../components/MethodsPanel';
import { OutcomeCard, OutcomeChip, HitRates } from '../components/OutcomePanels';

function LoginForm({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(__API_BASE__ + '/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('admin_token', data.token);
        onLogin(data.token);
      } else {
        setError(data.error || 'Login failed');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card-glass p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="mb-2 flex justify-center" style={{ color: '#d4a017' }}><Ico d={IC.sun} size={36} /></div>
          <h2 className="text-gold text-xl font-bold">Admin Login</h2>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-white/50 text-xs mb-1">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-gold/50 focus:outline-none transition-colors"
              required
            />
          </div>
          <div>
            <label className="block text-white/50 text-xs mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:border-gold/50 focus:outline-none transition-colors"
              required
            />
          </div>
          {error && (
            <p className="text-red-400 text-sm text-center">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-gold/20 border border-gold/40 text-gold font-medium hover:bg-gold/30 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <Link
          to="/"
          className="block text-center text-white/30 text-xs mt-6 hover:text-white/50 transition-colors"
        >
          &larr; Back to Prashna Kundali
        </Link>
      </div>
    </div>
  );
}

function CalcDetail({ calc, onBack, token, onLogout, onOutcomeSaved }) {
  const { lang } = useI18n();
  const timestamp = new Date(calc.timestamp).toLocaleString(
    dateLocale(lang)
  );

  return (
    <div>
      <button
        onClick={onBack}
        className="mb-4 text-gold/70 hover:text-gold text-sm flex items-center gap-1 cursor-pointer transition-colors"
      >
        &larr; {tr(lang, 'Back to list', 'यादीवर परत', 'सूची पर वापस')}
      </button>

      <div className="text-center text-xs text-white/30 mb-4">
        {tr(lang, 'Calculated at', 'गणना वेळ', 'गणना का समय')}: {timestamp}
      </div>

      {calc.mode === 'kp' ? (
        <div className="space-y-4">
          <OutcomeCard calcId={calc.id} initial={calc} token={token} onUnauthorized={onLogout} onSaved={onOutcomeSaved} />
          <MethodsPanel methods={calc.methods} tally={calc.methodTally} consensus={calc.consensus} />
          <KPResultPanel result={calc} />
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Left: Chart */}
          <div className="lg:w-1/2 xl:w-3/5">
            <div className="h-[500px]">
              <KundaliChart3D chartData={calc} />
            </div>
          </div>

          {/* Right: Details */}
          <div className="lg:w-1/2 xl:w-2/5 space-y-4">
            <LagnaInfo lagnaInfo={calc.lagnaInfo} timestamp={calc.timestamp} />
            <AnswerDisplay
              calculation={calc.calculation}
              options={calc.options}
              question={calc.question}
            />
            <CalculationBreakdown
              calculation={calc.calculation}
              rulingPlanets={calc.rulingPlanets}
            />
            <RulingPlanetsTable rulingPlanets={calc.rulingPlanets} />
          </div>
        </div>
      )}
    </div>
  );
}

function Dashboard({ token, onLogout, onDetailChange, clearDetailRef }) {
  const { lang } = useI18n();
  const [calculations, setCalculations] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedCalc, setSelectedCalc] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');

  const fetchList = async (p = 1, mode = activeTab) => {
    setLoading(true);
    try {
      const modeParam = mode !== 'all' ? `&mode=${mode}` : '';
      const res = await fetch(`${__API_BASE__}/api/admin/calculations?page=${p}&limit=20${modeParam}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setCalculations(data.calculations);
        setTotal(data.total);
        setPage(data.page);
        setPages(data.pages);
      } else if (res.status === 401) {
        onLogout();
      }
    } catch {
      console.error('Failed to fetch calculations');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'rates') return;
    setPage(1);
    fetchList(1, tab);
  };

  useEffect(() => { fetchList(); }, []);

  const handleDelete = async (id) => {
    const msg = tr(lang, 'Delete this calculation?', 'ही गणना हटवायची?', 'यह गणना हटाएं?');
    if (!window.confirm(msg)) return;
    try {
      const res = await fetch(`${__API_BASE__}/api/admin/calculations?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setCalculations((prev) => prev.filter((c) => c.id !== id));
        setTotal((prev) => prev - 1);
      }
    } catch {
      console.error('Failed to delete calculation');
    }
  };

  const handleRowClick = async (id) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await fetch(`${__API_BASE__}/api/admin/calculations?id=${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = await res.json();
      if (data.success) {
        setSelectedCalc(data.calculation);
      } else {
        setDetailError(data.error || `Server error (${res.status})`);
      }
    } catch {
      setDetailError(tr(lang, 'Network error', 'नेटवर्क त्रुटी', 'नेटवर्क त्रुटि'));
    } finally {
      setDetailLoading(false);
    }
  };

  // Sync detail view state with parent and expose clear function
  useEffect(() => {
    onDetailChange?.(!!selectedCalc);
  }, [selectedCalc, onDetailChange]);

  useEffect(() => {
    if (clearDetailRef) clearDetailRef.current = () => setSelectedCalc(null);
  }, [clearDetailRef]);

  if (selectedCalc) {
    // Merge Postgres columns: top-level fields + data JSONB column
    const merged = {
      ...selectedCalc.data,
      timestamp: selectedCalc.timestamp,
      question: selectedCalc.question,
      options: selectedCalc.options,
      location: selectedCalc.location,
      id: selectedCalc.id,
      outcome: selectedCalc.outcome,
      outcome_date: selectedCalc.outcome_date,
      outcome_note: selectedCalc.outcome_note,
    };
    return (
      <CalcDetail calc={merged} token={token} onLogout={onLogout}
        onBack={() => setSelectedCalc(null)}
        onOutcomeSaved={(saved) => setCalculations((prev) => prev.map((c) =>
          (c.id === saved.id ? { ...c, outcome: saved.outcome, outcome_date: saved.outcome_date } : c)))} />
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-gold text-lg font-bold">
          {tr(lang, 'Calculation History', 'गणना इतिहास', 'गणना इतिहास')}
          <span className="text-white/30 text-sm ml-2">({total})</span>
        </h2>
        <button
          onClick={() => fetchList(page)}
          className="text-xs text-white/40 hover:text-white/70 cursor-pointer transition-colors"
        >
          <Ico d={IC.refresh} size={12} className="mr-1 -mt-0.5" />{tr(lang, 'Refresh', 'रिफ्रेश', 'रीफ्रेश')}
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1 mb-5 bg-white/5 rounded-lg p-1">
        {[
          { key: 'all', en: 'All', mr: 'सर्व', hi: 'सभी' },
          { key: 'kp', en: 'KP Horary', mr: 'केपी होरारी', hi: 'केपी होरारी' },
          { key: 'ank', en: 'Ank Shastra', mr: 'अंक शास्त्र', hi: 'अंक शास्त्र' },
          { key: 'rates', en: 'Hit rates', mr: 'अचूकता', hi: 'सटीकता' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleTabChange(tab.key)}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-all cursor-pointer ${
              activeTab === tab.key
                ? tab.key === 'kp'
                  ? 'bg-purple-500/20 text-purple-300 shadow-sm'
                  : tab.key === 'ank'
                    ? 'bg-gold/20 text-gold shadow-sm'
                    : 'bg-white/10 text-white shadow-sm'
                : 'text-white/40 hover:text-white/60 hover:bg-white/5'
            }`}
          >
            {loc(lang, tab)}
          </button>
        ))}
      </div>

      {detailError && (
        <div className="mb-4 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center justify-between gap-3">
          <span>{tr(lang, 'Could not load details', 'तपशील लोड करता आले नाहीत', 'विवरण लोड नहीं हो सका')}: {detailError}</span>
          <button onClick={() => setDetailError(null)} className="text-red-400/60 hover:text-red-400 cursor-pointer"><Ico d={IC.x} size={14} /></button>
        </div>
      )}

      {activeTab === 'rates' ? (
        <HitRates token={token} onUnauthorized={onLogout} />
      ) : loading ? (
        <div className="text-center text-white/30 py-12">Loading...</div>
      ) : calculations.length === 0 ? (
        <div className="text-center text-white/30 py-12">
          {tr(lang, 'No calculations yet', 'अद्याप कोणतीही गणना नाही', 'अभी तक कोई गणना नहीं')}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gold/20 text-gold/70">
                  <th className="text-left py-2 px-3">#</th>
                  <th className="text-left py-2 px-3">
                    {tr(lang, 'Time', 'वेळ', 'समय')}
                  </th>
                  <th className="text-left py-2 px-3">
                    {tr(lang, 'Question', 'प्रश्न', 'प्रश्न')}
                  </th>
                  <th className="text-center py-2 px-3">
                    {tr(lang, 'Mode', 'प्रकार', 'प्रकार')}
                  </th>
                  <th className="text-center py-2 px-3">
                    {tr(lang, 'Answer', 'उत्तर', 'उत्तर')}
                  </th>
                  <th className="text-left py-2 px-3">
                    {tr(lang, 'Lagna', 'लग्न', 'लग्न')}
                  </th>
                  <th className="text-left py-2 px-3">
                    {tr(lang, 'Outcome', 'निकाल', 'परिणाम')}
                  </th>
                  <th className="text-center py-2 px-3"></th>
                </tr>
              </thead>
              <tbody>
                {calculations.map((calc, i) => (
                  <tr
                    key={calc.id}
                    onClick={() => handleRowClick(calc.id)}
                    className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 text-white/30">
                      {(page - 1) * 20 + i + 1}
                    </td>
                    <td className="py-3 px-3 text-white/60 text-xs whitespace-nowrap">
                      {new Date(calc.timestamp).toLocaleString(
                        dateLocale(lang),
                        { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
                      )}
                    </td>
                    <td className="py-3 px-3 text-white max-w-[200px] truncate">
                      {calc.question || '—'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded ${calc.mode === 'kp' ? 'bg-purple-500/20 text-purple-400' : 'bg-gold/20 text-gold'}`}>
                        {calc.mode === 'kp' ? 'KP' : 'Ank'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {calc.mode === 'kp' ? (
                        <span className={`inline-flex items-center justify-center px-2 py-1 rounded text-xs font-bold ${
                          calc.kp_verdict?.startsWith('YES') ? 'bg-emerald-500/20 text-emerald-400' :
                          calc.kp_verdict === 'NO' ? 'bg-red-500/20 text-red-400' :
                          calc.kp_verdict === 'UNCLEAR' ? 'bg-slate-500/20 text-slate-300' : 'bg-white/10 text-white/50'
                        }`}>
                          {calc.kp_verdict || '—'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gold/20 text-gold font-bold text-sm">
                          {calc.answer_option || '—'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-white/50 text-xs">
                      {calc.mode === 'kp'
                        ? `#${calc.horary_number || '—'} ${calc.question_category || ''}`
                        : loc(lang, calc.lagna_sign)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {calc.mode === 'kp' ? <OutcomeChip outcome={calc.outcome} lang={lang} /> : null}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(calc.id);
                        }}
                        className="text-red-400/40 hover:text-red-400 text-xs cursor-pointer transition-colors"
                        title={tr(lang, 'Delete', 'हटवा', 'हटाएं')}
                      >
                        <Ico d={IC.x} size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => fetchList(page - 1, activeTab)}
                disabled={page <= 1}
                className="px-3 py-1.5 rounded border border-white/10 text-white/50 text-sm hover:border-gold/30 hover:text-gold disabled:opacity-30 cursor-pointer transition-colors disabled:cursor-default"
              >
                &larr;
              </button>
              <span className="text-white/40 text-sm">
                {page} / {pages}
              </span>
              <button
                onClick={() => fetchList(page + 1, activeTab)}
                disabled={page >= pages}
                className="px-3 py-1.5 rounded border border-white/10 text-white/50 text-sm hover:border-gold/30 hover:text-gold disabled:opacity-30 cursor-pointer transition-colors disabled:cursor-default"
              >
                &rarr;
              </button>
            </div>
          )}
        </>
      )}

      {detailLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="text-gold">Loading...</div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem('admin_token'));
  const [viewingDetail, setViewingDetail] = useState(false);
  const clearDetailRef = useRef(null);
  const { lang } = useI18n();

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    setToken(null);
  };

  if (!token) {
    return <LoginForm onLogin={setToken} />;
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-gold/3 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-purple-900/20 blur-[150px]" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-gold/70 hover:text-gold text-sm flex items-center gap-1 transition-colors"
            >
              &larr; {tr(lang, 'Prashna Kundali', 'प्रश्न कुंडली', 'प्रश्न कुंडली')}
            </Link>
            <span className="text-white/10">|</span>
            <h1 className="text-white/70 text-sm font-medium">
              {tr(lang, 'Admin', 'व्यवस्थापक', 'व्यवस्थापक')}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            {viewingDetail && (
              <button
                onClick={() => clearDetailRef.current?.()}
                className="text-xs px-3 py-1.5 rounded-lg border border-gold/30 text-gold/70 hover:text-gold hover:border-gold/50 transition-all cursor-pointer"
              >
                {tr(lang, '← Back to list', '← यादीवर परत', '← सूची पर वापस')}
              </button>
            )}
            <Link
              to="/"
              className="text-xs px-3 py-1.5 rounded-lg border border-purple-500/30 text-purple-300/70 hover:text-purple-300 hover:border-purple-500/50 transition-all"
            >
              {tr(lang, '+ New Question', '+ नवीन प्रश्न', '+ नया प्रश्न')}
            </Link>
            <LanguageToggle />
            <button
              onClick={handleLogout}
              className="text-xs text-red-400/60 hover:text-red-400 cursor-pointer transition-colors"
            >
              {tr(lang, 'Logout', 'बाहेर पडा', 'लॉगआउट')}
            </button>
          </div>
        </header>

        {/* Content */}
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Dashboard token={token} onLogout={handleLogout} onDetailChange={setViewingDetail} clearDetailRef={clearDetailRef} />
        </div>
      </div>
    </div>
  );
}
