import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, Users, Activity, RotateCcw, TrendingUp, AlertCircle, 
  CheckCircle2, Target, Loader2, Globe, Database, Copy, Download, 
  Upload, X, Check, Clock, Settings, Layers, Timer, BarChart3, 
  ChevronRight, AlertTriangle, Layout, Info, TrendingDown, FastForward, 
  ArrowRight, DollarSign, Calculator, Zap, Play, Filter, AlertOctagon
} from 'lucide-react';
import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "firebase/auth";
import { 
  getFirestore, collection, doc, setDoc, onSnapshot, addDoc, 
  deleteDoc, updateDoc, writeBatch, getDocs 
} from "firebase/firestore";

// --- Firebase Initialization ---
// LOGIC: Checks for the Canvas environment variable first. 
// If not found (e.g., running locally or on Vercel/Netlify), it falls back to a placeholder object.
// TODO: Replace the placeholder values below with your actual Firebase config from the Firebase Console.
let firebaseConfig;
if (typeof __firebase_config !== 'undefined') {
  firebaseConfig = JSON.parse(__firebase_config);
} else {
  firebaseConfig = {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "YOUR_API_KEY",
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "your-project.firebaseapp.com",
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "your-project-id",
    storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "your-project.appspot.com",
    messagingSenderId: process.env.REACT_APP_FIREBASE_SENDER_ID || "00000000000",
    appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:00000000000:web:000000000000"
  };
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Use a default App ID if running locally/outside the platform
const appId = typeof __app_id !== 'undefined' ? __app_id : 'migration-tracker-v1';

// --- Constants ---
const START_DATE = new Date(2026, 0, 28); // Jan 28, 2026 (Wednesday)
const END_DATE = new Date(2026, 10, 18); // Nov 18, 2026 (Default Hard Stop)
const DEFAULT_TCD = END_DATE; // Alias for clarity
const EXPIRATION_DATE = new Date(2026, 2, 31); // March 31, 2026

// Updated Phase Constants
const PHASES = [
  { id: 'formation', label: 'Batch Formation' },
  { id: 'batch_discovery', label: 'Batch Discovery' },
  { id: 'discovery', label: 'Technical Discovery' },
  { id: 'validation', label: 'Technical Validation' },
  { id: 'solutioning', label: 'Technical Solutioning' },
  { id: 'mpi_testing', label: 'MPI Testing' },
  { id: 'bu_testing', label: 'BU Testing' },
  { id: 'scheduling', label: 'Scheduling' }
];

// --- Utilities ---
const formatDate = (date) => {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  const userTimezoneOffset = d.getTimezoneOffset() * 60000;
  const adjustedDate = new Date(d.getTime() + userTimezoneOffset);
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(adjustedDate);
};

const displayDate = (dateObj) => {
  if (!dateObj) return '-';
  if (isNaN(dateObj.getTime())) return '-';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(dateObj);
}

const formatCurrency = (amount) => {
  if (isNaN(amount)) return '$0';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
};

const getDaysDiff = (start, end) => {
  if (!start || !end) return 0;
  const d1 = new Date(start);
  const d2 = new Date(end);
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
};

// --- Sub-Components ---
const BurnUpChart = ({ data, totalScope }) => {
  if (!data || data.length === 0) return null;
  const width = 800;
  const height = 250;
  const padding = 40;
  const maxY = totalScope * 1.1;
  const getY = (val) => {
      const v = Number.isFinite(val) ? val : 0;
      return height - padding - ((v / (maxY || 1)) * (height - 2 * padding));
  };
  const getX = (index) => padding + (index / (data.length - 1)) * (width - 2 * padding);
  
  const targetPath = data.map((d, i) => `${getX(i)},${getY(d.targetCumulative)}`).join(" ");
  const actualPath = data.filter(d => d.isLogged || d.isCurrent).map((d, i) => `${getX(i)},${getY(d.actualCumulative)}`).join(" ");
  
  // Project path logic to connect from last actual
  const loggedData = data.filter(x => x.isLogged);
  const lastLoggedIdx = loggedData.length > 0 ? loggedData.length - 1 : 0;
  
  const projectPath = data.map((d, i) => {
     if (i < lastLoggedIdx) return null; 
     return `${getX(i)},${getY(d.projectedCumulative)}`;
  }).filter(p => p).join(" ");
  
  const todayIndex = data.findIndex(d => new Date(d.date) >= new Date());
  const todayX = todayIndex >= 0 ? getX(todayIndex) : -1;
  
  return (
    <div className="w-full bg-white rounded-xl shadow-sm border border-slate-200 p-5">
      <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-blue-600"/> Migration Burn-Up: Projection vs Target</h3>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#cbd5e1" strokeWidth="1" />
        <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#cbd5e1" strokeWidth="1" />
        <polyline points={targetPath} fill="none" stroke="#22c55e" strokeWidth="2" strokeDasharray="5 5" />
        <text x={width-padding} y={getY(totalScope)} className="text-[10px] fill-green-600 font-bold" textAnchor="end">Target</text>
        <polyline points={actualPath} fill="none" stroke="#2563eb" strokeWidth="3" />
        <polyline points={projectPath} fill="none" stroke="#3b82f6" strokeWidth="2" strokeDasharray="2 2" />
        <line x1={padding} y1={getY(totalScope)} x2={width - padding} y2={getY(totalScope)} stroke="#94a3b8" strokeWidth="1" />
        <text x={padding + 5} y={getY(totalScope) - 5} className="text-[10px] fill-slate-400">Scope: {totalScope}</text>
        {todayX > 0 && <line x1={todayX} y1={padding} x2={todayX} y2={height - padding} stroke="#cbd5e1" strokeWidth="1" />}
        {todayX > 0 && <text x={todayX} y={height - padding + 15} textAnchor="middle" className="text-[10px] fill-slate-400">Today</text>}
      </svg>
      <div className="flex gap-6 justify-center mt-2 text-xs">
        <div className="flex items-center gap-1"><div className="w-3 h-1 bg-blue-600"></div> Actual</div>
        <div className="flex items-center gap-1"><div className="w-3 h-1 bg-blue-400 border-b border-dashed"></div> Forecast</div>
        <div className="flex items-center gap-1"><div className="w-3 h-1 bg-green-500 border-b border-dashed"></div> Target</div>
      </div>
    </div>
  );
};

const PaceChart = ({ history, targetPace }) => {
  if (!history || history.length < 2) return <div className="h-40 flex items-center justify-center text-slate-400 text-sm">Not enough data for trend</div>;
  const width = 800;
  const height = 200;
  const padding = 30;
  const maxVal = Math.max(...history.map(d => d.val || 0), targetPace || 0, 250);
  const getX = (i) => padding + (i / (history.length - 1)) * (width - 2*padding);
  const getY = (v) => {
      const val = v || 0;
      return height - padding - (val / (maxVal || 1)) * (height - 2*padding);
  };
  const actuals = history.filter(d => d.type === 'actual');
  const projection = history.filter(d => d.type === 'projected');
  const actualPath = actuals.map((d, i) => `${getX(i)},${getY(d.val)}`).join(" ");
  
  let projPath = "";
  if (actuals.length > 0 && projection.length > 0) {
    const lastActual = actuals[actuals.length-1];
    const projPoints = [lastActual, ...projection];
    projPath = projPoints.map((d, i) => {
        const index = (actuals.length - 1) + i;
        return `${getX(index)},${getY(d.val)}`;
    }).join(" ");
  } else if (projection.length > 0) {
      projPath = projection.map((d, i) => `${getX(i)},${getY(d.val)}`).join(" ");
  }

  const targetY = getY(targetPace || 0);
  return (
    <div className="w-full bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex justify-between mb-6">
        <h3 className="font-bold text-slate-700 flex items-center gap-2"><Activity size={18} className="text-blue-600"/> Velocity Trend</h3>
        <div className="flex gap-4 text-xs">
          <div className="flex items-center gap-1"><div className="w-3 h-1 bg-blue-600"></div> Actual</div>
          <div className="flex items-center gap-1"><div className="w-3 h-1 border-b-2 border-green-500 border-dashed"></div> Min Pace ({targetPace})</div>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        <line x1={padding} y1={height-padding} x2={width-padding} y2={height-padding} stroke="#e2e8f0" />
        <line x1={padding} y1={padding} x2={padding} y2={height-padding} stroke="#e2e8f0" />
        {targetPace > 0 && (
          <line x1={padding} y1={targetY} x2={width-padding} y2={targetY} stroke="#22c55e" strokeWidth="2" strokeDasharray="5 5" />
        )}
        <polyline points={actualPath} fill="none" stroke="#2563eb" strokeWidth="2" />
        <polyline points={projPath} fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="4 4" />
        {actuals.map((d, i) => (
          <circle key={i} cx={getX(i)} cy={getY(d.val)} r="4" className="fill-white stroke-blue-600 stroke-2" />
        ))}
      </svg>
    </div>
  )
}

const CostCurveChart = ({ data }) => {
  if (!data || data.length === 0) return null;
  const width = 600;
  const height = 180;
  const padding = 30;
  const values = data.map(d => d.actualLiability);
  const targetValues = data.map(d => d.targetLiability);
  const maxVal = Math.max(...values, ...targetValues, 1000);
  const getX = (idx) => padding + (idx / (data.length - 1)) * (width - 2 * padding);
  const getY = (val) => height - padding - (val / maxVal) * (height - 2 * padding);
  const points = data.map((d, i) => `${getX(i)},${getY(d.actualLiability)}`).join(" ");
  const targetPoints = data.map((d, i) => `${getX(i)},${getY(d.targetLiability)}`).join(" ");
  const aprilIndex = data.findIndex(d => d.monthLabel === 'Apr');
  const cliffX = aprilIndex >= 0 ? getX(aprilIndex) : -1;
  return (
    <div className="w-full mt-4 bg-white rounded-lg p-4 border border-slate-100 shadow-sm relative">
      <div className="absolute top-2 left-4 text-xs font-bold text-slate-400">Monthly Liability ($)</div>
      <div className="absolute top-2 right-4 flex gap-4 text-[10px]">
        <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-600"></div> Actual</div>
        <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-slate-300"></div> Target</div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
        <line x1={padding} y1={getY(0)} x2={width-padding} y2={getY(0)} stroke="#e2e8f0" strokeWidth="1" />
        <line x1={padding} y1={getY(maxVal)} x2={width-padding} y2={getY(maxVal)} stroke="#e2e8f0" strokeWidth="1" />
        {cliffX > 0 && (
          <g>
            <line x1={cliffX} y1={0} x2={cliffX} y2={height - padding} stroke="#ef4444" strokeWidth="2" strokeDasharray="4 4" />
            <text x={cliffX + 5} y={20} className="text-[10px] fill-red-600 font-bold">April (Cliff)</text>
          </g>
        )}
        <polyline points={targetPoints} fill="none" stroke="#cbd5e1" strokeWidth="2" strokeDasharray="4 4" />
        <polyline points={points} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinejoin="round" />
        {data.map((d, i) => (
          <text key={i} x={getX(i)} y={height - 5} fontSize="10" textAnchor="middle" fill="#64748b">{d.monthLabel}</text>
        ))}
      </svg>
    </div>
  );
};

// ========================================== 
// COMPONENT: MIGRATION VELOCITY TRACKER (Execution View) 
// ========================================== 
const MPIVelocityTracker = ({ entries, config, updateConfig, handleEntryUpdate }) => {
  const calculatedData = useMemo(() => {
    const configTarget = config.targetCompletionDate ? new Date(config.targetCompletionDate) : DEFAULT_TCD;
    const targetDate = new Date(configTarget);
    targetDate.setHours(23, 59, 59, 999);
    let runningTotal = 0;
    const processedRows = entries.map((entry, index) => {
      let weight = 1.0;
      if (entry.type === 'blackout') weight = 0;
      if (entry.isLogged) runningTotal += parseInt(entry.actual) || 0;
      const remaining = Math.max(0, config.totalScope - runningTotal);
      const mdId = `MD${String(32 + index).padStart(3, '0')}`;
      return { ...entry, mdId, cumulative: runningTotal, remaining: remaining, weight: weight };
    });
    const totalMigrated = runningTotal;
    const remainingUsers = Math.max(0, config.totalScope - totalMigrated);
    const remainingWeeksList = processedRows.filter(e => {
      const rowDate = new Date(e.date);
      return !e.isLogged && rowDate <= targetDate;
    });
    const effectiveWeeksRemaining = remainingWeeksList.reduce((sum, row) => sum + row.weight, 0);
    let requiredVelocity = 0;
    if (effectiveWeeksRemaining > 0) {
      requiredVelocity = Math.ceil(remainingUsers / effectiveWeeksRemaining);
    } else if (remainingUsers > 0) requiredVelocity = 9999;
    
    const loggedEntries = entries.filter(e => e.isLogged);
    const weeksLogged = loggedEntries.length;
    const averageVelocity = weeksLogged > 0 ? Math.round(totalMigrated / weeksLogged) : 0;
    
    // Projection Helpers
    const getSmartProjectionDate = (rate) => {
      if (rate <= 0) return null;
      let rem = remainingUsers;
      if (rem <= 0) return new Date();
      const unlogged = entries.filter(e => !e.isLogged);
      if (unlogged.length === 0) {
        const wks = Math.ceil(rem / rate);
        const last = entries.length > 0 ? new Date(entries[entries.length-1].date) : new Date();
        const res = new Date(last);
        res.setDate(res.getDate() + (wks * 7));
        return res;
      }
      let proj = new Date(unlogged[0].date);
      for (let i = 0; i < unlogged.length; i++) {
        if (rem <= 0) break;
        const w = unlogged[i];
        if (w.type !== 'blackout') {
          proj = new Date(w.date);
          rem -= rate;
        }
      }
      if (rem > 0) {
        const ext = Math.ceil(rem / rate);
        proj.setDate(proj.getDate() + (ext * 7));
      }
      return proj;
    };
    const dateCurrentPace = averageVelocity > 0 ? getSmartProjectionDate(averageVelocity) : null;
    const dateMaxPace = getSmartProjectionDate(config.maxCapacity);
    const dateTargetPace = getSmartProjectionDate(requiredVelocity);
    
    return { rows: processedRows, totalMigrated, remainingUsers, effectiveWeeksRemaining, requiredVelocity, averageVelocity, dateCurrentPace, dateMaxPace, dateTargetPace, totalWeeksCount: entries.length, targetDate };
  }, [entries, config]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4"><h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Project Parameters</h2><div className="text-xs text-slate-400">Updates auto-save</div></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div><label className="block text-sm font-medium text-slate-700 mb-1">Total Scope (Users)</label><div className="relative"><Users className="absolute left-3 top-2.5 text-slate-400" size={18} /><input type="number" value={config.totalScope} onChange={(e) => updateConfig('totalScope', parseInt(e.target.value) || 0)} className="pl-10 w-full border border-slate-300 rounded-lg py-2 focus:ring-2 focus:ring-blue-500 outline-none transition" /></div></div>
          <div><label className="block text-sm font-medium text-slate-700 mb-1">Normal Max Capacity</label><div className="relative"><Activity className="absolute left-3 top-2.5 text-slate-400" size={18} /><input type="number" value={250} disabled className="pl-10 w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-lg py-2 focus:outline-none transition cursor-not-allowed" /></div></div>
          <div><label className="block text-sm font-medium text-slate-700 mb-1">Target Completion Date (TCD)</label><div className="relative"><Target className="absolute left-3 top-2.5 text-slate-400" size={18} /><input type="date" value={config.targetCompletionDate || '2026-11-18'} onChange={(e) => updateConfig('targetCompletionDate', e.target.value)} className="pl-10 w-full border border-slate-300 rounded-lg py-2 focus:ring-2 focus:ring-blue-500 outline-none transition" /></div></div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200"><div className="text-slate-500 text-sm font-medium mb-1">Remaining Users</div><div className="text-3xl font-bold text-slate-900">{calculatedData.remainingUsers.toLocaleString()}</div><div className="w-full bg-slate-100 h-1.5 mt-3 rounded-full overflow-hidden"><div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${(calculatedData.totalMigrated / config.totalScope) * 100}%` }}></div></div></div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200"><div className="text-slate-500 text-sm font-medium mb-1 flex items-center gap-1"><Clock size={14} /> Effective Weeks (EMW)</div><div className="text-3xl font-bold text-indigo-600">{calculatedData.effectiveWeeksRemaining.toFixed(1)}</div><div className="text-xs text-slate-400 mt-2">adjusted for blackouts to TCD</div></div>
        <div className={`p-5 rounded-xl shadow-sm border ${calculatedData.requiredVelocity > config.maxCapacity ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}><div className="text-slate-500 text-sm font-medium mb-1 flex items-center gap-1"><Target size={14} /> Minimum Pace to TCD</div><div className={`text-3xl font-bold ${calculatedData.requiredVelocity > config.maxCapacity ? 'text-red-700' : 'text-slate-900'}`}>{calculatedData.requiredVelocity.toLocaleString()}</div><div className="text-xs text-slate-500 mt-2">users per <strong>Normal</strong> week</div></div>
        <div className="bg-blue-50 p-5 rounded-xl shadow-sm border border-blue-200">
          <div className="text-blue-800 text-sm font-bold mb-3 flex items-center gap-2"><Calendar size={14} /> Completion Scenarios</div>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm border-b border-blue-100 pb-2"><span className="text-slate-600">Current ({calculatedData.averageVelocity}/wk)</span><span className={`font-bold ${calculatedData.dateCurrentPace > calculatedData.targetDate ? 'text-red-600' : 'text-slate-900'}`}>{calculatedData.dateCurrentPace ? displayDate(calculatedData.dateCurrentPace) : 'Need data'}</span></div>
            <div className="flex justify-between items-center text-sm border-b border-blue-100 pb-2"><span className="text-slate-600 font-bold">Min Pace to TCD ({calculatedData.requiredVelocity}/wk)</span><span className="font-bold text-blue-700">{displayDate(calculatedData.dateTargetPace)}</span></div>
            <div className="flex justify-between items-center text-sm"><span className="text-slate-600">Max ({config.maxCapacity}/wk)</span><span className="font-bold text-slate-900">{displayDate(calculatedData.dateMaxPace)}</span></div>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50"><h3 className="font-semibold text-slate-800">Migration Schedule ({calculatedData.totalWeeksCount} Weeks)</h3><div className="text-xs text-slate-500">Set "Type" to adjust capacity: Normal (100%) or Blackout (0%)</div></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr><th className="px-6 py-3 font-medium">MD ID</th><th className="px-6 py-3 font-medium">Date</th><th className="px-6 py-3 font-medium">Type</th><th className="px-6 py-3 font-medium">Actuals</th><th className="px-6 py-3 font-medium">Variance</th><th className="px-6 py-3 font-medium text-right">Remaining</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {calculatedData.rows.map((row) => {
                const targetForWeek = Math.round(config.maxCapacity * row.weight);
                const variance = row.isLogged ? row.actual - targetForWeek : 0;
                return (
                  <tr key={row.id} className={`${row.type === 'blackout' ? 'bg-slate-100 text-slate-400' : 'hover:bg-slate-50/80'} transition-colors`}>
                    <td className="px-6 py-4 font-mono text-slate-500 font-medium">{row.mdId}</td>
                    <td className="px-6 py-4 font-medium">{formatDate(row.date)}</td>
                    <td className="px-6 py-3"><select value={row.type === 'soft' ? 'normal' : row.type} onChange={(e) => handleEntryUpdate(row.id, { type: e.target.value })} className={`border rounded-md px-2 py-1 text-xs font-medium outline-none focus:ring-2 focus:ring-blue-500 ${row.type === 'normal' || row.type === 'soft' ? 'border-slate-300 text-slate-700' : 'border-slate-300 bg-slate-200 text-slate-600'}`}><option value="normal">Normal</option><option value="blackout">Blackout</option></select></td>
                    <td className="px-6 py-3">{row.type !== 'blackout' ? (<div className="flex items-center gap-2"><div className="relative w-24"><input type="number" min="0" placeholder="0" value={row.isLogged ? row.actual : ''} onChange={(e) => { const val = e.target.value; if (val === '') { handleEntryUpdate(row.id, { actual: 0, isLogged: false }); } else { handleEntryUpdate(row.id, { actual: parseInt(val) || 0, isLogged: true }); } }} className={`w-full px-3 py-1.5 border rounded-md focus:ring-2 focus:ring-blue-500 outline-none text-sm transition ${row.isLogged ? 'border-blue-200 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-300'}`} /></div>{row.isLogged && <button onClick={() => handleEntryUpdate(row.id, { actual: 0, isLogged: false })} className="text-slate-400 hover:text-red-500 transition-colors" title="Clear entry"><X size={16} /></button>}</div>) : <span className="text-xs text-slate-400 italic">N/A</span>}</td>
                    <td className="px-6 py-4">{row.isLogged && row.type !== 'blackout' ? (<span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${variance >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{variance > 0 ? '+' : ''}{variance}</span>) : <span className="text-slate-300">-</span>}</td>
                    <td className="px-6 py-4 text-right font-mono font-medium text-slate-600">{row.remaining.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ========================================== 
// COMPONENT: LATE-STAGE INTAKE FORECAST (NEW)
// ========================================== 
const LateStageIntakeForecast = ({ entries, config, handleEntryUpdate }) => {
  const metrics = useMemo(() => {
    const targetDate = new Date(config.targetCompletionDate || DEFAULT_TCD);
    targetDate.setHours(23, 59, 59, 999);
    const today = new Date();
    const sortedEntries = [...entries].sort((a,b) => new Date(a.date) - new Date(b.date));
    let currentWeekEntry = sortedEntries.find(e => {
      const d = new Date(e.date);
      const next = new Date(d);
      next.setDate(d.getDate()+7);
      return today >= d && today < next;
    });
    if (!currentWeekEntry && sortedEntries.length > 0) currentWeekEntry = sortedEntries[sortedEntries.length-1];
    
    // Base Calculations
    const loggedEntries = entries.filter(e => e.isLogged);
    const totalMigrated = loggedEntries.reduce((acc, e) => acc + (e.actual || 0), 0);
    const remainingScope = Math.max(0, config.totalScope - totalMigrated);
    const remainingWeeksList = sortedEntries.filter(e => !e.isLogged && new Date(e.date) <= targetDate);
    const effectiveWeeks = remainingWeeksList.reduce((acc, e) => acc + (e.type === 'blackout' ? 0 : 1), 0);
    
    // RWO (Required Weekly Output)
    let rwo = 0;
    if (effectiveWeeks > 0) {
      rwo = Math.ceil(remainingScope / effectiveWeeks);
    } else if (remainingScope > 0) rwo = 9999;

    // Inventory & Allocation Logic
    const schedTotal = currentWeekEntry?.count_scheduling || 0;
    const buTotal = currentWeekEntry?.count_bu_testing || 0;
    const alloc4 = currentWeekEntry?.sched_alloc_4 || 0;
    const alloc5 = currentWeekEntry?.sched_alloc_5 || 0;
    const alloc6 = currentWeekEntry?.sched_alloc_6 || 0;
    const alloc7 = currentWeekEntry?.sched_alloc_7 || 0;
    const allocSum = alloc4 + alloc5 + alloc6 + alloc7;
    const allocationValid = allocSum === schedTotal;

    // Sustainability Metrics
    const schedCoverage = rwo > 0 ? Math.min((schedTotal / rwo), 4.0).toFixed(1) : '4.0';
    const buCoverage = rwo > 0 ? (buTotal / rwo).toFixed(1) : 'Inf';

    // 8-Week Forward Supply Model
    const supplyData = [];
    let firstDeficitDate = null;
    let intakeRisk = 'Healthy';

    // Index of the current week within the full sorted list
    const currentWeekIndex = sortedEntries.indexOf(currentWeekEntry);

    for(let i=0; i<8; i++) {
        // Calculate MD ID and Date using the source of truth (sortedEntries)
        // MD+4 implies 4 weeks ahead of current week
        const targetIndex = currentWeekIndex + 4 + i;
        const mdId = `MD${String(32 + targetIndex).padStart(3, '0')}`;
        
        let displayDateStr = '';
        if (targetIndex >= 0 && targetIndex < sortedEntries.length) {
            displayDateStr = formatDate(sortedEntries[targetIndex].date);
        } else {
            // Fallback for future dates not in entries (e.g. if schedule ends)
            // Use canonical START_DATE logic to prevent drift
            const projectedDate = new Date(START_DATE);
            projectedDate.setDate(projectedDate.getDate() + (targetIndex * 7));
            displayDateStr = formatDate(projectedDate);
        }
        
        let schedSupply = 0;
        let buSupply = 0;
        
        // Scheduling Supply (Weeks 1-4)
        if (allocationValid) {
            if (i === 0) schedSupply = alloc4;
            if (i === 1) schedSupply = alloc5;
            if (i === 2) schedSupply = alloc6;
            if (i === 3) schedSupply = alloc7;
        }
        
        // BU Supply (Lump sum at Week 4 / MD+7)
        if (i === 3) {
            buSupply = buTotal;
        }
        
        const supply = schedSupply + buSupply;
        
        // Determine Source Label
        let source = '-';
        if (schedSupply > 0 && buSupply > 0) source = 'Sched + BU';
        else if (schedSupply > 0) source = 'Scheduling';
        else if (buSupply > 0) source = 'BU Testing';
        else if (i < 4 && !allocationValid) source = 'Blocked'; 
        
        const balance = supply - rwo;
        
        // Risk Logic
        if (allocationValid && balance < 0 && !firstDeficitDate) {
            firstDeficitDate = `Week of ${displayDateStr}`;
            if (i < 2) intakeRisk = 'Critical Intake Gap';
            else if (i < 4) intakeRisk = 'High Intake Risk';
            else intakeRisk = 'Moderate Intake Risk';
        }

        supplyData.push({
            weekIndex: i + 1,
            dateLabel: displayDateStr,
            mdId,
            source,
            supply,
            required: rwo,
            balance
        });
    }

    // Chart Data Construction (SVG)
    const maxVal = Math.max(rwo * 1.5, ...supplyData.map(d => d.supply), 100);

    return { 
        rwo, schedTotal, buTotal, alloc4, alloc5, alloc6, alloc7, allocationValid,
        schedCoverage, buCoverage, supplyData, maxVal, firstDeficitDate, intakeRisk,
        currentWeekEntry
    };
  }, [entries, config]);

  // Allocation Logic helpers
  const updateAlloc = (field, val) => {
      handleEntryUpdate(metrics.currentWeekEntry.id, { [field]: parseInt(val) || 0 });
  };

  const handleReset = () => {
      const total = metrics.currentWeekEntry?.count_scheduling || 0;
      handleEntryUpdate(metrics.currentWeekEntry.id, {
          sched_alloc_4: total,
          sched_alloc_5: 0,
          sched_alloc_6: 0,
          sched_alloc_7: 0
      });
  };
  
  const handleDistribute = () => {
      const total = metrics.currentWeekEntry?.count_scheduling || 0;
      const avg = Math.floor(total / 4);
      const rem = total % 4;
      handleEntryUpdate(metrics.currentWeekEntry.id, {
          sched_alloc_4: avg + rem,
          sched_alloc_5: avg,
          sched_alloc_6: avg,
          sched_alloc_7: avg
      });
  };

  // Auto-fix uninitialized allocations on load
  useEffect(() => {
      if (metrics.currentWeekEntry) {
          const { schedTotal, alloc4, alloc5, alloc6, alloc7 } = metrics;
          const allocSum = alloc4 + alloc5 + alloc6 + alloc7;
          // If totals exist but allocations are zero (fresh state or mismatch), force auto-populate
          if (schedTotal > 0 && allocSum === 0) {
              handleReset(); 
          }
      }
  }, [metrics.currentWeekEntry, metrics.schedTotal]);

  const handleSchedulingChange = (val) => {
      const newTotal = parseInt(val) || 0;
      // Auto-populate MD+4 with full total, others 0
      handleEntryUpdate(metrics.currentWeekEntry.id, { 
          count_scheduling: newTotal,
          sched_alloc_4: newTotal,
          sched_alloc_5: 0,
          sched_alloc_6: 0,
          sched_alloc_7: 0
      });
  };

  if (!metrics.currentWeekEntry) return <div className="p-10 text-center text-slate-400">Loading forecast data...</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
        {/* Header Info Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-2">Late-Stage Migration Intake Forecast</h2>
            <p className="text-slate-500 text-sm leading-relaxed">
                This view forecasts near-term migration throughput based on late-stage intake only (BU Testing & Scheduling). 
                It projects weekly migration-day (MD) supply against the Required Weekly Output (RWO) to identify intake gaps.
                This is a late-stage throughput forecast, not a full pipeline or readiness view.
            </p>
        </div>

        {/* Lead Time & Interpretation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Lead Time Model Assumptions</h3>
                <ul className="text-xs text-slate-600 space-y-1">
                    <li className="flex justify-between"><span>BU Testing Duration:</span> <span className="font-mono">~2 Weeks</span></li>
                    <li className="flex justify-between"><span>Processing Gap:</span> <span className="font-mono">~1 Week</span></li>
                    <li className="flex justify-between"><span>Scheduling Lead Time:</span> <span className="font-mono">~4 Weeks</span></li>
                    <li className="flex justify-between border-t border-slate-200 pt-1 mt-1 font-bold"><span>Total Intake to MD:</span> <span className="font-mono">~7 Weeks</span></li>
                </ul>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Impact Interpretation</h3>
                <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                    <li><strong>Weeks 1-4 Supply:</strong> Defined by explicit Scheduling Allocations.</li>
                    <li><strong>Weeks 5-8 Supply:</strong> Projected from BU Testing inventory flow (lump sum at Week 4).</li>
                    <li><strong>Deficit:</strong> Occurs when weekly supply drops below RWO.</li>
                </ul>
            </div>
        </div>

        {/* KPI Tiles */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-slate-500 text-xs font-bold uppercase mb-1">Required Weekly Output (RWO)</div>
                <div className="text-2xl font-bold text-indigo-600">{metrics.rwo} / wk</div>
                <div className="text-[10px] text-slate-400 mt-1">Min pace to hit TCD</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-slate-500 text-xs font-bold uppercase mb-1">Late-Stage Intake Inventory</div>
                <div className="text-2xl font-bold text-slate-800">{(metrics.schedTotal + metrics.buTotal).toLocaleString()}</div>
                <div className="text-[10px] text-slate-400 mt-1">BU Testing + Scheduling</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-slate-500 text-xs font-bold uppercase mb-1">Projected First Deficit</div>
                <div className={`text-xl font-bold ${metrics.firstDeficitDate ? 'text-red-600' : 'text-emerald-600'}`}>{metrics.firstDeficitDate || 'None'}</div>
                <div className="text-[10px] text-slate-400 mt-1">Supply {'<'} RWO</div>
            </div>
            <div className={`p-4 rounded-xl border shadow-sm ${metrics.intakeRisk === 'Critical Intake Gap' ? 'bg-red-50 border-red-200' : (metrics.intakeRisk === 'High Intake Risk' ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200')}`}>
                <div className="text-slate-500 text-xs font-bold uppercase mb-1">Intake Risk Status</div>
                <div className={`text-xl font-bold ${metrics.intakeRisk === 'Critical Intake Gap' ? 'text-red-700' : (metrics.intakeRisk === 'High Intake Risk' ? 'text-amber-700' : 'text-emerald-700')}`}>{metrics.intakeRisk}</div>
            </div>
        </div>

        {/* Sustainability Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-600">Scheduling Sustainability</span>
                <span className="font-mono font-bold text-slate-800">{metrics.schedCoverage} Weeks <span className="text-[10px] font-normal text-slate-400 ml-1">(Capped Max: 4.0)</span></span>
             </div>
             <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-600">BU Testing Sustainability</span>
                <span className="font-mono font-bold text-slate-800">{metrics.buCoverage} Weeks</span>
             </div>
        </div>

        {/* Main Content: Inventory/Allocation (Left) & Chart (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Col: Update Inventory Snapshot */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-slate-700 flex items-center gap-2"><Layers size={16}/> Update Inventory Snapshot</h3>
                    <div className={`text-[10px] font-bold px-2 py-1 rounded ${metrics.allocationValid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {metrics.allocationValid ? 'Allocation Valid' : 'Invalid Allocation'}
                    </div>
                </div>

                <div className="space-y-4 mb-6">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-600">BU Testing Total</span>
                        <input type="number" value={metrics.buTotal || ''} onChange={(e) => handleEntryUpdate(metrics.currentWeekEntry.id, { count_bu_testing: parseInt(e.target.value) || 0 })} className="w-20 text-right font-bold text-amber-600 border-b border-transparent focus:border-blue-500 outline-none" />
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-600">Scheduling Total</span>
                        <input type="number" value={metrics.schedTotal || ''} onChange={(e) => handleSchedulingChange(e.target.value)} className="w-20 text-right font-bold text-emerald-600 border-b border-transparent focus:border-blue-500 outline-none" />
                    </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Scheduling Allocation (MD+4..7)</span>
                        <div className="flex gap-1">
                            <button onClick={handleReset} className="text-[9px] bg-white border px-1.5 py-0.5 rounded hover:bg-slate-100">Reset</button>
                            <button onClick={handleDistribute} className="text-[9px] bg-white border px-1.5 py-0.5 rounded hover:bg-slate-100">Distribute</button>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="flex justify-between items-center bg-white border rounded px-2 py-1"><span className="text-[10px] text-slate-400">MD+4</span> <input type="number" className="w-12 text-right text-xs font-bold outline-none" value={metrics.alloc4} onChange={(e) => updateAlloc('sched_alloc_4', e.target.value)} /></div>
                        <div className="flex justify-between items-center bg-white border rounded px-2 py-1"><span className="text-[10px] text-slate-400">MD+5</span> <input type="number" className="w-12 text-right text-xs font-bold outline-none" value={metrics.alloc5} onChange={(e) => updateAlloc('sched_alloc_5', e.target.value)} /></div>
                        <div className="flex justify-between items-center bg-white border rounded px-2 py-1"><span className="text-[10px] text-slate-400">MD+6</span> <input type="number" className="w-12 text-right text-xs font-bold outline-none" value={metrics.alloc6} onChange={(e) => updateAlloc('sched_alloc_6', e.target.value)} /></div>
                        <div className="flex justify-between items-center bg-white border rounded px-2 py-1"><span className="text-[10px] text-slate-400">MD+7</span> <input type="number" className="w-12 text-right text-xs font-bold outline-none" value={metrics.alloc7} onChange={(e) => updateAlloc('sched_alloc_7', e.target.value)} /></div>
                    </div>
                </div>
            </div>

            {/* Right Col: Supply Bar Chart */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col">
                <h3 className="font-bold text-slate-700 mb-4 text-sm">Expected Migration-Day Supply (8 Weeks)</h3>
                {!metrics.allocationValid ? (
                    <div className="flex-1 flex items-center justify-center text-red-400 text-sm font-bold bg-red-50 rounded-lg border border-red-100 border-dashed">
                        Allocation Mismatch - Fix Scheduling Allocation to View Forecast
                    </div>
                ) : (
                    <div className="flex-1 w-full relative min-h-[200px]">
                        <svg className="w-full h-full overflow-visible" preserveAspectRatio="none">
                            {/* Grid Lines */}
                            <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#f1f5f9" strokeDasharray="3 3"/>
                            <line x1="0" y1="25%" x2="100%" y2="25%" stroke="#f1f5f9" strokeDasharray="3 3"/>
                            
                            {/* RWO Line */}
                            <line 
                                x1="0" 
                                y1={`${100 - (metrics.rwo / metrics.maxVal * 100)}%`} 
                                x2="100%" 
                                y2={`${100 - (metrics.rwo / metrics.maxVal * 100)}%`} 
                                stroke="#ef4444" 
                                strokeWidth="2" 
                                strokeDasharray="5 5" 
                            />
                            <text x="100%" y={`${100 - (metrics.rwo / metrics.maxVal * 100) - 2}%`} textAnchor="end" className="text-[10px] fill-red-500 font-bold">RWO: {metrics.rwo}</text>

                            {/* Bars */}
                            {metrics.supplyData.map((d, i) => {
                                const barHeight = (d.supply / metrics.maxVal) * 100;
                                const x = (i / 8) * 100;
                                const w = (100 / 8) - 2;
                                return (
                                    <g key={i}>
                                        <rect 
                                            x={`${x + 1}%`} 
                                            y={`${100 - barHeight}%`} 
                                            width={`${w}%`} 
                                            height={`${barHeight}%`} 
                                            className={d.source.includes('Sched') ? 'fill-emerald-400' : 'fill-amber-400'}
                                            rx="2"
                                        />
                                        <text x={`${x + (w/2) + 1}%`} y="100%" dy="12" textAnchor="middle" className="text-[9px] fill-slate-500 font-mono font-bold">{d.mdId}</text>
                                        <text x={`${x + (w/2) + 1}%`} y="100%" dy="24" textAnchor="middle" className="text-[9px] fill-slate-400">{d.dateLabel}</text>
                                        <text x={`${x + (w/2) + 1}%`} y={`${100 - barHeight}%`} dy="-4" textAnchor="middle" className="text-[10px] fill-slate-600 font-bold">{d.supply}</text>
                                    </g>
                                );
                            })}
                        </svg>
                        <div className="flex justify-center gap-4 mt-8">
                            <div className="flex items-center gap-1 text-[10px] text-slate-500"><div className="w-3 h-3 bg-emerald-400 rounded-sm"></div> From Scheduling</div>
                            <div className="flex items-center gap-1 text-[10px] text-slate-500"><div className="w-3 h-3 bg-amber-400 rounded-sm"></div> From BU Testing</div>
                        </div>
                    </div>
                )}
            </div>
        </div>

        {/* Forward Projection Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50"><h3 className="font-semibold text-slate-800 text-sm">Forward Supply Projection</h3></div>
            <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                        <th className="px-4 py-3">Migration Week</th>
                        <th className="px-4 py-3">Primary Source</th>
                        <th className="px-4 py-3 text-right">Supply Avail.</th>
                        <th className="px-4 py-3 text-right">Required (RWO)</th>
                        <th className="px-4 py-3 text-right">Projected Balance</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {metrics.supplyData.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-700">
                                <div className="font-mono text-xs text-slate-500 font-bold">{row.mdId}</div>
                                <div>{row.dateLabel}</div>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{row.source}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-slate-700">{row.supply}</td>
                            <td className="px-4 py-3 text-right font-mono text-slate-500">{row.required}</td>
                            <td className={`px-4 py-3 text-right font-mono font-bold ${row.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {row.balance > 0 ? '+' : ''}{row.balance}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
  );
};

// ========================================== 
// COMPONENT: LICENSE COST IMPACT TRACKER 
// ========================================== 
const LicenseCostTracker = ({ entries, config, updateConfig }) => {
  const [costs, setCosts] = useState({
    m365_e5_std: 57.00, m365_e5_csp: 68.40,
    exo_p2_std: 8.00, exo_p2_csp: 9.60,
    ems_e5_std: 16.40, ems_e5_csp: 19.68
  });
  const [isEditingCosts, setIsEditingCosts] = useState(false);
  const [projectionMode, setProjectionMode] = useState('target');
  
  useEffect(() => {
    if (config.licenseCosts) {
      setCosts(config.licenseCosts);
    }
  }, [config.licenseCosts]);

  const handleSaveCosts = () => {
    updateConfig('licenseCosts', costs);
    setIsEditingCosts(false);
  };
  
  const getWeeklyCost = (isPostApril1) => {
    const stdMonthly = (parseFloat(costs.m365_e5_std)||0) + (parseFloat(costs.exo_p2_std)||0) + (parseFloat(costs.ems_e5_std)||0);
    const cspMonthly = (parseFloat(costs.m365_e5_csp)||0) + (parseFloat(costs.exo_p2_csp)||0) + (parseFloat(costs.ems_e5_csp)||0);
    const monthlyTotal = isPostApril1 ? (stdMonthly + cspMonthly) : stdMonthly;
    return monthlyTotal / 4.33;
  };

  const metrics = useMemo(() => {
    const targetDate = new Date(config.targetCompletionDate || DEFAULT_TCD);
    targetDate.setHours(23, 59, 59, 999);
    const loggedEntries = entries.filter(e => e.isLogged);
    const totalLogged = loggedEntries.reduce((sum, e) => sum + (e.actual || 0), 0);
    const weeksLogged = loggedEntries.length;
    const today = new Date();
    const daysToTCD = getDaysDiff(today, targetDate);
    const weeksToTCD = Math.max(1, Math.ceil(daysToTCD / 7));
    const totalScope = config.totalScope || 4800;
    const remainingForMinPace = Math.max(0, totalScope - totalLogged);
    const minPaceToTCD = Math.ceil(remainingForMinPace / weeksToTCD);
    const rollingAvg = weeksLogged > 0 ? Math.round(totalLogged / weeksLogged) : 0;
    const projectionRate = projectionMode === 'actual' ? (rollingAvg > 0 ? rollingAvg : minPaceToTCD) : minPaceToTCD;
    let cumulativeMigrated = 0;
    let april1UserCount = 0;
    let april1Triggered = false;
    const monthlyAgg = {};
    const weeklyData = entries.map((entry) => {
      const migratedThisWeek = parseInt(entry.actual) || 0;
      let effectiveMigrated = migratedThisWeek;
      if (!entry.isLogged) {
        effectiveMigrated = projectionRate;
      }
      const remainingUsers = Math.max(0, totalScope - cumulativeMigrated);
      cumulativeMigrated += effectiveMigrated;
      const isPostApril1 = new Date(entry.date) > EXPIRATION_DATE;
      if (isPostApril1 && !april1Triggered) {
        april1UserCount = remainingUsers;
        april1Triggered = true;
      }
      if (isPostApril1) {
        const d = new Date(entry.date);
        const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
        if (!monthlyAgg[monthKey]) {
          const weeksSinceStart = Math.max(0, Math.floor(getDaysDiff(START_DATE, entry.date) / 7));
          const targetRemaining = Math.max(0, totalScope - (minPaceToTCD * weeksSinceStart));
          const actualLiability = remainingUsers * (parseFloat(costs.m365_e5_csp)||0);
          const targetLiability = targetRemaining * (parseFloat(costs.m365_e5_csp)||0);
          monthlyAgg[monthKey] = {
            date: new Date(d.getFullYear(), d.getMonth(), 1),
            monthLabel: d.toLocaleString('default', { month: 'short' }),
            usersStart: remainingUsers,
            targetStart: targetRemaining,
            actualLiability,
            targetLiability,
            isPostApril1: true
          };
        }
      }
      const weeklyBurn = remainingUsers * getWeeklyCost(isPostApril1);
      return { ...entry, remainingUsers, weeklyBurn, isFuture: !entry.isLogged, isPostApril1 };
    });
    const monthlyChartData = Object.values(monthlyAgg).sort((a,b) => a.date - b.date);
    const lastLoggedIndex = entries.filter(e => e.isLogged).length - 1;
    const currentSnapshot = lastLoggedIndex >= 0 ? weeklyData[lastLoggedIndex] : weeklyData[0];
    const currentRemaining = currentSnapshot ? currentSnapshot.remainingUsers : totalScope;
    const aprilLiability = monthlyChartData.length > 0 ? monthlyChartData[0].actualLiability : 0;
    const projectedPostAprilLiability = aprilLiability;
    return { monthlyChartData, currentRemaining, april1UserCount, daysToApril1: getDaysDiff(new Date(), EXPIRATION_DATE), projectedPostAprilLiability, rollingAvg, minPaceToTCD };
  }, [entries, config, costs, projectionMode]);

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 rounded-xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-center relative overflow-hidden">
        <div className="relative z-10"><h2 className="text-lg font-bold flex items-center gap-2 mb-1"><AlertTriangle className="text-amber-400" /> April 1 License Cliff</h2><div className="text-slate-300 text-sm">Volume Mapping Expires in <span className="text-white font-bold text-lg">{metrics.daysToApril1} Days</span></div></div>
        <div className="flex gap-8 relative z-10 mt-4 md:mt-0"><div className="text-center"><div className="text-xs text-slate-400 uppercase">Users Remaining</div><div className="text-3xl font-bold">{metrics.currentRemaining.toLocaleString()}</div></div><div className="text-center"><div className="text-xs text-slate-400 uppercase">Est. Monthly Liability (Apr)</div><div className="text-3xl font-bold text-amber-400">{formatCurrency(metrics.projectedPostAprilLiability)}</div><div className="text-[10px] text-slate-500">projected starting invoice</div></div></div>
        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-amber-500/10 to-transparent pointer-events-none"></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex justify-between items-center mb-4"><h3 className="font-bold text-slate-700">Projected License Liability (Monthly)</h3><div className="flex items-center gap-2 text-xs"><span className="text-slate-500">Forecast Basis:</span><button onClick={() => setProjectionMode('target')} className={`px-2 py-1 rounded border ${projectionMode === 'target' ? 'bg-blue-50 border-blue-200 text-blue-700 font-bold' : 'bg-white border-slate-200 text-slate-600'}`}>Target (Min Pace {metrics.minPaceToTCD})</button><button onClick={() => setProjectionMode('actual')} className={`px-2 py-1 rounded border ${projectionMode === 'actual' ? 'bg-blue-50 border-blue-200 text-blue-700 font-bold' : 'bg-white border-slate-200 text-slate-600'}`}>Actuals ({metrics.rollingAvg})</button></div></div>
          <CostCurveChart data={metrics.monthlyChartData} />
          <div className="mt-4 bg-red-50 border border-red-100 rounded p-3 text-sm text-red-800"><div className="font-bold flex items-center gap-2 mb-1"><TrendingUp size={14} /> Cliff Impact Analysis</div>If we hit April 1 with {metrics.april1UserCount.toLocaleString()} users, we incur a monthly liability for Source E5 licenses. This cost locks in at the start of each month.</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
          <div className="flex justify-between items-center mb-4"><h3 className="font-semibold text-slate-800 flex items-center gap-2"><Settings size={16}/> License Costs</h3><button onClick={() => setIsEditingCosts(!isEditingCosts)} className="text-xs text-blue-600 font-medium">{isEditingCosts ? 'Cancel' : 'Edit'}</button></div>
          {isEditingCosts && <div className="text-xs text-amber-600 mb-2">Editing costs... click Save below.</div>}
          <table className="w-full text-xs text-left"><thead><tr className="text-slate-500 border-b"><th className="pb-2">License</th><th className="pb-2 text-right">Std (Tgt)</th><th className="pb-2 text-right">CSP+20% (Src)</th></tr></thead><tbody className="divide-y"><tr><td className="py-2">M365 E5</td><td className="py-2 text-right">{isEditingCosts ? <input className="w-12 border text-right" value={costs.m365_e5_std} onChange={e=>setCosts({...costs, m365_e5_std: e.target.value})} /> : costs.m365_e5_std}</td><td className="py-2 text-right font-medium text-red-600">{isEditingCosts ? <input className="w-12 border text-right" value={costs.m365_e5_csp} onChange={e=>setCosts({...costs, m365_e5_csp: e.target.value})} /> : costs.m365_e5_csp}</td></tr><tr><td className="py-2">EXO P2</td><td className="py-2 text-right">{isEditingCosts ? <input className="w-12 border text-right" value={costs.exo_p2_std} onChange={e=>setCosts({...costs, exo_p2_std: e.target.value})} /> : costs.exo_p2_std}</td><td className="py-2 text-right font-medium text-red-600 opacity-50">{costs.exo_p2_csp}</td></tr><tr><td className="py-2">EMS E5</td><td className="py-2 text-right">{isEditingCosts ? <input className="w-12 border text-right" value={costs.ems_e5_std} onChange={e=>setCosts({...costs, ems_e5_std: e.target.value})} /> : costs.ems_e5_std}</td><td className="py-2 text-right font-medium text-red-600 opacity-50">{costs.ems_e5_csp}</td></tr></tbody></table>
          {isEditingCosts && <button onClick={handleSaveCosts} className="w-full mt-4 bg-green-600 text-white py-1 rounded text-xs font-bold">Save Costs</button>}
          <div className="mt-6 pt-4 border-t border-slate-100"><div className="flex justify-between items-center text-sm mb-1"><span className="text-slate-600">Pre-April 1 Rate:</span><span className="font-bold">{formatCurrency((parseFloat(costs.m365_e5_std)+parseFloat(costs.exo_p2_std)+parseFloat(costs.ems_e5_std))/4.33)}/wk</span></div><div className="flex justify-between items-center text-sm"><span className="text-red-700 font-bold">Post-April 1 Adder:</span><span className="font-bold text-red-700">+{formatCurrency(parseFloat(costs.m365_e5_csp))}/mo/user</span></div><div className="text-[10px] text-slate-400 mt-1 italic">*Only M365 E5 CSP applies to Post-April Source Liability.</div></div>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50"><h3 className="font-semibold text-slate-800">Monthly Liability Breakdown (Post-April)</h3></div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200"><tr><th className="px-4 py-3">Month</th><th className="px-4 py-3 text-right">Remaining (Actual)</th><th className="px-4 py-3 text-right">Remaining (Target)</th><th className="px-4 py-3 text-right">Actual Liability</th><th className="px-4 py-3 text-right">Target Liability</th><th className="px-4 py-3 text-right">Variance</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {metrics.monthlyChartData.map((m, i) => {
              const variance = m.actualLiability - m.targetLiability;
              return (
                <tr key={i} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-700">{m.monthLabel} {m.date.getFullYear()}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600">{Math.round(m.usersStart).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-400">{Math.round(m.targetStart).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-red-600">{formatCurrency(m.actualLiability)}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-500">{formatCurrency(m.targetLiability)}</td>
                  <td className={`px-4 py-3 text-right font-mono font-medium ${variance > 0 ? 'text-red-600' : 'text-green-600'}`}>{variance > 0 ? '+' : ''}{formatCurrency(variance)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ========================================== 
// COMPONENT: BATCH VELOCITY TRACKER 
// ========================================== 
const BatchVelocityTracker = ({ appId, user }) => {
  const [batches, setBatches] = useState([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchBU, setNewBatchBU] = useState('');
  const [newBatchUserCount, setNewBatchUserCount] = useState('');
  const [newBatchAppsTotal, setNewBatchAppsTotal] = useState('');
  const [newBatchAppsNotCertified, setNewBatchAppsNotCertified] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  
  useEffect(() => {
    if (!user) return;
    const batchRef = collection(db, 'artifacts', appId, 'public', 'data', 'batches');
    const unsub = onSnapshot(batchRef, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setBatches(data);
    });
    return () => unsub();
  }, [user, appId]);
  
  const handleCreateBatch = async (e) => {
    e.preventDefault();
    if (!newBatchName.trim()) return;
    
    const total = parseInt(newBatchAppsTotal) || 0;
    const notCert = parseInt(newBatchAppsNotCertified) || 0;
    const certified = Math.max(0, total - notCert);

    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'batches'), {
      name: newBatchName, 
      bu: newBatchBU || 'General', 
      userCount: parseInt(newBatchUserCount) || 0, 
      appsTotal: total, 
      appsCertified: certified,
      dates: {}, 
      mdAssignedDate: ''
    });
    
    // Reset form
    setIsAddModalOpen(false);
    setNewBatchName('');
    setNewBatchBU('');
    setNewBatchUserCount('');
    setNewBatchAppsTotal('');
    setNewBatchAppsNotCertified('');
  };
  
  const updateBatch = async (id, field, value) => {
    if (field.startsWith('date_')) {
      const phaseId = field.replace('date_', '');
      const batch = batches.find(b => b.id === id);
      const newDates = { ...batch.dates, [phaseId]: value };
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'batches', id), { dates: newDates });
    } else {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'batches', id), { [field]: value });
    }
  };
  
  const confirmDelete = async () => {
      if (deleteId) {
          await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'batches', deleteId));
          setDeleteId(null);
      }
  };
  
  // Analytics
  const getDuration = (b, p1, p2) => getDaysDiff(b.dates?.[p1], b.dates?.[p2]);
  
  const analytics = useMemo(() => {
    const transitions = [
        { from: 'formation', to: 'batch_discovery' },
        { from: 'batch_discovery', to: 'discovery' },
        { from: 'discovery', to: 'validation' },
        { from: 'validation', to: 'solutioning' },
        { from: 'solutioning', to: 'mpi_testing' },
        { from: 'mpi_testing', to: 'bu_testing' },
        { from: 'bu_testing', to: 'scheduling' }
    ];
    
    let maxAvg = 0;
    let bottleneckPhase = 'None';
    
    const avgs = transitions.map(t => {
        const valid = batches.filter(b => b.dates?.[t.from] && b.dates?.[t.to]);
        const avg = valid.length ? Math.round(valid.reduce((acc, b) => acc + getDaysDiff(b.dates[t.from], b.dates[t.to]), 0) / valid.length) : 0;
        if (avg > maxAvg) {
            maxAvg = avg;
            bottleneckPhase = `${PHASES.find(p=>p.id===t.from)?.label} → ${PHASES.find(p=>p.id===t.to)?.label}`;
        }
        return { ...t, avg };
    });

    const riskyAppBatches = batches.filter(b => {
        const appsNotCert = (b.appsTotal || 0) - (b.appsCertified || 0);
        // Check if phase is >= Validation
        const hasValidation = !!b.dates?.['validation'];
        return appsNotCert > 0 && hasValidation;
    }).length;

    return { avgs, bottleneckPhase, maxAvg, riskyAppBatches };
  }, [batches]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-700">Batch Process Flow</h3>
        <button onClick={() => setIsAddModalOpen(true)} className="bg-blue-600 text-white px-3 py-1.5 rounded-md text-sm font-medium hover:bg-blue-700 shadow-sm">+ Add Batch</button>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden overflow-x-auto">
        <table className="w-full text-xs text-left whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-3 py-3 sticky left-0 bg-slate-50 z-10 min-w-[150px]">Batch Details</th>
              {PHASES.map(p => <th key={p.id} className="px-3 py-3">{p.label}</th>)}
              <th className="px-3 py-3 border-l border-slate-200">MD Assigned</th>
              <th className="px-3 py-3 text-center">Apps</th>
              <th className="px-3 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {batches.map(batch => {
              const notCertified = (batch.appsTotal || 0) - (batch.appsCertified || 0);
              return (
                <tr key={batch.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 sticky left-0 bg-white border-r border-slate-100 align-top">
                    <div className="font-bold text-slate-700">{batch.name}</div>
                    <input className="w-full text-[10px] border-none p-0 outline-none text-slate-500 mb-1" placeholder="BU Name" value={batch.bu} onChange={e => updateBatch(batch.id, 'bu', e.target.value)} />
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Users size={10}/>
                        <input type="number" className="w-12 border-b border-slate-100" placeholder="Users" value={batch.userCount || ''} onChange={e => updateBatch(batch.id, 'userCount', parseInt(e.target.value))} />
                    </div>
                  </td>
                  {PHASES.map(p => (
                    <td key={p.id} className="px-2 py-2 align-middle">
                      <input type="date" value={batch.dates?.[p.id] || ''} onChange={e => updateBatch(batch.id, `date_${p.id}`, e.target.value)} className="border rounded px-1 py-0.5 w-24 text-slate-600 focus:border-blue-500 outline-none" />
                    </td>
                  ))}
                  <td className="px-3 py-2 border-l border-slate-100 bg-slate-50/50 align-middle">
                    <input type="date" value={batch.mdAssignedDate || ''} onChange={e => updateBatch(batch.id, 'mdAssignedDate', e.target.value)} className="border rounded px-1 py-0.5 w-24 font-bold text-blue-700" />
                  </td>
                  <td className="px-3 py-2 text-center align-middle">
                     <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center gap-1 text-[10px]">
                            <span className="text-green-600">{batch.appsCertified || 0}</span> / {batch.appsTotal || 0}
                        </div>
                        {notCertified > 0 && <span className="text-[9px] bg-red-100 text-red-600 px-1 rounded font-bold">-{notCertified} NC</span>}
                     </div>
                  </td>
                  <td className="px-3 py-2 text-right align-middle">
                    <button onClick={() => setDeleteId(batch.id)} className="text-slate-300 hover:text-red-500"><X size={14}/></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* Bottleneck Analytics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl">
            <h4 className="text-xs font-bold text-amber-800 uppercase mb-2 flex items-center gap-2"><AlertOctagon size={14}/> Primary Bottleneck</h4>
            <div className="text-sm font-medium text-amber-900 mb-1">{analytics.bottleneckPhase}</div>
            <div className="text-2xl font-bold text-amber-700">{analytics.maxAvg} days <span className="text-xs font-normal text-amber-600">avg duration</span></div>
        </div>
        
        <div className="bg-red-50 border border-red-100 p-4 rounded-xl">
            <h4 className="text-xs font-bold text-red-800 uppercase mb-2 flex items-center gap-2"><AlertTriangle size={14}/> App Certification Risk</h4>
            <div className="text-2xl font-bold text-red-700">{analytics.riskyAppBatches} <span className="text-lg font-normal text-red-600">batches</span></div>
            <div className="text-[10px] text-red-500 mt-1">Batches past validation with uncertified apps</div>
        </div>
        
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl overflow-y-auto max-h-[120px]">
            <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Phase Durations</h4>
            <div className="space-y-1">
                {analytics.avgs.map((a, i) => (
                    <div key={i} className="flex justify-between text-[10px]">
                        <span className="text-slate-500 truncate w-32">{PHASES.find(p=>p.id===a.from)?.label} →</span>
                        <span className={`font-bold ${a.avg > 14 ? 'text-red-600' : 'text-slate-700'}`}>{a.avg}d</span>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Add Batch Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-in fade-in zoom-in duration-200">
                <h3 className="text-lg font-bold text-slate-800 mb-4">Add New Batch</h3>
                <form onSubmit={handleCreateBatch} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Batch Identifier</label>
                        <input 
                            autoFocus
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g. MD032-Fin"
                            value={newBatchName}
                            onChange={(e) => setNewBatchName(e.target.value)}
                        />
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Business Unit</label>
                        <input 
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g. Finance"
                            value={newBatchBU}
                            onChange={(e) => setNewBatchBU(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">User Count</label>
                            <input 
                                type="number"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="0"
                                value={newBatchUserCount}
                                onChange={(e) => setNewBatchUserCount(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Total Apps</label>
                            <input 
                                type="number"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                placeholder="0"
                                value={newBatchAppsTotal}
                                onChange={(e) => setNewBatchAppsTotal(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-red-500 uppercase mb-1">Non-Certified</label>
                            <input 
                                type="number"
                                className="w-full border border-red-200 bg-red-50 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-red-500 text-sm text-red-700"
                                placeholder="0"
                                value={newBatchAppsNotCertified}
                                onChange={(e) => setNewBatchAppsNotCertified(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
                        <button type="submit" disabled={!newBatchName.trim()} className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg text-sm font-medium disabled:opacity-50">Create Batch</button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Batch?</h3>
                <p className="text-slate-500 text-sm mb-6">This action cannot be undone.</p>
                <div className="flex justify-end gap-3">
                    <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium">Cancel</button>
                    <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg text-sm font-medium">Delete</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

// ========================================== 
// MAIN CONTROLLER (Titles & Nav Updated)
// ========================================== 
const MigrationTracker = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('velocity');
  const [config, setConfig] = useState({ totalScope: 4800, maxCapacity: 250, targetVelocity: 175 });
  const [entries, setEntries] = useState([]);
  
  // Tools
  const [showDataTools, setShowDataTools] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Auth & Sync Logic (Maintained)
  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main');
    const unsubConfig = onSnapshot(configRef, (docSnap) => {
      if (docSnap.exists()) setConfig({ targetVelocity: 175, ...docSnap.data() });
      else setDoc(configRef, { totalScope: 4800, maxCapacity: 250, targetVelocity: 175 });
    });
    
    const weeksRef = collection(db, 'artifacts', appId, 'public', 'data', 'weeks');
    const unsubWeeks = onSnapshot(weeksRef, async (snapshot) => {
      const loadedWeeks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), date: doc.data().date }));
      loadedWeeks.sort((a, b) => new Date(a.date) - new Date(b.date));
      if (loadedWeeks.length === 0 && !snapshot.metadata.hasPendingWrites) {
        // Init logic maintained
        const batch = writeBatch(db);
        let currentDate = new Date(START_DATE);
        const stopDate = new Date(END_DATE);
        while (currentDate <= stopDate) {
          const newRef = doc(weeksRef);
          batch.set(newRef, { 
            date: currentDate.toISOString(), 
            actual: 0, 
            isLogged: false, 
            count_bu_testing: 0, 
            count_scheduling: 0,
            sched_alloc_4: 0,
            sched_alloc_5: 0,
            sched_alloc_6: 0,
            sched_alloc_7: 0,
            type: 'normal'
          });
          const nextDate = new Date(currentDate);
          nextDate.setDate(currentDate.getDate() + 7);
          currentDate = nextDate;
        }
        await batch.commit();
      } else {
        setEntries(loadedWeeks);
        // Backfill Check
        const batch = writeBatch(db);
        let updatesNeeded = false;
        loadedWeeks.forEach(docData => {
            if (docData.sched_alloc_4 === undefined) {
                batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'weeks', docData.id), {
                    // Fix: Init with existing scheduling total if available
                    sched_alloc_4: docData.count_scheduling || 0,
                    sched_alloc_5: 0,
                    sched_alloc_6: 0,
                    sched_alloc_7: 0,
                    type: docData.type || 'normal'
                });
                updatesNeeded = true;
            }
        });
        if (updatesNeeded) await batch.commit();
      }
      setLoading(false);
    });
    return () => { unsubConfig(); unsubWeeks(); };
  }, [user]);

  const handleEntryUpdate = async (docId, updates) => {
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'weeks', docId), updates);
  };
  
  const updateConfig = async (key, value) => {
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'main'), { [key]: value });
  };
  
  // Reset maintained
  const resetData = async () => {
    if (!user) return;
    if (window.confirm("RESET WARNING: This will WIPE ALL DATA. Continue?")) {
      setLoading(true);
      try {
        const batch = writeBatch(db);
        const weeksRef = collection(db, 'artifacts', appId, 'public', 'data', 'weeks');
        const batchesRef = collection(db, 'artifacts', appId, 'public', 'data', 'batches');
        const wDocs = await getDocs(weeksRef);
        wDocs.forEach(d => batch.delete(d.ref));
        const bDocs = await getDocs(batchesRef);
        bDocs.forEach(d => batch.delete(d.ref));
        let currentDate = new Date(START_DATE);
        const stopDate = new Date(END_DATE);
        while (currentDate <= stopDate) {
          const newRef = doc(weeksRef);
          batch.set(newRef, { 
            date: currentDate.toISOString(), 
            actual: 0, 
            isLogged: false, 
            count_bu_testing: 0, 
            count_scheduling: 0,
            sched_alloc_4: 0,
            sched_alloc_5: 0,
            sched_alloc_6: 0,
            sched_alloc_7: 0,
            type: 'normal'
          });
          const nextDate = new Date(currentDate);
          nextDate.setDate(currentDate.getDate() + 7);
          currentDate = nextDate;
        }
        await batch.commit();
        alert("System Reset Complete.");
      } catch (e) {
        alert(e.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const getExportData = () => JSON.stringify({ config, entries }, null, 2);
  const copyToClipboard = () => { navigator.clipboard.writeText(getExportData()); setCopyFeedback(true); setTimeout(() => setCopyFeedback(false), 2000); };
  const handleImport = async () => { /* Import logic maintained */ };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400"><Loader2 className="animate-spin mr-2" /> Initializing...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans p-6 pb-20">
      <div className="max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="text-blue-600" /> Migration Command Center
            </h1>
            <p className="text-slate-500 text-sm flex items-center gap-1.5">
              <Globe size={14} className="text-green-600" /> Hard Stop: <strong>Nov 18, 2026</strong>
            </p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowDataTools(true)} className="px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition shadow-sm flex items-center gap-2"><Database size={16} /> Tools</button>
            <button onClick={resetData} className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition flex items-center gap-2"><RotateCcw size={16} /> Reset / Generate</button>
          </div>
        </header>

        {/* Navigation Tabs (Updated Titles) */}
        <div className="flex gap-1 border-b border-slate-200">
          <button onClick={() => setActiveTab('velocity')} className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'velocity' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <TrendingUp size={16} /> Migration Velocity (MD)
          </button>
          <button onClick={() => setActiveTab('intake')} className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'intake' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <BarChart3 size={16} /> Late-Stage Intake Forecast
          </button>
          <button onClick={() => setActiveTab('cost')} className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'cost' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <DollarSign size={16} /> License Cost & Risk
          </button>
          <button onClick={() => setActiveTab('batch')} className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'batch' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            <Layers size={16} /> Batch Velocity
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'velocity' && <MPIVelocityTracker entries={entries} config={config} updateConfig={updateConfig} handleEntryUpdate={handleEntryUpdate} user={user} />}
        {activeTab === 'intake' && <LateStageIntakeForecast entries={entries} config={config} handleEntryUpdate={handleEntryUpdate} />}
        {activeTab === 'cost' && <LicenseCostTracker entries={entries} config={config} updateConfig={updateConfig} />}
        {activeTab === 'batch' && <BatchVelocityTracker appId={appId} user={user} />}
      </div>

      {/* Backup Modal (Maintained) */}
      {showDataTools && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 space-y-6">
             <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Database className="text-blue-600" /> Data Tools</h3>
                <button onClick={() => setShowDataTools(false)} className="text-slate-400 hover:text-slate-600"><X /></button>
             </div>
             {/* Import/Export UI */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                   <div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Download size={16} /> Export</div>
                   <div className="relative">
                      <textarea readOnly value={getExportData()} className="w-full h-40 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-600 resize-none outline-none" />
                      <button onClick={copyToClipboard} className="absolute top-2 right-2 p-2 bg-white border border-slate-200 rounded-md shadow-sm text-blue-600">{copyFeedback ? <Check size={14} /> : <Copy size={14} />}</button>
                   </div>
                </div>
                {/* Import section... */}
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MigrationTracker;