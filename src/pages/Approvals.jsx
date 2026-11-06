import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Modal, formatDate } from '../components/UI/index.jsx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Approvals() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canDecide = user?.role === 'OWNER';
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('PENDING'); // 'PENDING' | 'APPROVED' | 'REJECTED'
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [actionComments, setActionComments] = useState('');

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const res = await api.get('/approvals');
      setApprovals(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const handleAction = async (id, action) => {
    try {
      await api.post(`/approvals/${id}/action`, { action, comments: actionComments });
      showToast({
        title: action === 'APPROVE' ? 'Approved' : 'Rejected',
        message: `Approval request marked as ${action === 'APPROVE' ? 'APPROVED' : 'REJECTED'}.`,
        type: action === 'APPROVE' ? 'success' : 'info',
      });
      setSelectedApproval(null);
      setActionComments('');
      fetchApprovals();
    } catch (err) {
      if (err.response?.data?.invalidated) {
        showToast({ title: 'Validation Warning', message: err.response.data.error, type: 'warning' });
      } else {
        showToast({ title: 'Action Failed', message: err.response?.data?.error || 'Action failed', type: 'error' });
      }
    }
  };

  const filtered = approvals.filter(a => a.status === activeTab);

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-xs font-semibold mb-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#012737] animate-pulse"></span>
          Approval queue
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{canDecide ? 'Pending Approvals' : 'My Approval Requests'}</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {canDecide ? 'Review authorised business decisions and keep the full decision trail.' : 'Track requests you submitted for owner decision.'}
        </p>
      </div>

      {/* Tabs */}
      <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs">
        {[
          { key: 'PENDING', label: 'Pending' },
          { key: 'APPROVED', label: 'Approved' },
          { key: 'REJECTED', label: 'Rejected' },
        ].map(st => (
          <button
            key={st.key}
            onClick={() => setActiveTab(st.key)}
            className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeTab === st.key
                ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            {st.label} ({approvals.filter(a => a.status === st.key).length})
          </button>
        ))}
      </div>

      {/* Approvals List */}
      {loading ? (
        <div className="text-center py-16 text-xs text-slate-500">Loading approvals inbox...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-[24px] p-12 text-center text-xs text-slate-500 border border-white/80">
          No approval items found under {activeTab}.
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map(item => {
            const isInvalid = item.currentDataVersion !== item.snapshotDataVersion;
            return (
              <div
                key={item.id}
                className="glass-card p-5 rounded-[22px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-lg hover:scale-[1.005] transition-all"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-[#012737]/8 text-[#012737] px-2.5 py-0.5 rounded-full border border-[#012737]/10">
                      {item.type}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      item.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      item.status === 'REJECTED' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        item.status === 'APPROVED' ? 'bg-emerald-500' :
                        item.status === 'REJECTED' ? 'bg-rose-500' : 'bg-amber-500'
                      }`}></span>
                      {item.status}
                    </span>
                    {isInvalid && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        ⚠️ Data Changed Since Request
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <div className="text-xs text-slate-500">
                    Requested by <strong>{item.requestedBy}</strong> on {formatDate(item.requestedAt)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setSelectedApproval(item); setActionComments(''); }}
                    className="px-5 py-2.5 bg-[#012737] text-white rounded-full text-xs font-bold hover:bg-[#011E2A] transition-all shadow-md shadow-[#012737]/20 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                  >
                    View Details & Action →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail / Action Modal */}
      {selectedApproval && (
        <Modal title={selectedApproval.title} onClose={() => setSelectedApproval(null)}>
          <div className="space-y-4 text-xs">
            {/* Warning if data version changed */}
            {selectedApproval.currentDataVersion !== selectedApproval.snapshotDataVersion && (
              <div className="p-3.5 bg-rose-50/80 border border-rose-200 rounded-2xl text-rose-800 backdrop-blur-sm">
                ⚠️ <strong>Approval Invalidated:</strong> The underlying data record was modified after this approval request was created.
              </div>
            )}

            <div className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-2xl space-y-2">
              <div className="font-bold text-slate-900">Request Snapshot:</div>
              <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap bg-white p-3 rounded-xl border border-slate-200 max-h-60 overflow-y-auto">
                {JSON.stringify(selectedApproval.dataSnapshot, null, 2)}
              </pre>
            </div>

            {selectedApproval.status === 'PENDING' && canDecide ? (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Decision Comments (Optional)</label>
                  <textarea
                    rows="2"
                    value={actionComments}
                    onChange={(e) => setActionComments(e.target.value)}
                    placeholder="e.g. Rate approved in consultation with Plant Head"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    onClick={() => handleAction(selectedApproval.id, 'REJECT')}
                    className="px-5 py-2 bg-rose-600 text-white font-bold rounded-full hover:bg-rose-700 shadow-md shadow-rose-600/20 cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleAction(selectedApproval.id, 'APPROVE')}
                    className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-full hover:bg-emerald-700 shadow-md shadow-emerald-600/20 cursor-pointer"
                  >
                    Approve Request
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50/80 border border-slate-200/70 rounded-2xl text-[11px] text-slate-600 space-y-1">
                <div>• Processed by: <strong className="text-slate-800">{selectedApproval.approvedBy}</strong></div>
                <div>• Comments: {selectedApproval.comments || 'None'}</div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
