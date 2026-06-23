import { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { 
  Plus, Search, RefreshCcw, Edit2, Trash2, Eye, X, CheckCircle, 
  AlertCircle, Calendar, User, Filter, ChevronLeft, ChevronRight,
  FileText, Send, Eye as ViewIcon, Check, XCircle, Repeat,
  DollarSign, Percent, Tag, Link, Clock, Archive, FileCheck
} from "lucide-react";
import toast from "react-hot-toast";

// ─── Constants ─────────────────────────────────────────────────────────────

const PROPOSAL_STATUS = {
  DRAFT: { label: "Draft", color: "bg-gray-100 text-gray-600 border-gray-200", icon: FileText },
  SENT: { label: "Sent", color: "bg-blue-100 text-blue-700 border-blue-200", icon: Send },
  VIEWED: { label: "Viewed", color: "bg-indigo-100 text-indigo-700 border-indigo-200", icon: Eye },
  ACCEPTED: { label: "Accepted", color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
  REJECTED: { label: "Rejected", color: "bg-red-100 text-red-700 border-red-200", icon: XCircle },
  REVISED: { label: "Revised", color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Repeat },
  EXPIRED: { label: "Expired", color: "bg-orange-100 text-orange-700 border-orange-200", icon: Clock },
};

const EMPTY_FORM = {
  lead_id: "",
  product_id: "",
  proposal_title: "",
  proposal_amount: "",
  discount_amount: "",
  tax_amount: "",
  proposal_status: "DRAFT",
  valid_from: "",
  valid_till: "",
  remarks: "",
};

// ─── Helper: Generate proposal number (temporary; backend may override)
const generateProposalNumber = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0");
  return `PR-${yyyy}${mm}${dd}-${random}`;
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const cfg = PROPOSAL_STATUS[status] || PROPOSAL_STATUS.DRAFT;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function FormField({ label, required, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function InputBox({ className = "", ...props }) {
  return (
    <input
      className={`w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
        focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white
        placeholder:text-slate-300 ${className}`}
      {...props}
    />
  );
}

function TextArea({ className = "", ...props }) {
  return (
    <textarea
      className={`w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
        focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none ${className}`}
      {...props}
    />
  );
}

function SelectBox({ className = "", children, ...props }) {
  return (
    <select
      className={`w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
        focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

// ─── Proposal Detail / Edit Drawer ─────────────────────────────────────────

function ProposalDrawer({ proposal, onClose, onUpdate, onDelete, leads, products, isAdminOrManager }) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...proposal });
  const [finalAmount, setFinalAmount] = useState(proposal.final_amount || 0);

  useEffect(() => {
    setForm({ ...proposal });
    setEditMode(false);
  }, [proposal]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Recalculate final amount when amount/discount/tax change
  const recalcFinal = (amount, discount, tax) => {
    const amt = parseFloat(amount) || 0;
    const dis = parseFloat(discount) || 0;
    const tx = parseFloat(tax) || 0;
    return amt - dis + tx;
  };

  const handleFieldChange = (field, value) => {
    set(field, value);
    if (field === "proposal_amount" || field === "discount_amount" || field === "tax_amount") {
      const newAmount = recalcFinal(
        field === "proposal_amount" ? value : form.proposal_amount,
        field === "discount_amount" ? value : form.discount_amount,
        field === "tax_amount" ? value : form.tax_amount
      );
      setFinalAmount(newAmount);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, final_amount: finalAmount };
      // Convert empty strings to null
      if (payload.product_id === "") payload.product_id = null;
      const res = await axiosClient.put(`/proposals/${proposal.proposal_id}`, payload);
      const updated = res.data?.data || res.data;
      toast.success("Proposal updated");
      onUpdate(updated);
      setEditMode(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.detail || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete proposal "${proposal.proposal_number}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/proposals/${proposal.proposal_id}`);
      toast.success("Proposal deleted");
      onDelete(proposal.proposal_id);
      onClose();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const associatedLead = leads.find(l => l.lead_id === proposal.lead_id);
  const associatedProduct = products.find(p => p.product_id === proposal.product_id);
  const cfg = PROPOSAL_STATUS[proposal.proposal_status] || PROPOSAL_STATUS.DRAFT;

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-sm">
              <FileText size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">{proposal.proposal_number}</h2>
              <p className="text-xs text-slate-400">{proposal.proposal_title || "Untitled"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdminOrManager && !editMode && (
              <button onClick={handleDelete} className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition">
                <Trash2 size={16} />
              </button>
            )}
            {!editMode ? (
              <button onClick={() => setEditMode(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition">
                <Edit2 size={12} /> Edit
              </button>
            ) : (
              <button onClick={() => { setEditMode(false); setForm({ ...proposal }); setFinalAmount(proposal.final_amount || 0); }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition">
                Cancel
              </button>
            )}
            <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {associatedLead && (
            <div className="bg-slate-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Associated Lead</p>
              <p className="text-sm font-medium text-slate-800">{associatedLead.company_name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{associatedLead.contact_person} • {associatedLead.city}</p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Status</p>
            {editMode ? (
              <SelectBox value={form.proposal_status} onChange={e => set("proposal_status", e.target.value)}>
                {Object.entries(PROPOSAL_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </SelectBox>
            ) : (
              <StatusBadge status={proposal.proposal_status} />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Proposal #</p>
              {editMode ? (
                <InputBox value={form.proposal_number} onChange={e => set("proposal_number", e.target.value)} />
              ) : (
                <p className="text-sm font-mono text-slate-700">{proposal.proposal_number}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Title</p>
              {editMode ? (
                <InputBox value={form.proposal_title || ""} onChange={e => set("proposal_title", e.target.value)} />
              ) : (
                <p className="text-sm text-slate-700">{proposal.proposal_title || "—"}</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Product</p>
            {editMode ? (
              <SelectBox value={form.product_id || ""} onChange={e => set("product_id", e.target.value)}>
                <option value="">None</option>
                {products.map(p => <option key={p.product_id} value={p.product_id}>{p.product_name}</option>)}
              </SelectBox>
            ) : (
              <p className="text-sm text-slate-700">{associatedProduct?.product_name || "—"}</p>
            )}
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Valid From</p>
                {editMode ? (
                  <InputBox type="date" value={form.valid_from || ""} onChange={e => set("valid_from", e.target.value)} />
                ) : (
                  <div className="text-sm text-slate-700">{proposal.valid_from ? new Date(proposal.valid_from).toLocaleDateString() : "—"}</div>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Valid Till</p>
                {editMode ? (
                  <InputBox type="date" value={form.valid_till || ""} onChange={e => set("valid_till", e.target.value)} />
                ) : (
                  <div className="text-sm text-slate-700">{proposal.valid_till ? new Date(proposal.valid_till).toLocaleDateString() : "—"}</div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Financial Details</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400">Proposal Amount</p>
                {editMode ? (
                  <InputBox type="number" step="0.01" value={form.proposal_amount} onChange={e => handleFieldChange("proposal_amount", e.target.value)} />
                ) : (
                  <p className="text-sm font-medium text-slate-800">₹ {parseFloat(proposal.proposal_amount || 0).toLocaleString()}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400">Discount</p>
                {editMode ? (
                  <InputBox type="number" step="0.01" value={form.discount_amount} onChange={e => handleFieldChange("discount_amount", e.target.value)} />
                ) : (
                  <p className="text-sm text-slate-700">₹ {parseFloat(proposal.discount_amount || 0).toLocaleString()}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400">Tax</p>
                {editMode ? (
                  <InputBox type="number" step="0.01" value={form.tax_amount} onChange={e => handleFieldChange("tax_amount", e.target.value)} />
                ) : (
                  <p className="text-sm text-slate-700">₹ {parseFloat(proposal.tax_amount || 0).toLocaleString()}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400">Final Amount</p>
                <p className="text-sm font-bold text-blue-600">₹ {(proposal.final_amount || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Remarks</p>
            {editMode ? (
              <TextArea rows={3} value={form.remarks || ""} onChange={e => set("remarks", e.target.value)} placeholder="Any notes..." />
            ) : (
              <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600">
                {proposal.remarks || <span className="text-slate-300 italic">No remarks</span>}
              </div>
            )}
          </div>

          {proposal.created_at && (
            <div className="text-xs text-slate-400 border-t border-slate-100 pt-4">
              Created: {new Date(proposal.created_at).toLocaleString()}
            </div>
          )}
        </div>

        {editMode && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
            <button onClick={() => { setEditMode(false); setForm({ ...proposal }); setFinalAmount(proposal.final_amount || 0); }}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">
              Discard
            </button>
            <button onClick={handleSave} disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
              {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Saving…</> : <><CheckCircle size={14} />Save Changes</>}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Create/Edit Proposal Modal ───────────────────────────────────────────

function ProposalModal({ onClose, onCreated, leads, products }) {
  const [form, setForm] = useState({ 
    ...EMPTY_FORM, 
    proposal_number: generateProposalNumber(),
    valid_from: new Date().toISOString().slice(0, 10),
    valid_till: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0, 10),
  });
  const [finalAmount, setFinalAmount] = useState(0);
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const recalcFinal = (amount, discount, tax) => {
    const amt = parseFloat(amount) || 0;
    const dis = parseFloat(discount) || 0;
    const tx = parseFloat(tax) || 0;
    return amt - dis + tx;
  };

  const handleFieldChange = (field, value) => {
    set(field, value);
    if (field === "proposal_amount" || field === "discount_amount" || field === "tax_amount") {
      const newFinal = recalcFinal(
        field === "proposal_amount" ? value : form.proposal_amount,
        field === "discount_amount" ? value : form.discount_amount,
        field === "tax_amount" ? value : form.tax_amount
      );
      setFinalAmount(newFinal);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.lead_id) return toast.error("Please select a lead");
    if (!form.proposal_amount) return toast.error("Proposal amount required");
    setSaving(true);
    try {
      const payload = { ...form, final_amount: finalAmount };
      if (payload.product_id === "") payload.product_id = null;
      const res = await axiosClient.post("/proposals/", payload);
      const created = res.data?.data || res.data;
      toast.success("Proposal created");
      onCreated(created);
      onClose();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.detail || err.message || "Create failed";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const selectedLead = leads.find(l => l.lead_id === parseInt(form.lead_id));
  const selectedProduct = products.find(p => p.product_id === parseInt(form.product_id));

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Create Proposal</h2>
            <p className="text-xs text-slate-400 mt-0.5">Create a proposal for a lead</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-7 py-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Lead" required>
              <SelectBox required value={form.lead_id} onChange={e => set("lead_id", e.target.value)}>
                <option value="">Select a lead</option>
                {leads.map(l => <option key={l.lead_id} value={l.lead_id}>{l.company_name} ({l.contact_person})</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Product">
              <SelectBox value={form.product_id} onChange={e => set("product_id", e.target.value)}>
                <option value="">None</option>
                {products.map(p => <option key={p.product_id} value={p.product_id}>{p.product_name}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Proposal Number" required>
              <InputBox required value={form.proposal_number} onChange={e => set("proposal_number", e.target.value)} />
            </FormField>
            <FormField label="Title">
              <InputBox value={form.proposal_title} onChange={e => set("proposal_title", e.target.value)} placeholder="e.g., SolarNova PM Proposal" />
            </FormField>
            <FormField label="Status">
              <SelectBox value={form.proposal_status} onChange={e => set("proposal_status", e.target.value)}>
                {Object.entries(PROPOSAL_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Valid From">
              <InputBox type="date" value={form.valid_from} onChange={e => set("valid_from", e.target.value)} />
            </FormField>
            <FormField label="Valid Till">
              <InputBox type="date" value={form.valid_till} onChange={e => set("valid_till", e.target.value)} />
            </FormField>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Financial Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField label="Proposal Amount (₹)" required>
                <InputBox type="number" step="0.01" required value={form.proposal_amount} onChange={e => handleFieldChange("proposal_amount", e.target.value)} />
              </FormField>
              <FormField label="Discount (₹)">
                <InputBox type="number" step="0.01" value={form.discount_amount} onChange={e => handleFieldChange("discount_amount", e.target.value)} />
              </FormField>
              <FormField label="Tax (₹)">
                <InputBox type="number" step="0.01" value={form.tax_amount} onChange={e => handleFieldChange("tax_amount", e.target.value)} />
              </FormField>
            </div>
            <div className="mt-3 p-3 bg-blue-50 rounded-xl text-right">
              <span className="text-sm font-semibold text-blue-700">Final Amount: ₹ {finalAmount.toLocaleString()}</span>
            </div>
          </div>

          <FormField label="Remarks">
            <TextArea rows={2} value={form.remarks} onChange={e => set("remarks", e.target.value)} placeholder="Terms, conditions, notes..." />
          </FormField>

          {selectedLead && (
            <div className="mt-2 p-3 bg-slate-50 rounded-xl text-sm text-slate-600">
              <p className="font-semibold">Proposal for: {selectedLead.company_name}</p>
              <p className="text-xs mt-0.5">Contact: {selectedLead.contact_person} • {selectedLead.email || "No email"} • {selectedLead.mobile || "No phone"}</p>
            </div>
          )}
        </form>

        <div className="px-7 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : <><Plus size={14} />Create Proposal</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Proposals Page (with Auto-Refresh) ───────────────────────────────

function ProposalsPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";

  const [proposals, setProposals] = useState([]);
  const [leads, setLeads] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterProduct, setFilterProduct] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);

  const activeFilters = [filterStatus, filterProduct].filter(Boolean).length;

  const loadProposals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page, limit: 10, search,
        ...(filterStatus && { status: filterStatus }),
        ...(filterProduct && { product_id: filterProduct }),
      });
      const res = await axiosClient.get(`/proposals/?${params}`);
      setProposals(res.data.data || []);
      setPagination(res.data.pagination || null);
      setApiAvailable(true);
    } catch (err) {
      console.error("Proposals API error:", err);
      if (err.response?.status === 404) {
        setApiAvailable(false);
        toast.error("Proposals module not ready. Please implement backend proposals endpoints.");
      } else {
        toast.error("Failed to load proposals");
      }
      setProposals([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterStatus, filterProduct]);

  const loadLeads = useCallback(async () => {
    try {
      const res = await axiosClient.get("/leads/?limit=100");
      setLeads(res.data.data || []);
    } catch (err) {
      console.error("Failed to load leads", err);
      if (err.response?.status === 422) {
        try {
          const fallbackRes = await axiosClient.get("/leads/");
          setLeads(fallbackRes.data.data || []);
        } catch (e) {
          toast.error("Could not load leads");
        }
      }
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const res = await axiosClient.get("/masters/products");
      setProducts(res.data.data || []);
    } catch (err) {
      console.error("Failed to load products", err);
    }
  }, []);

  useEffect(() => {
    loadProposals();
    loadLeads();
    loadProducts();
  }, [loadProposals, loadLeads, loadProducts]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearFilters = () => {
    setFilterStatus(""); setFilterProduct(""); setPage(1);
  };

  // ─── AUTO-REFRESH HANDLERS ───────────────────────────────────────────────
  const handleProposalCreated = async () => {
    await loadProposals();
    setPage(1);
  };

  const handleProposalUpdated = async () => {
    await loadProposals();
  };

  const handleProposalDeleted = async (id) => {
    await loadProposals();
    if (selectedProposal?.proposal_id === id) setSelectedProposal(null);
  };

  const getLeadName = (leadId) => {
    const lead = leads.find(l => l.lead_id === leadId);
    return lead ? lead.company_name : "—";
  };

  const getProductName = (productId) => {
    const product = products.find(p => p.product_id === productId);
    return product ? product.product_name : "—";
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString();
  };

  const formatCurrency = (amount) => {
    if (!amount) return "₹ 0";
    return `₹ ${parseFloat(amount).toLocaleString()}`;
  };

  if (!apiAvailable && !loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Proposals</h1>
            <p className="text-sm text-slate-400 mt-0.5">Manage proposal records, values and status</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
          >
            <Plus size={16} /> Create Proposal
          </button>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center">
          <AlertCircle size={48} className="mx-auto text-yellow-600 mb-3" />
          <h3 className="text-lg font-semibold text-yellow-800">Proposals API Not Available</h3>
          <p className="text-yellow-700 mt-2 max-w-md mx-auto">
            The backend proposals endpoints (GET /proposals/, POST /proposals/, etc.) are not implemented yet.
            Please create the necessary routes in your FastAPI backend.
          </p>
          <button onClick={() => { setApiAvailable(true); loadProposals(); }} className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition">
            Retry
          </button>
        </div>
        {showCreateModal && (
          <ProposalModal
            onClose={() => setShowCreateModal(false)}
            onCreated={handleProposalCreated}
            leads={leads}
            products={products}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Proposals</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {pagination?.total ?? "—"} total proposals · Manage proposal records, values and status
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
        >
          <Plus size={16} /> Create Proposal
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-350" />
            <input
              type="text"
              placeholder="Search proposals (number, title, lead)..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 transition"
            />
            {searchInput && (
              <button onClick={() => setSearchInput("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500">
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(f => !f)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition
              ${showFilters || activeFilters > 0 ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`}
          >
            <Filter size={15} /> Filters
            {activeFilters > 0 && (
              <span className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{activeFilters}</span>
            )}
          </button>
          <button onClick={loadProposals} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition">
            <RefreshCcw size={15} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
            <SelectBox value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Statuses</option>
              {Object.entries(PROPOSAL_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterProduct} onChange={e => { setFilterProduct(e.target.value); setPage(1); }} className="w-48 text-sm py-2">
              <option value="">All Products</option>
              {products.map(p => <option key={p.product_id} value={p.product_id}>{p.product_name}</option>)}
            </SelectBox>
            {activeFilters > 0 && (
              <button onClick={clearFilters} className="px-3 py-2 text-xs font-semibold text-red-500 border border-red-200 rounded-xl bg-red-50 hover:bg-red-100 transition">
                Clear All
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Proposal #</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Lead</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Product</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Amount</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Final</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Valid Till</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Status</th>
                <th className="px-5 py-3.5 text-xs font-bold text-slate-400 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                  </tr>
                ))
              ) : proposals.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <AlertCircle size={32} className="mx-auto text-slate-200 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No proposals found</p>
                    <p className="text-slate-300 text-xs mt-1">Create your first proposal using the button above</p>
                  </td>
                </tr>
              ) : (
                proposals.map((proposal) => (
                  <tr key={proposal.proposal_id} className="hover:bg-blue-50/30 transition group cursor-pointer" onClick={() => setSelectedProposal(proposal)}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xs">
                          <FileText size={14} />
                        </div>
                        <span className="font-mono text-sm font-medium text-slate-700">{proposal.proposal_number}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{getLeadName(proposal.lead_id)}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{getProductName(proposal.product_id)}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{formatCurrency(proposal.proposal_amount)}</td>
                    <td className="px-5 py-4 text-sm font-semibold text-blue-600">{formatCurrency(proposal.final_amount)}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{formatDate(proposal.valid_till)}</td>
                    <td className="px-5 py-4"><StatusBadge status={proposal.proposal_status} /></td>
                    <td className="px-5 py-4 text-right opacity-0 group-hover:opacity-100 transition">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={e => { e.stopPropagation(); setSelectedProposal(proposal); }} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50" title="View/Edit"><Eye size={15} /></button>
                        {isAdminOrManager && (
                          <button onClick={async (e) => {
                            e.stopPropagation();
                            if (!window.confirm(`Delete proposal "${proposal.proposal_number}"?`)) return;
                            try {
                              await axiosClient.delete(`/proposals/${proposal.proposal_id}`);
                              await handleProposalDeleted(proposal.proposal_id);
                              toast.success("Proposal deleted");
                            } catch { toast.error("Delete failed"); }
                          }} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" title="Delete"><Trash2 size={15} /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
            <p className="text-xs text-slate-400">Showing {((page-1)*10)+1}–{Math.min(page*10, pagination.total)} of {pagination.total}</p>
            <div className="flex gap-1">
              <button disabled={page===1} onClick={()=>setPage(p=>p-1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={16}/></button>
              {Array.from({ length: Math.min(pagination.pages, 7) }, (_,i) => {
                const p = i+1;
                return <button key={p} onClick={()=>setPage(p)} className={`w-8 h-8 rounded-lg text-sm font-medium ${page===p?"bg-blue-600 text-white":"text-slate-500 hover:bg-slate-100"}`}>{p}</button>;
              })}
              <button disabled={page>=pagination.pages} onClick={()=>setPage(p=>p+1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronRight size={16}/></button>
            </div>
          </div>
        )}
      </div>

      {showCreateModal && <ProposalModal onClose={()=>setShowCreateModal(false)} onCreated={handleProposalCreated} leads={leads} products={products} />}
      {selectedProposal && <ProposalDrawer proposal={selectedProposal} onClose={()=>setSelectedProposal(null)} onUpdate={handleProposalUpdated} onDelete={handleProposalDeleted} leads={leads} products={products} isAdminOrManager={isAdminOrManager} />}
    </div>
  );
}

export default ProposalsPage;