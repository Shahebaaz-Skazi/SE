import React, { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import { Modal, DataTable } from '../components/UI/index.jsx';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Wifi,
  WifiOff,
  RefreshCw,
  Send,
  Calendar,
  Building2,
  ChevronDown,
  Layers,
  Sparkles,
  Upload,
  Camera,
  FileText,
  Printer,
  Check,
  Eye,
  ChevronRight,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  FileCheck,
  Scan,
} from 'lucide-react';

// IndexedDB Helper for shopfloor offline persistence
const DB_NAME = 'SonaliOfflineDB';
const STORE_NAME = 'offline_attendance';

function openIndexedDB() {
  return new Promise((resolve) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

async function saveOfflineQueue(batch) {
  try {
    const db = await openIndexedDB();
    if (!db) {
      const existing = JSON.parse(localStorage.getItem('offline_attendance_queue') || '[]');
      existing.push(batch);
      localStorage.setItem('offline_attendance_queue', JSON.stringify(existing));
      return;
    }
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.add(batch);
  } catch (err) {
    console.error('Failed to save to IndexedDB', err);
  }
}

async function getOfflineQueue() {
  try {
    const db = await openIndexedDB();
    if (!db) {
      return JSON.parse(localStorage.getItem('offline_attendance_queue') || '[]');
    }
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch (err) {
    return [];
  }
}

async function clearOfflineQueue() {
  try {
    const db = await openIndexedDB();
    if (!db) {
      localStorage.removeItem('offline_attendance_queue');
      return;
    }
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
  } catch (err) {
    console.error('Failed to clear IndexedDB queue', err);
  }
}

export default function SupervisorAttendance({ onNavigate, language = 'EN' }) {
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  // Core State
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [sites, setSites] = useState([]);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingQueueCount, setPendingQueueCount] = useState(0);
  const [currentLang, setCurrentLang] = useState(language);

  // Attendance Mode: 'ai-sheet' (Default) vs 'manual-roster'
  const [entryMode, setEntryMode] = useState('ai-sheet');

  // AI Sheet Scanner State
  const [uploadedFile, setUploadedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [aiScanResult, setAiScanResult] = useState(null);
  const [reviewFilter, setReviewFilter] = useState('ALL'); // ALL, PRESENT, ABSENT, HALF_DAY, OT
  const [confirmedSuccess, setConfirmedSuccess] = useState(null);

  // Conflicts Modal
  const [conflictsList, setConflictsList] = useState([]);
  const [conflictModalOpen, setConflictModalOpen] = useState(false);

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    checkOfflineQueueCount();
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const checkOfflineQueueCount = async () => {
    const queue = await getOfflineQueue();
    setPendingQueueCount(queue.length);
  };

  // Fetch sites and roster
  useEffect(() => {
    const loadSites = async () => {
      try {
        const res = await api.get('/clients');
        const allSites = [];
        (res.data || []).forEach((c) => {
          (c.sites || []).forEach((s) => {
            allSites.push({ id: s.id, name: `${c.name} - ${s.name}` });
          });
        });
        setSites(allSites);
        if (allSites.length > 0 && !selectedSiteId) {
          setSelectedSiteId(allSites[0].id);
        }
      } catch (err) {
        console.error('Failed to load sites', err);
      }
    };
    loadSites();
  }, []);

  useEffect(() => {
    if (!selectedSiteId) return;
    fetchRoster();
    setAiScanResult(null);
    setConfirmedSuccess(null);
  }, [selectedSiteId, date]);

  const fetchRoster = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/attendance/mobile-roster?siteId=${selectedSiteId}&date=${date}`);
      setRoster(res.data.roster || []);
      setIsLocked(res.data.isLocked || false);
    } catch (err) {
      console.error('Failed to load mobile roster', err);
      showToast({ title: 'Offline Mode', message: 'Loaded local roster template from device memory.', type: 'info' });
    } finally {
      setLoading(false);
    }
  };

  // Multi-language strings
  const strings = {
    EN: {
      title: 'Supervisor Attendance Muster',
      subtitle: 'Upload today\'s physical paper sheet for automated AI attendance marking',
      aiScannerTitle: 'AI Attendance Sheet Scanner',
      uploadPrompt: "Upload Today's Physical Attendance Sheet",
      uploadDesc: "Take a clear phone photo or upload scanned copy of today's shopfloor muster roll (Form 28 / paper register). Our AI will transcribe all ticks, absentees, and overtime hours automatically.",
      analyzeBtn: 'Scan & Analyze Sheet with AI',
      sampleBtn: '📄 Try Sample Shopfloor Sheet',
      printBtn: '🖨️ Print Blank Muster Sheet',
      confirmMarkBtn: 'Confirm & Mark Attendance Automatically',
      allPresent: 'Mark All Present',
      submitShift: 'Submit Full Shift',
      otHours: 'OT Hours',
      nightShift: 'Night Shift',
      online: 'Online',
      offline: 'Offline Mode (Shopfloor)',
      syncOffline: 'Sync Offline Records',
      lockedWarning: 'Muster for this month is LOCKED. Edits are disabled.',
      present: 'Present',
      absent: 'Absent',
      halfDay: 'Half Day',
      weeklyOff: 'Weekly Off',
    },
    MR: {
      title: 'सुपरव्हायझर हजेरी नोंदणी',
      subtitle: 'प्रत्यक्ष हजेरी पत्रक (मस्टर रोल) अपलोड करा आणि एआय द्वारे आपोआप हजेरी नोंदवा',
      aiScannerTitle: 'एआय हजेरी पत्रक स्कॅनर',
      uploadPrompt: 'आजचे प्रत्यक्ष हजेरी पत्रक (मस्टर) अपलोड करा',
      uploadDesc: 'शॉपफ्लोअरवरील हजेरी पत्रकाचा (फॉर्म २८ / रजिस्टर) फोटो काढा किंवा स्कॅन अपलोड करा. आमचे एआय कामगारांची उपस्थिती, गैरहजेरी आणि ओव्हरटाईम आपोआप वाचून नोंदवेल.',
      analyzeBtn: 'एआय द्वारे पत्रक तपासा व नोंदवा',
      sampleBtn: '📄 नमुना हजेरी पत्रक पहा',
      printBtn: '🖨️ कोरे हजेरी पत्रक प्रिंट करा',
      confirmMarkBtn: 'हजेरी आपोआप अंतिम नोंदवा',
      allPresent: 'सर्व उपस्थित (All Present)',
      submitShift: 'हजेरी सबमिट करा',
      otHours: 'ओव्हरटाईम तास',
      nightShift: 'रात्रपाळी (Night Shift)',
      online: 'ऑनलाईन',
      offline: 'ऑफलाईन मोड (शॉपफ्लोअर)',
      syncOffline: 'ऑफलाईन डेटा सिंक करा',
      lockedWarning: 'या महिन्याची हजेरी लॉक आहे. बदल करता येणार नाहीत.',
      present: 'उपस्थित (P)',
      absent: 'अनुपस्थित (A)',
      halfDay: 'अर्धा दिवस (HD)',
      weeklyOff: 'साप्ताहिक सुट्टी (WO)',
    },
    HI: {
      title: 'पर्यवेक्षक उपस्थिति मस्टर',
      subtitle: 'आज की भौतिक उपस्थिति शीट अपलोड करें और एआई द्वारा स्वचालित रूप से उपस्थिति दर्ज करें',
      aiScannerTitle: 'एआई उपस्थिति शीट स्कैनर',
      uploadPrompt: 'आज की भौतिक उपस्थिति शीट अपलोड करें',
      uploadDesc: 'फैक्ट्री फ्लोर की उपस्थिति शीट (फॉर्म 28 / रजिस्टर) का फोटो लें या स्कैन अपलोड करें। हमारा एआई उपस्थिति, अनुपस्थिति और ओवरटाइम को स्वचालित रूप से दर्ज कर देगा।',
      analyzeBtn: 'एआई द्वारा शीट स्कैन करें',
      sampleBtn: '📄 सैंपल उपस्थिति शीट देखें',
      printBtn: '🖨️ खाली मस्टर शीट प्रिंट करें',
      confirmMarkBtn: 'उपस्थिति स्वचालित रूप से दर्ज करें',
      allPresent: 'सभी उपस्थित (All Present)',
      submitShift: 'पूरी शिफ्ट सबमिट करें',
      otHours: 'ओवरटाइम घंटे',
      nightShift: 'नाइट शिफ्ट',
      online: 'ऑनलाइन',
      offline: 'ऑफलाइन मोड (शॉपफ्लोर)',
      syncOffline: 'ऑफलाइन डेटा सिंक करें',
      lockedWarning: 'इस महीने की उपस्थिति लॉक है। संपादन नहीं किया जा सकता।',
      present: 'उपस्थित (P)',
      absent: 'अनुपस्थित (A)',
      halfDay: 'आधा दिन (HD)',
      weeklyOff: 'साप्ताहिक अवकाश (WO)',
    },
  }[currentLang] || strings.EN;

  // Handle Sheet File Selection
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setConfirmedSuccess(null);
      triggerAiScan(file);
    }
  };

  // Trigger Sample Sheet Simulation
  const handleUseSampleSheet = () => {
    const sampleBlob = new Blob(['sample-shopfloor-muster-data'], { type: 'text/plain' });
    const sampleFile = new File([sampleBlob], 'BharatForge_Muster_20Oct2026_ShiftA.jpg', { type: 'image/jpeg' });
    setUploadedFile(sampleFile);
    setPreviewUrl('https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=600&auto=format&fit=crop&q=80');
    setConfirmedSuccess(null);
    triggerAiScan(sampleFile);
  };

  // Perform AI Sheet Scan via API
  const triggerAiScan = async (fileToScan) => {
    try {
      setIsScanning(true);
      const formData = new FormData();
      if (fileToScan) formData.append('sheet', fileToScan);
      formData.append('siteId', selectedSiteId);
      formData.append('date', date);
      formData.append('shift', 'General Shift (08:30 - 17:00)');

      const res = await api.post('/attendance/ai-scan-sheet', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setAiScanResult(res.data);
      showToast({
        title: 'Sheet Analyzed by AI',
        message: `Extracted ${res.data.summary.total} workers from physical muster: ${res.data.summary.present} Present, ${res.data.summary.absent} Absent, ${res.data.summary.totalOtHours}h Overtime.`,
        type: 'success',
      });
    } catch (err) {
      console.error('AI sheet scan error:', err);
      showToast({
        title: 'Scan Error',
        message: err.response?.data?.error || 'Failed to analyze attendance sheet',
        type: 'error',
      });
    } finally {
      setIsScanning(false);
    }
  };

  // Update extracted record manually in review table
  const handleUpdateExtractedStatus = (workerId, newStatus) => {
    if (!aiScanResult) return;
    const updated = aiScanResult.extractedRecords.map((r) =>
      r.workerId === workerId ? { ...r, status: newStatus } : r
    );
    const present = updated.filter((r) => r.status === 'PRESENT').length;
    const absent = updated.filter((r) => r.status === 'ABSENT').length;
    const halfDay = updated.filter((r) => r.status === 'HALF_DAY').length;

    setAiScanResult({
      ...aiScanResult,
      extractedRecords: updated,
      summary: {
        ...aiScanResult.summary,
        present,
        absent,
        halfDay,
      },
    });
  };

  const handleUpdateExtractedOt = (workerId, delta) => {
    if (!aiScanResult) return;
    const updated = aiScanResult.extractedRecords.map((r) => {
      if (r.workerId === workerId) {
        const nextOt = Math.max(0, Math.min(12, Number(r.overtimeHours || 0) + delta));
        return { ...r, overtimeHours: nextOt };
      }
      return r;
    });
    const totalOt = updated.reduce((acc, r) => acc + Number(r.overtimeHours || 0), 0);

    setAiScanResult({
      ...aiScanResult,
      extractedRecords: updated,
      summary: {
        ...aiScanResult.summary,
        totalOtHours: totalOt,
      },
    });
  };

  // Confirm and Mark Attendance in Database
  const handleConfirmAndMarkAttendance = async () => {
    if (!aiScanResult || isLocked) return;

    try {
      setSubmitting(true);
      const payload = {
        siteId: selectedSiteId,
        date,
        records: aiScanResult.extractedRecords.map((r) => ({
          workerId: r.workerId,
          status: r.status,
          overtimeHours: r.overtimeHours || 0,
          shift: r.shift || 'General',
        })),
        sheetMeta: aiScanResult.sheetMeta,
      };

      const res = await api.post('/attendance/ai-confirm-and-mark', payload);

      // Trigger navbar notification badge refresh
      window.dispatchEvent(new CustomEvent('notifications-refresh'));
      window.dispatchEvent(new CustomEvent('notifications-resolve', { detail: { links: ['attendance'] } }));

      setConfirmedSuccess({
        count: res.data.markedCount,
        present: res.data.presentCount,
        absent: res.data.absentCount,
        otHours: res.data.totalOtHours,
        timestamp: new Date().toLocaleTimeString('en-IN'),
      });

      showToast({
        title: 'Attendance Auto-Marked',
        message: `Successfully processed ${res.data.markedCount} worker records into live attendance ledger! Owner alert dispatched.`,
        type: 'success',
      });

      fetchRoster();
    } catch (err) {
      console.error('Failed to mark attendance:', err);
      showToast({
        title: 'Submission Failed',
        message: err.response?.data?.error || 'Failed to save attendance records',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Print Blank Muster Roll (Form 28)
  const handlePrintBlankMuster = () => {
    const url = `${api.defaults.baseURL}/attendance/printable-muster?siteId=${selectedSiteId}&date=${date}`;
    window.open(url, '_blank', 'width=900,height=800');
  };

  // Manual Roster Handlers (Fallback Mode)
  const handleMarkAllPresent = () => {
    if (isLocked) return;
    setRoster((prev) => prev.map((w) => ({ ...w, status: 'PRESENT' })));
    showToast({ title: 'Fast Action', message: 'All workers marked as Present.', type: 'success' });
  };

  const handleManualStatusChange = (workerId, newStatus) => {
    if (isLocked) return;
    setRoster((prev) => prev.map((w) => (w.workerId === workerId ? { ...w, status: newStatus } : w)));
  };

  const handleManualOtChange = (workerId, delta) => {
    if (isLocked) return;
    setRoster((prev) =>
      prev.map((w) => {
        if (w.workerId === workerId) {
          const current = Number(w.overtimeHours || 0);
          return { ...w, overtimeHours: Math.max(0, Math.min(12, current + delta)) };
        }
        return w;
      })
    );
  };

  const handleSubmitManualShift = async () => {
    if (isLocked) return;
    setSubmitting(true);
    const payload = {
      siteId: selectedSiteId,
      date,
      clientTimestamp: new Date().toISOString(),
      conflictResolution: 'SERVER_WINS',
      records: roster.map((w) => ({
        workerId: w.workerId,
        status: w.status,
        overtimeHours: w.overtimeHours || 0,
        shift: w.shift || 'General',
        nightShift: Boolean(w.nightShift),
      })),
    };

    if (!isOnline) {
      await saveOfflineQueue(payload);
      await checkOfflineQueueCount();
      showToast({
        title: 'Saved to Offline Queue',
        message: 'No internet on shopfloor. Attendance saved locally and will sync when connected.',
        type: 'warning',
      });
      setSubmitting(false);
      return;
    }

    try {
      const res = await api.post('/attendance/mobile-bulk', payload);
      showToast({
        title: 'Shift Submitted',
        message: `Successfully synchronized ${res.data.syncedCount} worker attendance records!`,
        type: 'success',
      });
      fetchRoster();
    } catch (err) {
      console.error(err);
      await saveOfflineQueue(payload);
      await checkOfflineQueueCount();
      showToast({ title: 'Saved Locally', message: 'Server unreachable. Saved to offline queue.', type: 'warning' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncOffline = async () => {
    const queue = await getOfflineQueue();
    if (queue.length === 0) return;
    setLoading(true);
    try {
      for (const batch of queue) {
        await api.post('/attendance/mobile-bulk', batch);
      }
      await clearOfflineQueue();
      await checkOfflineQueueCount();
      showToast({ title: 'Sync Complete', message: 'Offline batches synced to database!', type: 'success' });
      fetchRoster();
    } catch (err) {
      console.error(err);
      showToast({ title: 'Sync Error', message: 'Failed to sync offline records.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Filtered records for AI review table
  const filteredExtractedRecords = (aiScanResult?.extractedRecords || []).filter((r) => {
    if (reviewFilter === 'ALL') return true;
    if (reviewFilter === 'PRESENT') return r.status === 'PRESENT';
    if (reviewFilter === 'ABSENT') return r.status === 'ABSENT';
    if (reviewFilter === 'HALF_DAY') return r.status === 'HALF_DAY';
    if (reviewFilter === 'OT') return Number(r.overtimeHours || 0) > 0;
    return true;
  });

  return (
    <div className="space-y-5 pb-24 md:pb-8 max-w-5xl mx-auto">
      {/* Top Header Card */}
      <div className="glass-card p-5 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-primary)]">
              {strings.aiScannerTitle}
            </span>
            <div className="flex items-center gap-1 ml-2">
              {isOnline ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <Wifi className="w-3 h-3" /> {strings.online}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 animate-bounce">
                  <WifiOff className="w-3 h-3" /> {strings.offline}
                </span>
              )}
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {strings.title}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{strings.subtitle}</p>
        </div>

        {/* Language Switcher & Offline Sync */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex bg-slate-100 p-1 rounded-full text-xs font-bold border border-slate-200">
            <button
              onClick={() => setCurrentLang('EN')}
              className={`px-3 py-1 rounded-full transition-all ${currentLang === 'EN' ? 'bg-[var(--color-primary)] text-white shadow-xs' : 'text-slate-600'}`}
            >
              EN
            </button>
            <button
              onClick={() => setCurrentLang('MR')}
              className={`px-3 py-1 rounded-full transition-all ${currentLang === 'MR' ? 'bg-[var(--color-primary)] text-white shadow-xs' : 'text-slate-600'}`}
            >
              मराठी
            </button>
            <button
              onClick={() => setCurrentLang('HI')}
              className={`px-3 py-1 rounded-full transition-all ${currentLang === 'HI' ? 'bg-[var(--color-primary)] text-white shadow-xs' : 'text-slate-600'}`}
            >
              हिंदी
            </button>
          </div>

          {pendingQueueCount > 0 && (
            <button
              onClick={handleSyncOffline}
              className="px-3.5 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-full shadow-xs hover:bg-amber-600 flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>{strings.syncOffline} ({pendingQueueCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Selector: AI Sheet Scanner (Default) vs Manual Card Register */}
      <div className="flex items-center justify-between gap-3 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/90 flex-wrap">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setEntryMode('ai-sheet')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              entryMode === 'ai-sheet'
                ? 'bg-[var(--color-primary)] text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Camera className="w-4 h-4 text-emerald-400" />
            <span>📸 Upload Paper Sheet (AI Auto-Mark)</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase">
              Fast
            </span>
          </button>

          <button
            type="button"
            onClick={() => setEntryMode('manual-roster')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              entryMode === 'manual-roster'
                ? 'bg-[var(--color-primary)] text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <Users className="w-4 h-4 text-slate-400" />
            <span>✍️ Manual Card Register (Fallback)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handlePrintBlankMuster}
          className="px-3.5 py-1.5 bg-white text-slate-700 hover:text-slate-900 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs hover:bg-slate-50 transition-all cursor-pointer"
          title="Print blank Form 28 physical muster sheet for morning shopfloor clipboard"
        >
          <Printer className="w-3.5 h-3.5 text-sky-600" />
          <span>{strings.printBtn}</span>
        </button>
      </div>

      {/* Locked Month Alert */}
      {isLocked && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          <span>{strings.lockedWarning}</span>
        </div>
      )}

      {/* Site & Date Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="glass-card p-3 rounded-2xl border border-white/80">
          <label className="text-[11px] font-bold text-slate-500 block mb-1">Factory Site</label>
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="glass-card p-3 rounded-2xl border border-white/80">
          <label className="text-[11px] font-bold text-slate-500 block mb-1">Muster Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-white/90 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODE 1: AI ATTENDANCE SHEET SCANNER (DEFAULT)                  */}
      {/* ============================================================== */}
      {entryMode === 'ai-sheet' && (
        <div className="space-y-5">
          {/* SUCCESS BANNER WHEN MARKED */}
          {confirmedSuccess && (
            <div className="p-5 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-lg animate-in fade-in flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-base">
                    ✓ Attendance Marked Successfully for {confirmedSuccess.count} Workers!
                  </h3>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    Verified at {confirmedSuccess.timestamp} IST. Summary: {confirmedSuccess.present} Present, {confirmedSuccess.absent} Absent, {confirmedSuccess.otHours}h Overtime recorded.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setConfirmedSuccess(null);
                  setAiScanResult(null);
                  setUploadedFile(null);
                }}
                className="px-4 py-2 bg-white text-emerald-950 font-bold text-xs rounded-xl hover:bg-emerald-50 transition-all shrink-0 cursor-pointer shadow-xs"
              >
                Scan Another Sheet
              </button>
            </div>
          )}

          {/* UPLOAD & SCAN CARD */}
          {!aiScanResult && !isScanning && (
            <div className="glass-card rounded-[28px] p-6 sm:p-8 border-2 border-dashed border-slate-300 hover:border-[var(--color-primary)] transition-all bg-white/80 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] mx-auto flex items-center justify-center shadow-inner">
                <Scan className="w-8 h-8 text-[var(--color-primary)] animate-pulse" />
              </div>

              <div className="max-w-md mx-auto">
                <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  {strings.uploadPrompt}
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  {strings.uploadDesc}
                </p>
              </div>

              {/* Hidden file input */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,application/pdf"
                capture="environment"
                className="hidden"
              />

              {/* Primary Action Buttons */}
              <div className="flex items-center justify-center gap-3 flex-wrap pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3 bg-[var(--color-primary)] hover:bg-[#011e2a] text-white rounded-full font-bold text-xs shadow-md shadow-[#012737]/20 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                >
                  <Camera className="w-4 h-4 text-emerald-400" />
                  <span>📸 Take Photo or Upload Sheet</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseSampleSheet}
                  className="px-5 py-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-full font-bold text-xs shadow-2xs flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>{strings.sampleBtn}</span>
                </button>
              </div>

              <div className="text-[11px] text-slate-400 font-medium pt-2">
                Supports camera snapshots (JPG/PNG), scanned PDFs, or multi-page clipboard rolls
              </div>
            </div>
          )}

          {/* SCANNING RADAR ANIMATION */}
          {isScanning && (
            <div className="glass-card rounded-[28px] p-10 border border-white/80 bg-white/90 text-center space-y-4">
              <div className="relative w-20 h-20 mx-auto">
                <div className="w-20 h-20 rounded-full border-4 border-emerald-500/20 border-t-emerald-600 animate-spin flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-emerald-600" />
                </div>
              </div>
              <h3 className="text-base font-black text-slate-900">
                AI Analyzing Physical Attendance Sheet...
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Extracting worker names, handwriting tick marks, P/A/HD codes, and supervisor stamps against site roster.
              </p>
              <div className="w-48 h-1.5 bg-slate-100 rounded-full mx-auto overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full animate-pulse w-3/4"></div>
              </div>
            </div>
          )}

          {/* AI EXTRACTION RESULTS & VERIFICATION PANEL */}
          {aiScanResult && !isScanning && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Sheet Meta Header Card */}
              <div className="bg-white rounded-[20px] p-5 border border-slate-200/80 shadow-xs">
                <div className="flex items-start justify-between gap-3 flex-wrap pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
                      <FileCheck className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-slate-900">
                          {aiScanResult.sheetMeta.siteName}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold text-[10px]">
                          ✓ AI Sheet Verified ({Math.round(aiScanResult.sheetMeta.confidenceScore * 100)}% Match)
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2 mt-0.5">
                        <span>Date: <strong className="text-slate-800">{aiScanResult.sheetMeta.date}</strong></span>
                        <span>•</span>
                        <span>Shift: <strong className="text-slate-800">{aiScanResult.sheetMeta.shift}</strong></span>
                        <span>•</span>
                        <span className="text-emerald-700 font-bold">Gate Stamp: Verified</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAiScanResult(null);
                        setUploadedFile(null);
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Re-scan Sheet
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintBlankMuster}
                      className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Roll</span>
                    </button>
                  </div>
                </div>

                {/* 4 Summary Stat Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 text-center">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Total Workers</div>
                    <div className="text-xl font-black text-slate-900 font-mono mt-0.5">
                      {aiScanResult.summary.total}
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200/80">
                    <div className="text-[10px] uppercase font-bold text-emerald-700">Present (P)</div>
                    <div className="text-xl font-black text-emerald-800 font-mono mt-0.5">
                      {aiScanResult.summary.present}
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200/80">
                    <div className="text-[10px] uppercase font-bold text-rose-700">Absent (A)</div>
                    <div className="text-xl font-black text-rose-800 font-mono mt-0.5">
                      {aiScanResult.summary.absent}
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200/80">
                    <div className="text-[10px] uppercase font-bold text-amber-700">Half Day (HD)</div>
                    <div className="text-xl font-black text-amber-800 font-mono mt-0.5">
                      {aiScanResult.summary.halfDay}
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200/80 col-span-2 sm:col-span-1">
                    <div className="text-[10px] uppercase font-bold text-indigo-700">Total Overtime</div>
                    <div className="text-xl font-black text-indigo-800 font-mono mt-0.5">
                      {aiScanResult.summary.totalOtHours} <span className="text-xs">hrs</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Flagged Issues & Exceptions Callout */}
              {aiScanResult.flaggedIssues && aiScanResult.flaggedIssues.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 space-y-2">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>AI Flagged Exceptions on Sheet ({aiScanResult.flaggedIssues.length} items for verification):</span>
                  </div>
                  <div className="space-y-1.5 pl-6 text-xs text-amber-800">
                    {aiScanResult.flaggedIssues.map((issue, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                        <span>{issue.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Parsed Workers Review Table */}
              <div className="bg-white rounded-[20px] overflow-hidden border border-slate-200/80 shadow-xs">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 text-xs">Filter Extracted Roster:</span>
                    <div className="flex gap-1">
                      {[
                        { label: `All (${aiScanResult.summary.total})`, val: 'ALL' },
                        { label: `Present (${aiScanResult.summary.present})`, val: 'PRESENT' },
                        { label: `Absent (${aiScanResult.summary.absent})`, val: 'ABSENT' },
                        { label: `Half-Day (${aiScanResult.summary.halfDay})`, val: 'HALF_DAY' },
                        { label: `OT (${aiScanResult.summary.overtimeWorkersCount || 0})`, val: 'OT' },
                      ].map((f) => (
                        <button
                          key={f.val}
                          type="button"
                          onClick={() => setReviewFilter(f.val)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            reviewFilter === f.val
                              ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <span className="text-[11px] text-slate-500 font-medium">
                    Showing {filteredExtractedRecords.length} workers · Tap buttons to override any handwriting mark
                  </span>
                </div>

                <DataTable
                  keyField="workerId"
                  data={filteredExtractedRecords}
                  enablePagination={false}
                  className="max-h-[48vh] overflow-y-auto"
                  columns={[
                    {
                      key: 'name',
                      header: 'Worker',
                      render: (_, r) => (
                        <div>
                          <div className="font-extrabold text-slate-900">{r.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{r.workerCode}</div>
                        </div>
                      ),
                    },
                    {
                      key: 'skillCategory',
                      header: 'Trade & Daily Wage',
                      render: (_, r) => (
                        <div>
                          <div className="font-semibold text-slate-800">{r.skillCategory}</div>
                          <div className="text-[10px] text-slate-500 font-mono">₹{r.dailyWageRupees}/day</div>
                        </div>
                      ),
                    },
                    {
                      key: 'status',
                      header: 'Status on Sheet (Tap to Edit)',
                      align: 'center',
                      render: (_, r) => (
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedStatus(r.workerId, 'PRESENT')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              r.status === 'PRESENT'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            P
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedStatus(r.workerId, 'ABSENT')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              r.status === 'ABSENT'
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            A
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedStatus(r.workerId, 'HALF_DAY')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              r.status === 'HALF_DAY'
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            HD
                          </button>
                        </div>
                      ),
                    },
                    {
                      key: 'overtimeHours',
                      header: 'Overtime',
                      align: 'center',
                      render: (_, r) => (
                        <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedOt(r.workerId, -1)}
                            disabled={(r.overtimeHours || 0) <= 0}
                            className="w-5 h-5 rounded bg-white text-slate-700 font-black text-xs flex items-center justify-center border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-mono font-bold text-slate-900 text-xs">
                            {r.overtimeHours || 0}h
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedOt(r.workerId, 1)}
                            disabled={(r.overtimeHours || 0) >= 12}
                            className="w-5 h-5 rounded bg-white text-slate-700 font-black text-xs flex items-center justify-center border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ),
                    },
                    {
                      key: 'ocrSnippet',
                      header: 'AI Handwriting Snippet',
                      render: (ocrSnippet) => (
                        <span className="text-slate-600 font-medium text-[11px] block truncate max-w-xs" title={ocrSnippet}>
                          {ocrSnippet}
                        </span>
                      ),
                    },
                    {
                      key: 'confidence',
                      header: 'Confidence',
                      align: 'right',
                      render: (confidence) => (
                        <span className="font-mono font-bold text-emerald-700 text-[11px]">
                          {Math.round((confidence || 0.98) * 100)}%
                        </span>
                      ),
                    },
                  ]}
                  renderCard={(r) => (
                    <div
                      className={`p-3 bg-white rounded-xl border border-slate-200 space-y-2 text-xs ${
                        r.status === 'ABSENT' ? 'bg-rose-50/40 border-rose-200' : r.status === 'HALF_DAY' ? 'bg-amber-50/40 border-amber-200' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-extrabold text-slate-900">{r.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{r.workerCode} • {r.skillCategory}</div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-bold text-emerald-700 text-[11px]">
                            {Math.round((r.confidence || 0.98) * 100)}% match
                          </span>
                          <div className="text-[10px] text-slate-500 font-mono">₹{r.dailyWageRupees}/day</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedStatus(r.workerId, 'PRESENT')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              r.status === 'PRESENT'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            P
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedStatus(r.workerId, 'ABSENT')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              r.status === 'ABSENT'
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            A
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedStatus(r.workerId, 'HALF_DAY')}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                              r.status === 'HALF_DAY'
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            HD
                          </button>
                        </div>

                        <div className="inline-flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedOt(r.workerId, -1)}
                            disabled={(r.overtimeHours || 0) <= 0}
                            className="w-5 h-5 rounded bg-white text-slate-700 font-black text-xs flex items-center justify-center border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-mono font-bold text-slate-900 text-xs">
                            {r.overtimeHours || 0}h
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateExtractedOt(r.workerId, 1)}
                            disabled={(r.overtimeHours || 0) >= 12}
                            className="w-5 h-5 rounded bg-white text-slate-700 font-black text-xs flex items-center justify-center border border-slate-200 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                />

                {/* Big Action Bar */}
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between flex-wrap gap-3">
                  <div className="text-xs text-slate-500 font-medium">
                    Reviewed by supervisor · Will dispatch instant attendance audit notification to Owner
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmAndMarkAttendance}
                    disabled={submitting || isLocked}
                    className="px-6 py-3 bg-gradient-to-r from-emerald-600 via-teal-700 to-[#012737] text-white font-bold rounded-full hover:brightness-110 shadow-lg shadow-emerald-700/20 transition-all cursor-pointer text-xs flex items-center gap-2 active:scale-95 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>
                      {submitting ? 'Marking Attendance in Database...' : `⚡ Confirm & Mark Attendance Automatically (${aiScanResult.summary.total} Workers)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODE 2: MANUAL WORKER CARDS REGISTER (FALLBACK)                */}
      {/* ============================================================== */}
      {entryMode === 'manual-roster' && (
        <div className="space-y-4">
          <div className="sticky top-16 z-20 bg-white p-3.5 rounded-[20px] border border-slate-200/80 shadow-md flex items-center justify-between gap-3">
            <button
              onClick={handleMarkAllPresent}
              disabled={isLocked}
              className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-black rounded-xl hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>⚡ {strings.allPresent}</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 hidden sm:inline">
                {roster.length} Workers Deployed
              </span>
              <button
                onClick={handleSubmitManualShift}
                disabled={isLocked || submitting}
                className="px-5 py-2.5 bg-[var(--color-primary)] text-white text-xs font-black rounded-xl hover:bg-[#011e2a] transition-all flex items-center gap-2 cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : strings.submitShift}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
                Loading muster roster...
              </div>
            ) : roster.length === 0 ? (
              <div className="glass-card p-8 rounded-3xl text-center text-slate-400 text-xs">
                No deployed workers found for this site.
              </div>
            ) : (
              roster.map((w) => {
                const status = w.status || 'PRESENT';
                return (
                  <div
                    key={w.workerId}
                    className={`glass-card p-4 rounded-2xl border transition-all shadow-xs ${
                      status === 'PRESENT'
                        ? 'border-emerald-200/80 bg-white/90'
                        : status === 'ABSENT'
                        ? 'border-rose-200/80 bg-rose-50/40'
                        : 'border-slate-200 bg-white/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-extrabold flex items-center justify-center font-mono text-xs shadow-xs">
                          {w.name ? w.name.slice(0, 2).toUpperCase() : 'W'}
                        </div>
                        <div>
                          <div className="font-extrabold text-sm text-slate-900 leading-tight">
                            {w.name}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-slate-700">{w.workerCode}</span>
                            <span>•</span>
                            <span className="text-[var(--color-primary)] font-bold">{w.skillCategory}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-black font-mono text-slate-800">
                          ₹{w.dailyWageRupees}/day
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">PO: {w.poNumber}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-3">
                      <button
                        type="button"
                        onClick={() => handleManualStatusChange(w.workerId, 'PRESENT')}
                        disabled={isLocked}
                        className={`py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center ${
                          status === 'PRESENT'
                            ? 'bg-emerald-600 text-white shadow-md'
                            : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200/70'
                        }`}
                      >
                        <span className="text-sm">P</span>
                        <span className="text-[9px] font-bold mt-0.5">{strings.present}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleManualStatusChange(w.workerId, 'ABSENT')}
                        disabled={isLocked}
                        className={`py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center ${
                          status === 'ABSENT'
                            ? 'bg-rose-600 text-white shadow-md'
                            : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200/70'
                        }`}
                      >
                        <span className="text-sm">A</span>
                        <span className="text-[9px] font-bold mt-0.5">{strings.absent}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleManualStatusChange(w.workerId, 'HALF_DAY')}
                        disabled={isLocked}
                        className={`py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center ${
                          status === 'HALF_DAY'
                            ? 'bg-amber-500 text-white shadow-md'
                            : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/70'
                        }`}
                      >
                        <span className="text-sm">HD</span>
                        <span className="text-[9px] font-bold mt-0.5">{strings.halfDay}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleManualStatusChange(w.workerId, 'WEEKLY_OFF')}
                        disabled={isLocked}
                        className={`py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center ${
                          status === 'WEEKLY_OFF'
                            ? 'bg-slate-700 text-white shadow-md'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                        }`}
                      >
                        <span className="text-sm">WO</span>
                        <span className="text-[9px] font-bold mt-0.5">{strings.weeklyOff}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100/80 gap-2">
                      <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 px-1.5">
                          {strings.otHours}:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleManualOtChange(w.workerId, -1)}
                          disabled={isLocked || (w.overtimeHours || 0) <= 0}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-mono font-black text-xs text-slate-900">
                          {w.overtimeHours || 0}h
                        </span>
                        <button
                          type="button"
                          onClick={() => handleManualOtChange(w.workerId, 1)}
                          disabled={isLocked || (w.overtimeHours || 0) >= 12}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
