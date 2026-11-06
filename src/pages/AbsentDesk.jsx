import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import { Button, DataTable } from '../components/ui';
import {
  Users,
  AlertTriangle,
  UserCheck,
  Phone,
  MessageSquare,
  ShieldCheck,
  MapPin,
  RefreshCw,
  Send,
  Clock,
  ArrowRight,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export default function AbsentDesk({ onNavigate }) {
  const { showToast } = useToast();
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [data, setData] = useState({
    totalShortfalls: 0,
    availableBenchCount: 0,
    shortfalls: [],
    recentReplacements: [],
  });
  const [loading, setLoading] = useState(false);
  const [deployingId, setDeployingId] = useState(null);

  const fetchAbsentDesk = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/workforce/absent-desk?date=${date}`);
      setData(res.data);
    } catch (err) {
      console.error('Failed to load absent desk', err);
      showToast({ title: 'Fetch Error', message: 'Could not load absent workforce shortfalls.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAbsentDesk();
  }, [date]);

  const handleDeployReplacement = async (shortfall, benchWorker) => {
    try {
      setDeployingId(benchWorker.workerId);
      const payload = {
        siteId: shortfall.siteId,
        absentWorkerId: shortfall.absentWorkerId,
        replacementWorkerId: benchWorker.workerId,
        shift: shortfall.shift,
        date,
        reason: `Emergency replacement for ${shortfall.absentWorkerName} (${shortfall.skillCategory}) at ${shortfall.siteName}`,
      };

      const res = await api.post('/workforce/absent-desk/deploy-replacement', payload);
      showToast({
        title: 'Replacement Deployed',
        message: res.data.message || 'Worker successfully deployed to site!',
        type: 'success',
      });
      fetchAbsentDesk();
    } catch (err) {
      console.error('Deployment failed', err);
      showToast({
        title: 'Deployment Failed',
        message: err.response?.data?.error || 'Could not deploy replacement worker.',
        type: 'error',
      });
    } finally {
      setDeployingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-6xl mx-auto">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-1">
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
            Absent-Today Emergency Response Desk
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Shopfloor Shortfall & Bench Dispatch
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time absent worker shortfalls matched instantly with ready bench workers by trade & KYC
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3.5 py-2 border border-slate-200 bg-white/90 rounded-full text-xs font-bold text-slate-800 shadow-xs focus:outline-none"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAbsentDesk}
            disabled={loading}
            className="!rounded-full !p-2.5"
            title="Refresh shortfalls"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-2xl border border-rose-200 bg-rose-50/50">
          <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
            Unfilled Shortfalls
          </div>
          <div className="text-2xl font-black font-mono text-rose-900 mt-1">
            {data.totalShortfalls} Workers Absent
          </div>
          <div className="text-[11px] text-rose-600 mt-0.5">Production risk at factory lines</div>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50">
          <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
            Available on Bench
          </div>
          <div className="text-2xl font-black font-mono text-emerald-900 mt-1">
            {data.availableBenchCount} Ready
          </div>
          <div className="text-[11px] text-emerald-600 mt-0.5">Verified & awaiting assignment</div>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-slate-200 bg-white/70">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Today's Replacements
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-1">
            {data.recentReplacements.length} Dispatched
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Logged in audit register</div>
        </div>
      </div>

      {/* Main Section: Shortfall Cards with Matching Bench Candidates */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          Active Absent Workers & Recommended Bench Matches
        </h2>

        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
            Scanning absent records and calculating candidate match scores...
          </div>
        ) : data.shortfalls.length === 0 ? (
          <div className="glass-card p-12 rounded-3xl text-center border border-emerald-200 bg-emerald-50/30">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-emerald-900">Zero Shortfalls Today!</h3>
            <p className="text-xs text-emerald-700 mt-1">
              All deployed workers are present on site or all emergency replacements have been filled.
            </p>
          </div>
        ) : (
          data.shortfalls.map((s) => (
            <div
              key={s.absentAttendanceId}
              className="bg-white p-5 rounded-[20px] border border-rose-200/90 shadow-sm space-y-4"
            >
              {/* Shortfall Header Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-600 text-white font-extrabold flex items-center justify-center font-mono text-xs shadow-xs">
                    {s.absentWorkerName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{s.absentWorkerName}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                        ABSENT TODAY
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-medium mt-0.5">
                      Required Trade: <strong className="text-[var(--color-primary)]">{s.skillCategory}</strong> • Shift: {s.shift}
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-xs font-bold text-slate-800">{s.siteName}</div>
                  <div className="text-[11px] text-slate-400 font-semibold">{s.clientName}</div>
                </div>
              </div>

              {/* Matching Bench Candidates */}
              <div>
                <div className="text-xs font-bold text-slate-700 mb-2.5 flex items-center justify-between">
                  <span>Top Ranked Bench Replacements ({s.matchingBenchCount} available):</span>
                  <span className="text-[11px] text-slate-400 font-normal">Sorted by Skill Match & KYC</span>
                </div>

                {s.topMatches.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-xs text-center">
                    No available bench workers matching this trade. Contact recruitment team.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {s.topMatches.map((bench) => (
                      <div
                        key={bench.workerId}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-[var(--color-primary)] hover:shadow-xs transition-all flex flex-col justify-between space-y-2.5"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-bold text-xs text-slate-900">{bench.name}</div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {bench.workerCode} • {bench.skillCategory}
                            </div>
                          </div>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full font-mono ${
                              bench.matchScore >= 80
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {bench.matchScore}% Match
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[10px] text-slate-500 font-medium">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" />
                            {bench.hasAadhaar ? 'Aadhaar Verified' : 'Docs Pending'}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            ~{bench.distanceKm} km
                          </span>
                        </div>

                        {/* Fast Actions: Call, WhatsApp, 1-Tap Deploy */}
                        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/80">
                          <a
                            href={bench.callLink}
                            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-all cursor-pointer flex items-center justify-center"
                            title="Call Worker"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          </a>

                          <a
                            href={bench.whatsappLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-all cursor-pointer flex items-center justify-center"
                            title="Send WhatsApp Message"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-sky-600" />
                          </a>

                          <Button
                            onClick={() => handleDeployReplacement(s, bench)}
                            disabled={deployingId === bench.workerId}
                            size="sm"
                            className="flex-1 !py-1.5 !px-3 bg-[var(--color-primary)] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 shadow-xs cursor-pointer disabled:opacity-50"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{deployingId === bench.workerId ? 'Deploying...' : '1-Tap Deploy'}</span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Replacement Audit Log */}
      {data.recentReplacements.length > 0 && (
        <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            Recent Emergency Replacement Audit Log
          </h3>

          <DataTable
            keyField="id"
            data={data.recentReplacements}
            columns={[
              {
                key: 'time',
                header: 'Time',
                render: (time) => <span className="font-mono text-slate-500 text-xs">{time}</span>,
              },
              {
                key: 'siteName',
                header: 'Factory Site',
                render: (site) => <span className="font-bold text-slate-900 text-xs">{site}</span>,
              },
              {
                key: 'absentWorkerName',
                header: 'Absent Worker',
                render: (name) => <span className="text-rose-700 font-semibold text-xs">{name}</span>,
              },
              {
                key: 'replacementWorkerName',
                header: 'Replacement Worker',
                render: (name) => <span className="text-emerald-700 font-semibold text-xs">{name}</span>,
              },
              {
                key: 'shift',
                header: 'Shift',
                render: (shift) => <span className="text-slate-700 text-xs">{shift}</span>,
              },
              {
                key: 'reason',
                header: 'Reason',
                render: (reason) => (
                  <span className="text-slate-500 text-[11px] truncate block max-w-xs" title={reason}>
                    {reason}
                  </span>
                ),
              },
            ]}
            renderCard={(r) => (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{r.siteName}</span>
                  <span className="font-mono text-slate-500 text-[11px]">{r.time}</span>
                </div>
                <div className="text-[11px] text-slate-600">
                  <span className="text-rose-700 font-semibold">{r.absentWorkerName}</span>
                  {' → '}
                  <span className="text-emerald-700 font-semibold">{r.replacementWorkerName}</span>
                  <span className="ml-2 font-mono text-slate-400">({r.shift})</span>
                </div>
                {r.reason && (
                  <div className="text-slate-500 text-[11px] truncate" title={r.reason}>
                    {r.reason}
                  </div>
                )}
              </div>
            )}
            pageSize={10}
          />
        </div>
      )}
    </div>
  );
}
