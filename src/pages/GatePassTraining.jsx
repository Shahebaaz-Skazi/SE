import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, Modal, SectionHeader, formatDate } from '../components/UI/index.jsx';
import { DataTable, FormField } from '../components/ui';
import { useToast } from '../context/ToastContext.jsx';
import { Shield, AlertTriangle, CheckCircle2, Award, Check, AlertCircle, Building2 } from 'lucide-react';

export default function GatePassTraining() {
  const { showToast } = useToast();
  const [compliances, setCompliances] = useState([]);
  const [filterSite, setFilterSite] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Clearance Check Modal
  const [isCheckerOpen, setIsCheckerOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState('w-1');
  const [selectedSiteId, setSelectedSiteId] = useState('site-1');
  const [clearanceResult, setClearanceResult] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetchCompliance();
  }, []);

  const fetchCompliance = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/compliance/gate-passes');
      setCompliances(res.data || []);
    } catch (err) {
      console.error('Failed to load gate pass compliance records', err);
      setError('Failed to load gate pass compliance records. Please check connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckClearance = async () => {
    try {
      setChecking(true);
      const res = await api.post('/compliance/check-clearance', {
        workerId: selectedWorkerId,
        siteId: selectedSiteId,
      });
      setClearanceResult(res.data);
      showToast('Clearance evaluated successfully.', 'info');
    } catch (err) {
      showToast('Failed to evaluate deployment clearance', 'error');
    } finally {
      setChecking(false);
    }
  };

  const filtered = compliances.filter(c => filterSite === 'ALL' || c.siteId === filterSite);

  const expiredCount = compliances.filter(c => c.gatePassStatus === 'EXPIRED').length;
  const activeCount = compliances.filter(c => c.gatePassStatus === 'ACTIVE').length;
  const medicalDoneCount = compliances.filter(c => c.medicalFitnessCertified).length;

  const columns = [
    {
      key: 'workerName',
      header: 'Worker Name',
      render: (name, row) => (
        <div>
          <div className="font-bold text-slate-900 truncate" title={name}>{name}</div>
          <div className="text-[10px] text-slate-400 font-mono">ID: {row.workerId}</div>
        </div>
      )
    },
    {
      key: 'siteName',
      header: 'Client / Site',
      render: (site) => (
        <span className="text-slate-700 truncate block font-medium" title={site}>
          {site}
        </span>
      )
    },
    {
      key: 'gatePassNo',
      header: 'Gate Pass & Validity',
      render: (passNo, row) => (
        <div className="space-y-0.5">
          <div className="font-mono font-bold text-slate-800">{passNo}</div>
          <div className="text-[10px] text-slate-500 font-mono">Exp: {formatDate(row.gatePassExpiryDate)}</div>
        </div>
      )
    },
    {
      key: 'safetyInductionCompleted',
      header: 'Safety Induction',
      render: (done, row) => (
        <span className={`inline-flex items-center gap-1 font-semibold ${done ? 'text-emerald-700' : 'text-rose-700'}`}>
          {done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
          {done ? formatDate(row.safetyInductionDate) : 'Missing Induction'}
        </span>
      )
    },
    {
      key: 'medicalFitnessCertified',
      header: 'Medical Fitness',
      render: (fit) => (
        <span className={`inline-flex items-center gap-1 font-semibold ${fit ? 'text-emerald-700' : 'text-rose-700'}`}>
          {fit ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
          {fit ? 'Certified Fit' : 'Certificate Due'}
        </span>
      )
    },
    {
      key: 'esicPehchanCardNo',
      header: 'ESIC Pehchan Card',
      render: (pehchan) => <span className="font-mono text-slate-700 text-xs">{pehchan || 'Pending Generation'}</span>
    },
    {
      key: 'specialCertifications',
      header: 'Special Certifications',
      render: (certs) => (
        certs && certs.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {certs.map((c, idx) => (
              <span key={idx} className="bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded text-[10px] font-bold">
                {c}
              </span>
            ))}
          </div>
        ) : <span className="text-slate-400 text-xs">Standard Trade</span>
      )
    },
    {
      key: 'gatePassStatus',
      header: 'Status',
      align: 'right',
      render: (status) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
          status === 'ACTIVE'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          {status}
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <SectionHeader
        title="Gate Pass, Induction & Site Safety Compliance"
        subtitle="Manage client-specific biometric gate passes, safety inductions, medical fitness and deployment blockages"
        action={
          <div className="flex gap-2">
            <Button variant="gold" size="sm" onClick={() => { setClearanceResult(null); setIsCheckerOpen(true); }}>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                Pre-Deployment Clearance Check
              </span>
            </Button>
          </div>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Shield className="w-5 h-5 text-emerald-600" />}
          label="Active Gate Passes"
          value={activeCount}
          sub="Valid Biometric Access"
        />
        <StatCard
          icon={<AlertTriangle className="w-5 h-5 text-rose-600" />}
          label="Expired Passes"
          value={expiredCount}
          sub="Deployment Blocked"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5 text-sky-600" />}
          label="Medical Certified"
          value={medicalDoneCount}
          sub="Fitness Certificates"
        />
        <StatCard
          icon={<Award className="w-5 h-5 text-amber-600" />}
          label="Sites Covered"
          value={Array.from(new Set(compliances.map(c => c.siteId))).length}
          sub="Active Client Locations"
        />
      </div>

      {/* Site Filter and Table */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-slate-600 font-bold text-xs">Filter Client Site:</span>
          <select
            value={filterSite}
            onChange={e => setFilterSite(e.target.value)}
            className="bg-white/80 border border-white/90 rounded-xl px-3 py-1.5 text-xs text-slate-800 outline-none font-semibold shadow-xs"
          >
            <option value="ALL">All Client Sites</option>
            <option value="site-1">Tata Motors (Pimpri Unit)</option>
            <option value="site-2">Bharat Forge (Mundhwa)</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          keyField="id"
          loading={loading}
          error={error}
          onRetry={fetchCompliance}
          searchPlaceholder="Search credentials by worker or site..."
          searchKeys={['workerName', 'workerId', 'siteName', 'gatePassNo']}
          emptyTitle="No Gate Pass Records"
          emptySubtext="No compliance profiles match the selected site."
        />
      </div>

      {/* Clearance Check Modal */}
      <Modal
        isOpen={isCheckerOpen}
        onClose={() => setIsCheckerOpen(false)}
        title="Automated Pre-Deployment Clearance Checker"
        width="max-w-xl"
      >
        <div className="space-y-4">
          <p className="text-slate-500 leading-relaxed text-xs">
            The ERP enforces strict zero-tolerance gate pass rules. Workers missing induction or holding expired passes are blocked from shift rosters and biometric muster generation.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Select Worker" required>
              <select
                value={selectedWorkerId}
                onChange={e => setSelectedWorkerId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="w-1">Santosh Shinde (Welder - Tata Motors)</option>
                <option value="w-2">Ramesh Pawar (Fitter - Tata Motors - Expired Pass)</option>
                <option value="w-3">Ganesh Jadhav (Machine Operator)</option>
              </select>
            </FormField>

            <FormField label="Target Deployment Site" required>
              <select
                value={selectedSiteId}
                onChange={e => setSelectedSiteId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="site-1">Tata Motors Ltd (Pimpri Assembly)</option>
                <option value="site-2">Bharat Forge Ltd (Mundhwa)</option>
              </select>
            </FormField>
          </div>

          <div className="pt-2">
            <Button
              variant="gold"
              className="w-full"
              disabled={checking}
              onClick={handleCheckClearance}
            >
              {checking ? 'Checking Site Compliance Rules...' : 'Run Clearance Validation'}
            </Button>
          </div>

          {clearanceResult && (
            <div className={`mt-4 p-4 rounded-xl border ${clearanceResult.cleared ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'} space-y-3`}>
              <div className="flex items-center gap-2">
                {clearanceResult.cleared ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-700 shrink-0" />
                )}
                <span className={`font-bold text-sm ${clearanceResult.cleared ? 'text-emerald-900' : 'text-rose-900'}`}>
                  {clearanceResult.cleared ? 'DEPLOYMENT CLEARED' : 'DEPLOYMENT BLOCKED (CRITICAL RULE)'}
                </span>
              </div>

              {!clearanceResult.cleared && (
                <div className="space-y-1">
                  <div className="font-semibold text-rose-800 text-xs">Blocking Violations:</div>
                  <ul className="list-disc list-inside text-rose-700 text-xs space-y-0.5">
                    {clearanceResult.blockingReasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {clearanceResult.warnings?.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold text-amber-800 text-xs">Advisory Warnings:</div>
                  <ul className="list-disc list-inside text-amber-700 text-xs space-y-0.5">
                    {clearanceResult.warnings.map((warn, idx) => (
                      <li key={idx}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200/50">
                Gate Pass No: <span className="font-mono font-semibold">{clearanceResult.record?.gatePassNo || 'None'}</span> • Expiry: {clearanceResult.record?.gatePassExpiryDate || 'N/A'}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
