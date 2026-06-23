import { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { 
  Plus, Search, RefreshCcw, Edit2, Trash2, Eye, X, CheckCircle, 
  AlertCircle, Calendar, User, Filter, ChevronLeft, ChevronRight,
  Target, DollarSign, Percent, BarChart3, TrendingUp, TrendingDown,
  Clock, Check, XCircle, Flag, Phone, Presentation, FileText, Handshake
} from "lucide-react";
import toast from "react-hot-toast";

// ─── Constants ─────────────────────────────────────────────────────────────

const DEAL_STAGES = [
  { value: "QUALIFICATION", label: "Qualification", color: "bg-gray-100 text-gray-700 border-gray-200", icon: Flag },
  { value: "DEMO", label: "Demo", color: "bg-blue-100 text-blue-700 border-blue-200", icon: Presentation },
  { value: "PROPOSAL", label: "Proposal", color: "bg-indigo-100 text-indigo-700 border-indigo-200", icon: FileText },
  { value: "NEGOTIATION", label: "Negotiation", color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Handshake },
  { value: "CLOSED_WON", label: "Closed Won", color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
  { value: "CLOSED_LOST", label: "Closed Lost", color: "bg-red-100 text-red-700 border-red-200", icon: XCircle },
];

const DEAL_STATUS = {
  OPEN: { label: "Open", color: "bg-blue-100 text-blue-700 border-blue-200", icon: Clock },
  WON: { label: "Won", color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
  LOST: { label: "Lost", color: "bg-red-100 text-red-700 border-red-200", icon: XCircle },
};

const EMPTY_FORM = {
  lead_id: "",
  deal_name: "",
  product_id: "",
  deal_value: "",
  probability_percent: "0",
  stage: "QUALIFICATION",
  expected_close_date: "",
  actual_close_date: "",
  lost_reason: "",
  assigned_to: "",
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function StageBadge({ stage }) {
  const cfg = DEAL_STAGES.find(s => s.value === stage) || DEAL_STAGES[0];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const cfg = DEAL_STATUS[status] || DEAL_STATUS.OPEN;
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

// ─── Deal Detail / Edit Drawer ─────────────────────────────────────────────

function DealDrawer({ deal, onClose, onUpdate, onDelete, leads, products, users, isAdminOrManager }) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...deal });
  const [expectedRevenue, setExpectedRevenue] = useState(0);

  useEffect(() => {
    setForm({ ...deal });
    setEditMode(false);
    const value = parseFloat(deal.deal_value) || 0;
    const prob = parseInt(deal.probability_percent) || 0;
    setExpectedRevenue(value * prob / 100);
  }, [deal]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleFieldChange = (field, value) => {
    set(field, value);
    if (field === "deal_value" || field === "probability_percent") {
      const val = parseFloat(field === "deal_value" ? value : form.deal_value) || 0;
      const prob = parseInt(field === "probability_percent" ? value : form.probability_percent) || 0;
      setExpectedRevenue(val * prob / 100);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.product_id === "") payload.product_id = null;
      if (payload.assigned_to === "") payload.assigned_to = null;
      if (payload.actual_close_date === "") payload.actual_close_date = null;
      const res = await axiosClient.put(`/deals/${deal.deal_id}`, payload);
      const updated = res.data?.data || res.data;
      toast.success("Deal updated");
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
    if (!window.confirm(`Delete deal "${deal.deal_name}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/deals/${deal.deal_id}`);
      toast.success("Deal deleted");
      onDelete(deal.deal_id);
      onClose();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const associatedLead = leads.find(l => l.lead_id === deal.lead_id);
  const associatedProduct = products.find(p => p.product_id === deal.product_id);
  const assignedUser = users.find(u => u.user_id === deal.assigned_to);

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center shadow-sm">
              <Target size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">{deal.deal_name}</h2>
              <p className="text-xs text-slate-400">Deal #{deal.deal_id}</p>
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
              <button onClick={() => { setEditMode(false); setForm({ ...deal }); setExpectedRevenue((parseFloat(deal.deal_value)||0) * (parseInt(deal.probability_percent)||0) / 100); }}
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Stage</p>
              {editMode ? (
                <SelectBox value={form.stage} onChange={e => set("stage", e.target.value)}>
                  {DEAL_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </SelectBox>
              ) : (
                <StageBadge stage={deal.stage} />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Status</p>
              {editMode ? (
                <SelectBox value={form.deal_status} onChange={e => set("deal_status", e.target.value)}>
                  {Object.entries(DEAL_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              ) : (
                <StatusBadge status={deal.deal_status} />
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Deal Name</p>
            {editMode ? (
              <InputBox value={form.deal_name} onChange={e => set("deal_name", e.target.value)} />
            ) : (
              <p className="text-sm text-slate-700">{deal.deal_name}</p>
            )}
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

          <div className="bg-slate-50 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Financials</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400">Deal Value (₹)</p>
                {editMode ? (
                  <InputBox type="number" step="0.01" value={form.deal_value} onChange={e => handleFieldChange("deal_value", e.target.value)} />
                ) : (
                  <p className="text-sm font-medium text-slate-800">₹ {parseFloat(deal.deal_value || 0).toLocaleString()}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400">Probability (%)</p>
                {editMode ? (
                  <InputBox type="number" min="0" max="100" value={form.probability_percent} onChange={e => handleFieldChange("probability_percent", e.target.value)} />
                ) : (
                  <p className="text-sm text-slate-700">{deal.probability_percent}%</p>
                )}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2">
              <p className="text-xs font-semibold text-slate-400">Expected Revenue</p>
              <p className="text-sm font-bold text-blue-600">₹ {expectedRevenue.toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Expected Close</p>
              {editMode ? (
                <InputBox type="date" value={form.expected_close_date || ""} onChange={e => set("expected_close_date", e.target.value)} />
              ) : (
                <div className="text-sm text-slate-700">{deal.expected_close_date ? new Date(deal.expected_close_date).toLocaleDateString() : "—"}</div>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Actual Close</p>
              {editMode ? (
                <InputBox type="date" value={form.actual_close_date || ""} onChange={e => set("actual_close_date", e.target.value)} />
              ) : (
                <div className="text-sm text-slate-700">{deal.actual_close_date ? new Date(deal.actual_close_date).toLocaleDateString() : "—"}</div>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Assigned To</p>
            {editMode ? (
              <SelectBox value={form.assigned_to || ""} onChange={e => set("assigned_to", e.target.value)}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
              </SelectBox>
            ) : (
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <User size={14} className="text-slate-400" />
                {assignedUser?.full_name || "Unassigned"}
              </div>
            )}
          </div>

          {deal.deal_status === "LOST" && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Lost Reason</p>
              {editMode ? (
                <TextArea rows={2} value={form.lost_reason || ""} onChange={e => set("lost_reason", e.target.value)} placeholder="Why was this deal lost?" />
              ) : (
                <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600">{deal.lost_reason || "—"}</div>
              )}
            </div>
          )}

          {deal.created_at && (
            <div className="text-xs text-slate-400 border-t border-slate-100 pt-4">
              Created: {new Date(deal.created_at).toLocaleString()}
            </div>
          )}
        </div>

        {editMode && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
            <button onClick={() => { setEditMode(false); setForm({ ...deal }); setExpectedRevenue((parseFloat(deal.deal_value)||0) * (parseInt(deal.probability_percent)||0) / 100); }}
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

// ─── Create/Edit Deal Modal ───────────────────────────────────────────────

function DealModal({ onClose, onCreated, leads, products, users }) {
  const [form, setForm] = useState({ 
    ...EMPTY_FORM, 
    expected_close_date: new Date(Date.now() + 30*24*60*60*1000).toISOString().slice(0, 10),
    deal_status: "OPEN",
  });
  const [expectedRevenue, setExpectedRevenue] = useState(0);
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const recalcRevenue = (value, prob) => {
    const val = parseFloat(value) || 0;
    const p = parseInt(prob) || 0;
    return val * p / 100;
  };

  const handleFieldChange = (field, value) => {
    set(field, value);
    if (field === "deal_value" || field === "probability_percent") {
      const val = field === "deal_value" ? value : form.deal_value;
      const prob = field === "probability_percent" ? value : form.probability_percent;
      setExpectedRevenue(recalcRevenue(val, prob));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.lead_id) return toast.error("Please select a lead");
    if (!form.deal_name) return toast.error("Deal name required");
    if (!form.deal_value) return toast.error("Deal value required");
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.product_id === "") payload.product_id = null;
      if (payload.assigned_to === "") payload.assigned_to = null;
      if (payload.actual_close_date === "") payload.actual_close_date = null;
      const res = await axiosClient.post("/deals/", payload);
      const created = res.data?.data || res.data;
      toast.success("Deal created");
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
            <h2 className="text-lg font-bold text-slate-800">Create Deal</h2>
            <p className="text-xs text-slate-400 mt-0.5">Create a sales opportunity for a lead</p>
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
            <FormField label="Deal Name" required>
              <InputBox required value={form.deal_name} onChange={e => set("deal_name", e.target.value)} placeholder="e.g., SolarNova PM Deal" />
            </FormField>
            <FormField label="Product">
              <SelectBox value={form.product_id} onChange={e => set("product_id", e.target.value)}>
                <option value="">None</option>
                {products.map(p => <option key={p.product_id} value={p.product_id}>{p.product_name}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Stage">
              <SelectBox value={form.stage} onChange={e => set("stage", e.target.value)}>
                {DEAL_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Expected Close Date">
              <InputBox type="date" value={form.expected_close_date} onChange={e => set("expected_close_date", e.target.value)} />
            </FormField>
            <FormField label="Assigned To">
              <SelectBox value={form.assigned_to} onChange={e => set("assigned_to", e.target.value)}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
              </SelectBox>
            </FormField>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Financials</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Deal Value (₹)" required>
                <InputBox type="number" step="0.01" required value={form.deal_value} onChange={e => handleFieldChange("deal_value", e.target.value)} />
              </FormField>
              <FormField label="Probability (%)">
                <InputBox type="number" min="0" max="100" value={form.probability_percent} onChange={e => handleFieldChange("probability_percent", e.target.value)} />
              </FormField>
            </div>
            <div className="mt-3 p-3 bg-blue-50 rounded-xl text-right">
              <span className="text-sm font-semibold text-blue-700">Expected Revenue: ₹ {expectedRevenue.toLocaleString()}</span>
            </div>
          </div>

          {form.stage === "CLOSED_LOST" && (
            <FormField label="Lost Reason">
              <TextArea rows={2} value={form.lost_reason} onChange={e => set("lost_reason", e.target.value)} placeholder="Why is this deal lost?" />
            </FormField>
          )}

          {selectedLead && (
            <div className="mt-2 p-3 bg-slate-50 rounded-xl text-sm text-slate-600">
              <p className="font-semibold">Deal for: {selectedLead.company_name}</p>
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
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : <><Plus size={14} />Create Deal</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Deals Page ───────────────────────────────────────────────────────

function DealsPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";

  const [deals, setDeals] = useState([]);
  const [leads, setLeads] = useState([]);
  const [products, setProducts] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [filterStage, setFilterStage] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterAssigned, setFilterAssigned] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);

  const activeFilters = [filterStage, filterStatus, filterAssigned].filter(Boolean).length;

  const loadDeals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page, limit: 10, search,
        ...(filterStage && { stage: filterStage }),
        ...(filterStatus && { status: filterStatus }),
        ...(filterAssigned && { assigned_to: filterAssigned }),
      });
      const res = await axiosClient.get(`/deals/?${params}`);
      setDeals(res.data.data || []);
      setPagination(res.data.pagination || null);
      setApiAvailable(true);
    } catch (err) {
      console.error("Deals API error:", err);
      if (err.response?.status === 404) {
        setApiAvailable(false);
        toast.error("Deals module not ready. Please implement backend deals endpoints.");
      } else {
        toast.error("Failed to load deals");
      }
      setDeals([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterStage, filterStatus, filterAssigned]);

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

  const loadUsers = useCallback(async () => {
    try {
      const res = await axiosClient.get("/users/");
      setUsersList(res.data.data || []);
    } catch (err) {
      console.error("Failed to load users", err);
    }
  }, []);

  useEffect(() => {
    loadDeals();
    loadLeads();
    loadProducts();
    loadUsers();
  }, [loadDeals, loadLeads, loadProducts, loadUsers]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearFilters = () => {
    setFilterStage(""); setFilterStatus(""); setFilterAssigned(""); setPage(1);
  };

  // ─── AUTO‑REFRESH HANDLERS ───────────────────────────────────────────────
  const handleDealCreated = async () => {
    // Reload from server and reset to page 1 so the new deal appears
    await loadDeals();
    setPage(1);
  };

  const handleDealUpdated = async () => {
    // Refresh current page to show updated data
    await loadDeals();
  };

  const handleDealDeleted = async () => {
    // Refresh current page after deletion
    await loadDeals();
    // If the deleted deal was open in the drawer, close it
    if (selectedDeal) setSelectedDeal(null);
  };

  const getLeadName = (leadId) => {
    const lead = leads.find(l => l.lead_id === leadId);
    return lead ? lead.company_name : "—";
  };

  const getUserName = (userId) => {
    const u = usersList.find(u => u.user_id === userId);
    return u ? u.full_name : "Unassigned";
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
            <h1 className="text-2xl font-bold text-slate-800">Deals</h1>
            <p className="text-sm text-slate-400 mt-0.5">Manage sales pipeline and opportunity stages</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
          >
            <Plus size={16} /> Create Deal
          </button>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center">
          <AlertCircle size={48} className="mx-auto text-yellow-600 mb-3" />
          <h3 className="text-lg font-semibold text-yellow-800">Deals API Not Available</h3>
          <p className="text-yellow-700 mt-2 max-w-md mx-auto">
            The backend deals endpoints (GET /deals/, POST /deals/, etc.) are not implemented yet.
            Please create the necessary routes in your FastAPI backend.
          </p>
          <button onClick={() => { setApiAvailable(true); loadDeals(); }} className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition">
            Retry
          </button>
        </div>
        {showCreateModal && (
          <DealModal
            onClose={() => setShowCreateModal(false)}
            onCreated={handleDealCreated}
            leads={leads}
            products={products}
            users={usersList}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Deals</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {pagination?.total ?? "—"} total deals · Manage sales pipeline and opportunity stages
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
        >
          <Plus size={16} /> Create Deal
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-350" />
            <input
              type="text"
              placeholder="Search deals (name, lead)..."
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
          <button onClick={loadDeals} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition">
            <RefreshCcw size={15} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
            <SelectBox value={filterStage} onChange={e => { setFilterStage(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Stages</option>
              {DEAL_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </SelectBox>
            <SelectBox value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="w-36 text-sm py-2">
              <option value="">All Statuses</option>
              {Object.entries(DEAL_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterAssigned} onChange={e => { setFilterAssigned(e.target.value); setPage(1); }} className="w-44 text-sm py-2">
              <option value="">All Assignees</option>
              {usersList.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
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
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Deal</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Lead</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Value (₹)</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Prob.</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Expected Rev.</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Expected Close</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Stage</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Status</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Assigned To</th>
                <th className="px-5 py-3.5 text-xs font-bold text-slate-400 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={10} className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                  </tr>
                ))
              ) : deals.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-16">
                    <AlertCircle size={32} className="mx-auto text-slate-200 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No deals found</p>
                    <p className="text-slate-300 text-xs mt-1">Create your first deal using the button above</p>
                  </td>
                </tr>
              ) : (
                deals.map((deal) => {
                  const expectedRevenue = (parseFloat(deal.deal_value) || 0) * (parseInt(deal.probability_percent) || 0) / 100;
                  return (
                    <tr key={deal.deal_id} className="hover:bg-blue-50/30 transition group cursor-pointer" onClick={() => setSelectedDeal(deal)}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs">
                            <Target size={14} />
                          </div>
                          <span className="font-medium text-slate-700 text-sm">{deal.deal_name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{getLeadName(deal.lead_id)}</td>
                      <td className="px-5 py-4 text-sm font-medium text-slate-800">{formatCurrency(deal.deal_value)}</td>
                      <td className="px-5 py-4 text-sm text-slate-600">{deal.probability_percent}%</td>
                      <td className="px-5 py-4 text-sm font-semibold text-blue-600">{formatCurrency(expectedRevenue)}</td>
                      <td className="px-5 py-4 text-sm text-slate-600">{formatDate(deal.expected_close_date)}</td>
                      <td className="px-5 py-4"><StageBadge stage={deal.stage} /></td>
                      <td className="px-5 py-4"><StatusBadge status={deal.deal_status} /></td>
                      <td className="px-5 py-4 text-sm text-slate-600"><User size={12} className="inline mr-1" />{getUserName(deal.assigned_to)}</td>
                      <td className="px-5 py-4 text-right opacity-0 group-hover:opacity-100 transition">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={e => { e.stopPropagation(); setSelectedDeal(deal); }} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50" title="View/Edit"><Eye size={15} /></button>
                          {isAdminOrManager && (
                            <button onClick={async (e) => {
                              e.stopPropagation();
                              if (!window.confirm(`Delete deal "${deal.deal_name}"?`)) return;
                              try {
                                await axiosClient.delete(`/deals/${deal.deal_id}`);
                                await handleDealDeleted();
                                toast.success("Deal deleted");
                              } catch { toast.error("Delete failed"); }
                            }} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" title="Delete"><Trash2 size={15} /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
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

      {showCreateModal && <DealModal onClose={()=>setShowCreateModal(false)} onCreated={handleDealCreated} leads={leads} products={products} users={usersList} />}
      {selectedDeal && <DealDrawer deal={selectedDeal} onClose={()=>setSelectedDeal(null)} onUpdate={handleDealUpdated} onDelete={handleDealDeleted} leads={leads} products={products} users={usersList} isAdminOrManager={isAdminOrManager} />}
    </div>
  );
}

export default DealsPage;