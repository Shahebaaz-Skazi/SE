import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';

export default function PayablesCashBook() {
  const toast = useToast();
  const [bills, setBills] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [activeTab, setActiveTab] = useState('VENDOR_BILLS');
  const [loading, setLoading] = useState(true);

  // Pay Bill Modal
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMode, setPayMode] = useState('BANK_NEFT');
  const [refNo, setRefNo] = useState('');
  const [paying, setPaying] = useState(false);

  // New Petty Cash Voucher Modal
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [voucherType, setVoucherType] = useState('OUTFLOW');
  const [voucherAmount, setVoucherAmount] = useState(500);
  const [category, setCategory] = useState('SITE_CONVEYANCE');
  const [recipient, setRecipient] = useState('Ramesh Pawar (Site Supervisor)');
  const [voucherDesc, setVoucherDesc] = useState('Auto fare for submitting muster at Tata Motors Gate 2');
  const [submittingVoucher, setSubmittingVoucher] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [billsRes, cashRes, vendorRes] = await Promise.all([
        api.get('/vendors/bills'),
        api.get('/cashbook/vouchers'),
        api.get('/vendors'),
      ]);
      setBills(billsRes.data || []);
      setVouchers(cashRes.data || []);
      setVendors(vendorRes.data || []);
    } catch (err) {
      console.error('Failed to load payables and cash book data', err);
    } finally {
      setLoading(false);
    }
  };

  const openPayModal = (bill) => {
    setSelectedBill(bill);
    const balancePaise = bill.totalAmountPaise - bill.paidAmountPaise;
    setPayAmount(balancePaise / 100);
    setRefNo(`NEFT/PUNB/${Date.now().toString().slice(-6)}`);
    setIsPayModalOpen(true);
  };

  const handlePayBill = async (e) => {
    e.preventDefault();
    if (!selectedBill) return;
    try {
      setPaying(true);
      await api.post('/vendors/pay', {
        billId: selectedBill.id,
        amountPaise: Math.round(Number(payAmount) * 100),
        paymentMode: payMode,
        referenceNo: refNo,
      });
      setIsPayModalOpen(false);
      toast.success('Payment recorded successfully');
      fetchData();
    } catch (err) {
      toast.error('Payment processing failed');
    } finally {
      setPaying(false);
    }
  };

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    try {
      setSubmittingVoucher(true);
      await api.post('/cashbook/vouchers', {
        type: voucherType,
        amountPaise: Math.round(Number(voucherAmount) * 100),
        category,
        recipientOrSource: recipient,
        description: voucherDesc,
        authorizedBy: 'Sonali Patil (Owner)',
        date: new Date().toISOString().split('T')[0],
      });
      setIsVoucherModalOpen(false);
      toast.success('Cash voucher recorded successfully');
      fetchData();
    } catch (err) {
      toast.error('Failed to record cash voucher');
    } finally {
      setSubmittingVoucher(false);
    }
  };

  const totalOutstandingPaise = bills.reduce((sum, b) => sum + (b.totalAmountPaise - b.paidAmountPaise), 0);
  const totalPaidPaise = bills.reduce((sum, b) => sum + b.paidAmountPaise, 0);

  // Compute Cash Book running balance
  const cashInflowPaise = vouchers.filter(v => v.type === 'INFLOW').reduce((sum, v) => sum + v.amountPaise, 0);
  const cashOutflowPaise = vouchers.filter(v => v.type === 'OUTFLOW').reduce((sum, v) => sum + v.amountPaise, 0);
  const currentCashBalancePaise = 2500000 + cashInflowPaise - cashOutflowPaise; // 25,000 opening float

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <SectionHeader
        title="Cash Book & Supplier Bills"
        subtitle="Track money to pay suppliers, petty cash balance, and daily cash expenses"
        action={
          <div className="flex gap-2">
            <Button variant="gold" size="sm" onClick={() => setIsVoucherModalOpen(true)}>
              <span className="flex items-center gap-1.5">
                <Icon name="plus" className="w-3.5 h-3.5" />
                + Add Cash Expense
              </span>
            </Button>
          </div>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-rose-600" />}
          label="Supplier Bills to Pay"
          value={formatCurrency(totalOutstandingPaise / 100)}
          sub="Pending bills"
        />
        <StatCard
          icon={<Icon name="check-circle" className="w-5 h-5 text-emerald-600" />}
          label="Bills Paid this Month"
          value={formatCurrency(totalPaidPaise / 100)}
          sub="Paid via Bank / UPI"
        />
        <StatCard
          icon={<Icon name="dollar-sign" className="w-5 h-5 text-amber-600" />}
          label="Cash in Hand"
          value={formatCurrency(currentCashBalancePaise / 100)}
          sub="Available for daily site costs"
        />
        <StatCard
          icon={<Icon name="users" className="w-5 h-5 text-sky-600" />}
          label="Suppliers & Vendors"
          value={vendors.length}
          sub="Helmets, tools & travel"
        />
      </div>

      {/* Tabs */}
      <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs overflow-x-auto max-w-full">
        <button
          onClick={() => setActiveTab('VENDOR_BILLS')}
          className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'VENDOR_BILLS'
              ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          Supplier Bills ({bills.length})
        </button>
        <button
          onClick={() => setActiveTab('CASH_BOOK')}
          className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'CASH_BOOK'
              ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          Daily Cash Book ({vouchers.length} Entries)
        </button>
      </div>

      {activeTab === 'VENDOR_BILLS' ? (
        <div className="glass-card rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)] overflow-hidden">
          <div className="p-4 pl-5 border-b border-white/80 flex items-center justify-between">
            <span className="font-bold text-slate-800 text-sm">Vendor Invoices Ledger</span>
            <span className="text-slate-500 text-[11px]">Includes Section 194C / 194Q TDS tracking</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-white/80 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5 pl-5">Vendor Name</th>
                  <th className="p-3.5">Bill Number & Date</th>
                  <th className="p-3.5">Bill Amount</th>
                  <th className="p-3.5">TDS Deducted</th>
                  <th className="p-3.5">Paid Amount</th>
                  <th className="p-3.5">Balance Due</th>
                  <th className="p-3.5">Due Date</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/70">
                {bills.map(b => {
                  const balancePaise = b.totalAmountPaise - b.paidAmountPaise;
                  return (
                    <tr key={b.id} className="hover:bg-white/60 transition-colors">
                      <td className="p-3.5 pl-5 font-semibold text-slate-900">
                        <div>{b.vendorName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">ID: {b.vendorId}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-mono text-slate-800 font-semibold">{b.billNumber}</div>
                        <div className="text-[10px] text-slate-500">{formatDate(b.billDate)}</div>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-900">
                        {formatCurrency(b.totalAmountPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono text-rose-700">
                        {formatCurrency(b.tdsDeductedPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono text-emerald-700">
                        {formatCurrency(b.paidAmountPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-rose-900">
                        {formatCurrency(balancePaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono text-slate-700">{formatDate(b.dueDate)}</td>
                      <td className="p-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          b.status === 'PAID' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          b.status === 'PARTIALLY_PAID' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                          'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {(b.status || 'PENDING').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="p-3.5 pr-5 text-right">
                        {balancePaise > 0 ? (
                          <button
                            onClick={() => openPayModal(b)}
                            className="bg-[#012737] hover:bg-[#011E2A] text-white font-bold px-3 py-1 rounded-full text-[10px] shadow-xs cursor-pointer transition-all"
                          >
                            Pay Bill
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-bold text-[10px] flex items-center justify-end gap-1">
                            <Icon name="check" className="w-3 h-3" />
                            Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Cash Book Table */
        <div className="glass-card rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)] overflow-hidden">
          <div className="p-4 pl-5 border-b border-white/80 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 text-sm">Petty Cash Vouchers & Site Imprest Register</span>
              <p className="text-slate-500 text-[11px] mt-0.5">Physical cash expenses verified with signed voucher copies</p>
            </div>
            <div className="text-right">
              <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Current Physical Cash Balance:</span>
              <div className="font-mono font-bold text-emerald-700 text-base">
                {formatCurrency(currentCashBalancePaise / 100)}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-white/80 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5 pl-5">Voucher No & Date</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Beneficiary / Source</th>
                  <th className="p-3.5">Particulars / Justification</th>
                  <th className="p-3.5">Authorized By</th>
                  <th className="p-3.5 pr-5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/70">
                {vouchers.map(v => (
                  <tr key={v.id} className="hover:bg-white/60 transition-colors">
                    <td className="p-3.5 pl-5">
                      <div className="font-mono text-slate-900 font-semibold">{v.voucherNo}</div>
                      <div className="text-[10px] text-slate-400">{formatDate(v.date)}</div>
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        v.type === 'INFLOW' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}>
                        {v.type === 'INFLOW' ? '↓ Cash Top-up' : '↑ Cash Outflow'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-700 font-medium">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-semibold border border-slate-200/50">
                        {(v.category || 'GENERAL').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-900 font-medium">{v.recipientOrSource}</td>
                    <td className="p-3.5 text-slate-600 max-w-sm">{v.description}</td>
                    <td className="p-3.5 text-slate-500">{v.authorizedBy}</td>
                    <td className={`p-3.5 pr-5 text-right font-mono font-bold text-sm ${v.type === 'INFLOW' ? 'text-emerald-700' : 'text-slate-900'}`}>
                      {v.type === 'INFLOW' ? '+' : '-'}{formatCurrency(v.amountPaise / 100)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pay Bill Modal */}
      <Modal
        isOpen={isPayModalOpen}
        onClose={() => setIsPayModalOpen(false)}
        title={`Settle Vendor Bill: ${selectedBill?.billNumber}`}
        width="max-w-md"
      >
        <form onSubmit={handlePayBill} className="space-y-4">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Vendor:</span>
              <span className="font-semibold text-slate-800">{selectedBill?.vendorName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Bill Value:</span>
              <span className="font-mono font-semibold text-slate-800">
                {selectedBill ? formatCurrency(selectedBill.totalAmountPaise / 100) : 0}
              </span>
            </div>
          </div>

          <Input
            type="number"
            label="Payment Amount (₹)"
            value={payAmount}
            onChange={e => setPayAmount(e.target.value)}
            required
          />

          <Select
            label="Payment Mode"
            value={payMode}
            onChange={e => setPayMode(e.target.value)}
          >
            <option value="BANK_NEFT">Bank Transfer (NEFT / RTGS)</option>
            <option value="CHEQUE">Bank Cheque</option>
            <option value="UPI">Corporate UPI</option>
            <option value="PETTY_CASH">Petty Cash Outflow</option>
          </Select>

          <Input
            label="UTR / Cheque / Bank Reference Number"
            value={refNo}
            onChange={e => setRefNo(e.target.value)}
            required
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsPayModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" size="sm" type="submit" disabled={paying}>
              {paying ? 'Processing...' : 'Confirm Voucher Payment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* New Cash Voucher Modal */}
      <Modal
        isOpen={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
        title="Issue Petty Cash Voucher"
        width="max-w-md"
      >
        <form onSubmit={handleCreateVoucher} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Voucher Direction"
              value={voucherType}
              onChange={e => setVoucherType(e.target.value)}
            >
              <option value="OUTFLOW">Cash Outflow (Expense)</option>
              <option value="INFLOW">Cash Inflow (Bank Withdrawal / Top-up)</option>
            </Select>

            <Input
              type="number"
              label="Amount (₹)"
              value={voucherAmount}
              onChange={e => setVoucherAmount(e.target.value)}
              required
            />
          </div>

          <Select
            label="Expense Category"
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option value="SITE_CONVEYANCE">Site Conveyance / Auto Fare</option>
            <option value="TEA_AND_REFRESHMENTS">Tea & Refreshments for Supervisors</option>
            <option value="EMERGENCY_TOOLS">Urgent Emergency Consumables</option>
            <option value="LEGAL_STAMPS">Court Fees / Stamp Paper for Agreements</option>
            <option value="BANK_IMPREST_WITHDRAWAL">Office Cash Float Withdrawal</option>
          </Select>

          <Input
            label="Recipient / Source Person"
            value={recipient}
            onChange={e => setRecipient(e.target.value)}
            required
          />

          <Input
            label="Purpose & Detailed Particulars"
            value={voucherDesc}
            onChange={e => setVoucherDesc(e.target.value)}
            required
          />

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsVoucherModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" size="sm" type="submit" disabled={submittingVoucher}>
              {submittingVoucher ? 'Saving Voucher...' : 'Generate Cash Voucher'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
