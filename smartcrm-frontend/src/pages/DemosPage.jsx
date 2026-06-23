import { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { 
  Plus, Search, RefreshCcw, Edit2, Trash2, Eye, X, CheckCircle, 
  AlertCircle, Calendar, Clock, User, Filter, ChevronLeft, ChevronRight,
  Video, MapPin, Link, Phone, Check, XCircle, Repeat, Calendar as CalendarIcon
} from "lucide-react";
import toast from "react-hot-toast";

// ─── Constants ─────────────────────────────────────────────────────────────

const DEMO_MODES = [
  { value: "ONLINE", label: "💻 Online", color: "bg-blue-100 text-blue-700" },
  { value: "OFFLINE", label: "🏢 Offline", color: "bg-purple-100 text-purple-700" },
  { value: "PHONE", label: "📞 Phone", color: "bg-green-100 text-green-700" },
];

const DEMO_STATUS = {
  SCHEDULED:   { label: "Scheduled",   color: "bg-blue-100 text-blue-700 border-blue-200",     icon: Calendar    },
  COMPLETED:   { label: "Completed",   color: "bg-green-100 text-green-700 border-green-200",   icon: CheckCircle },
  RESCHEDULED: { label: "Rescheduled", color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Repeat     },
  CANCELLED:   { label: "Cancelled",   color: "bg-red-100 text-red-700 border-red-200",          icon: XCircle    },
  NO_SHOW:     { label: "No Show",     color: "bg-gray-100 text-gray-600 border-gray-200",       icon: X          },
};

const EMPTY_FORM = {
  lead_id: "",
  demo_title: "SolarNova Product Demo",
  demo_product_id: "",
  demo_date: "",
  demo_start_time: "",
  demo_end_time: "",
  demo_mode: "ONLINE",
  meeting_link: "",
  location: "",
  demo_status: "SCHEDULED",
  demo_feedback: "",
  next_step: "",
  demo_given_by: "",
};

// ─── Reusable UI Components ────────────────────────────────────────────────

function StatusBadge({ status }) {
  const cfg = DEMO_STATUS[status] || DEMO_STATUS.SCHEDULED;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function ModeBadge({ mode }) {
  const cfg = DEMO_MODES.find(m => m.value === mode) || DEMO_MODES[0];
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
      {cfg.label}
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

// ─── Demo Detail / Edit Drawer ─────────────────────────────────────────────

function DemoDrawer({ demo, onClose, onUpdate, onDelete, leads, users, isAdminOrManager }) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...demo });

  useEffect(() => { setForm({ ...demo }); setEditMode(false); }, [demo]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.demo_product_id === "" || payload.demo_product_id == null) payload.demo_product_id = null;
      if (payload.demo_end_time === "") payload.demo_end_time = null;
      if (payload.meeting_link === "") payload.meeting_link = null;
      if (payload.location === "") payload.location = null;
      if (payload.demo_given_by === "" || payload.demo_given_by == null) payload.demo_given_by = null;
      if (payload.demo_feedback === "") payload.demo_feedback = null;
      if (payload.next_step === "") payload.next_step = null;

      const res = await axiosClient.put(`/demos/${demo.demo_id}`, payload);
      const updated = res.data?.data || res.data;
      toast.success("Demo updated");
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
    if (!window.confirm(`Delete demo "${demo.demo_title}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/demos/${demo.demo_id}`);
      toast.success("Demo deleted");
      onDelete(demo.demo_id);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Delete failed");
    }
  };

  const associatedLead = leads.find(l => l.lead_id === demo.lead_id);
  const assignedUser = users.find(u => u.user_id === demo.demo_given_by);

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-sm">
              <Video size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">{demo.demo_title}</h2>
              <p className="text-xs text-slate-400">Demo #{demo.demo_id}</p>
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
              <button onClick={() => { setEditMode(false); setForm({ ...demo }); }}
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
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Status</p>
              {editMode ? (
                <SelectBox value={form.demo_status || "SCHEDULED"} onChange={e => set("demo_status", e.target.value)}>
                  {Object.entries(DEMO_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              ) : (
                <StatusBadge status={demo.demo_status} />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Mode</p>
              {editMode ? (
                <SelectBox value={form.demo_mode || "ONLINE"} onChange={e => set("demo_mode", e.target.value)}>
                  {DEMO_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </SelectBox>
              ) : (
                <ModeBadge mode={demo.demo_mode} />
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Demo Title</p>
            {editMode ? (
              <InputBox value={form.demo_title || ""} onChange={e => set("demo_title", e.target.value)} />
            ) : (
              <p className="text-sm text-slate-700">{demo.demo_title || "—"}</p>
            )}
          </div>

          {(!editMode && demo.demo_product_id) && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Product</p>
              <p className="text-sm text-slate-700">Product ID: {demo.demo_product_id}</p>
            </div>
          )}
          {editMode && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Product (Optional)</p>
              <InputBox 
                type="number" 
                value={form.demo_product_id ?? ""} 
                onChange={e => set("demo_product_id", e.target.value)}
                placeholder="Product ID (if any)"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Demo Date</p>
              {editMode ? (
                <InputBox type="date" value={form.demo_date || ""} onChange={e => set("demo_date", e.target.value)} />
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <CalendarIcon size={14} className="text-slate-400" />
                  {demo.demo_date ? new Date(demo.demo_date).toLocaleDateString() : "—"}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Start Time</p>
              {editMode ? (
                <InputBox type="time" value={form.demo_start_time || ""} onChange={e => set("demo_start_time", e.target.value)} />
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <Clock size={14} className="text-slate-400" />
                  {demo.demo_start_time || "—"}
                </div>
              )}
            </div>
          </div>

          {(editMode || demo.demo_end_time) && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">End Time</p>
              {editMode ? (
                <InputBox type="time" value={form.demo_end_time || ""} onChange={e => set("demo_end_time", e.target.value)} />
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <Clock size={14} className="text-slate-400" />
                  {demo.demo_end_time || "—"}
                </div>
              )}
            </div>
          )}

          {(editMode || demo.demo_mode === "ONLINE") && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Meeting Link</p>
              {editMode ? (
                <InputBox type="url" value={form.meeting_link || ""} onChange={e => set("meeting_link", e.target.value)} placeholder="https://meet.google.com/..." />
              ) : (
                demo.meeting_link ? (
                  <a href={demo.meeting_link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                    <Link size={14} /> {demo.meeting_link}
                  </a>
                ) : <span className="text-sm text-slate-400 italic">—</span>
              )}
            </div>
          )}

          {(editMode || demo.demo_mode === "OFFLINE") && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Location</p>
              {editMode ? (
                <InputBox value={form.location || ""} onChange={e => set("location", e.target.value)} placeholder="Office address, conference room..." />
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-700">
                  <MapPin size={14} className="text-slate-400" />
                  {demo.location || <span className="text-slate-400 italic">—</span>}
                </div>
              )}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Demo Given By</p>
            {editMode ? (
              <SelectBox value={form.demo_given_by ?? ""} onChange={e => set("demo_given_by", e.target.value ? parseInt(e.target.value) : null)}>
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

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Feedback / Notes</p>
            {editMode ? (
              <TextArea rows={4} value={form.demo_feedback || ""} onChange={e => set("demo_feedback", e.target.value)} placeholder="Demo feedback, client responses..." />
            ) : (
              <div className="bg-slate-50 rounded-xl p-4 text-sm text-slate-600 min-h-[80px]">
                {demo.demo_feedback || <span className="text-slate-300 italic">No feedback yet</span>}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Next Steps</p>
            {editMode ? (
              <TextArea rows={2} value={form.next_step || ""} onChange={e => set("next_step", e.target.value)} placeholder="Proposal, follow-up call, etc." />
            ) : (
              <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600">
                {demo.next_step || <span className="text-slate-300 italic">No next steps defined</span>}
              </div>
            )}
          </div>

          {demo.created_at && (
            <div className="text-xs text-slate-400 border-t border-slate-100 pt-4">
              Created: {new Date(demo.created_at).toLocaleString()}
              {demo.updated_at && demo.updated_at !== demo.created_at && 
                <> • Updated: {new Date(demo.updated_at).toLocaleString()}</>}
            </div>
          )}
        </div>

        {editMode && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
            <button onClick={() => { setEditMode(false); setForm({ ...demo }); }}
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

// ─── Create Demo Modal ─────────────────────────────────────────────────────

function DemoModal({ onClose, onCreated, leads, users }) {
  const [form, setForm] = useState({ 
    ...EMPTY_FORM, 
    demo_date: new Date().toISOString().slice(0, 10),
    demo_start_time: "10:00",
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.lead_id) return toast.error("Please select a lead");
    if (!form.demo_date) return toast.error("Demo date required");
    if (!form.demo_start_time) return toast.error("Start time required");
    setSaving(true);
    try {
      const payload = { ...form };
      payload.lead_id = parseInt(payload.lead_id, 10);
      payload.demo_product_id = payload.demo_product_id === "" ? null : parseInt(payload.demo_product_id, 10);
      payload.demo_given_by = payload.demo_given_by === "" ? null : parseInt(payload.demo_given_by, 10);
      if (payload.demo_end_time === "") payload.demo_end_time = null;
      if (payload.meeting_link === "") payload.meeting_link = null;
      if (payload.location === "") payload.location = null;
      if (payload.demo_feedback === "") payload.demo_feedback = null;
      if (payload.next_step === "") payload.next_step = null;
      
      const res = await axiosClient.post("/demos/", payload);
      const created = res.data?.data || res.data;
      toast.success("Demo scheduled");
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

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Schedule Demo</h2>
            <p className="text-xs text-slate-400 mt-0.5">Schedule a SolarNova product demo for a lead</p>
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
            <FormField label="Demo Title">
              <InputBox value={form.demo_title} onChange={e => set("demo_title", e.target.value)} placeholder="SolarNova Product Demo" />
            </FormField>
            <FormField label="Demo Mode">
              <SelectBox value={form.demo_mode} onChange={e => set("demo_mode", e.target.value)}>
                {DEMO_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Status">
              <SelectBox value={form.demo_status} onChange={e => set("demo_status", e.target.value)}>
                {Object.entries(DEMO_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Demo Date" required>
              <InputBox type="date" required value={form.demo_date} onChange={e => set("demo_date", e.target.value)} />
            </FormField>
            <FormField label="Start Time" required>
              <InputBox type="time" required value={form.demo_start_time} onChange={e => set("demo_start_time", e.target.value)} />
            </FormField>
            <FormField label="End Time (Optional)">
              <InputBox type="time" value={form.demo_end_time || ""} onChange={e => set("demo_end_time", e.target.value)} />
            </FormField>
            <FormField label="Demo Given By">
              <SelectBox value={form.demo_given_by} onChange={e => set("demo_given_by", e.target.value)}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Product ID (Optional)">
              <InputBox 
                type="number" 
                value={form.demo_product_id} 
                onChange={e => set("demo_product_id", e.target.value)} 
                placeholder="e.g., 1 for SolarNova PM"
              />
            </FormField>
            {form.demo_mode === "ONLINE" && (
              <div className="md:col-span-2">
                <FormField label="Meeting Link">
                  <InputBox type="url" value={form.meeting_link} onChange={e => set("meeting_link", e.target.value)} placeholder="https://meet.google.com/..." />
                </FormField>
              </div>
            )}
            {form.demo_mode === "OFFLINE" && (
              <div className="md:col-span-2">
                <FormField label="Location">
                  <InputBox value={form.location} onChange={e => set("location", e.target.value)} placeholder="Office address, conference room..." />
                </FormField>
              </div>
            )}
            <div className="md:col-span-2">
              <FormField label="Feedback / Notes">
                <TextArea rows={2} value={form.demo_feedback} onChange={e => set("demo_feedback", e.target.value)} placeholder="Any initial notes..." />
              </FormField>
            </div>
            <div className="md:col-span-2">
              <FormField label="Next Steps">
                <TextArea rows={2} value={form.next_step} onChange={e => set("next_step", e.target.value)} placeholder="What happens after this demo?" />
              </FormField>
            </div>
          </div>
          {selectedLead && (
            <div className="mt-2 p-3 bg-blue-50 rounded-xl text-sm text-blue-700">
              <p className="font-semibold">Demo for: {selectedLead.company_name}</p>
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
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Scheduling…</> : <><Plus size={14} />Schedule Demo</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Demos Page (with Auto-Refresh) ───────────────────────────────────

function DemosPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";

  const [demos, setDemos] = useState([]);
  const [leads, setLeads] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterMode, setFilterMode] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);

  const activeFilters = [filterStatus, filterMode].filter(Boolean).length;

  const loadDemos = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (search)       params.set("search",      search);
      if (filterStatus) params.set("demo_status", filterStatus);
      if (filterMode)   params.set("demo_mode",   filterMode);

      const res = await axiosClient.get(`/demos/?${params}`);
      setDemos(res.data.data || []);
      setPagination(res.data.pagination || null);
      setApiAvailable(true);
    } catch (err) {
      console.error("Demos API error:", err);
      if (err.response?.status === 404) {
        setApiAvailable(false);
        toast.error("Demos module not ready. Please implement backend demos endpoints.");
      } else {
        toast.error(err.response?.data?.detail || "Failed to load demos");
      }
      setDemos([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterStatus, filterMode]);

  const loadLeads = useCallback(async () => {
    try {
      const res = await axiosClient.get("/leads/", { params: { page: 1, limit: 100 } });
      setLeads(res.data.data || []);
    } catch (err) {
      console.error("Failed to load leads", err);
      if (err.response?.status === 422) {
        try {
          const fallbackRes = await axiosClient.get("/leads/");
          setLeads(fallbackRes.data.data || []);
        } catch {
          setLeads([]);
        }
      } else {
        setLeads([]);
      }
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
    loadDemos();
    loadLeads();
    loadUsers();
  }, [loadDemos, loadLeads, loadUsers]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearFilters = () => { setFilterStatus(""); setFilterMode(""); setPage(1); };

  // ─── AUTO-REFRESH HANDLERS ───────────────────────────────────────────────
  const handleDemoCreated = async () => {
    await loadDemos();
    setPage(1);
  };

  const handleDemoUpdated = async () => {
    await loadDemos();
  };

  const handleDemoDeleted = async (id) => {
    await loadDemos();
    if (selectedDemo?.demo_id === id) setSelectedDemo(null);
  };

  const getLeadName = (leadId) => leads.find(l => l.lead_id === leadId)?.company_name || "—";
  const getUserName = (userId) => usersList.find(u => u.user_id === userId)?.full_name || "Unassigned";

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try { return new Date(dateStr).toLocaleDateString(); } catch { return dateStr; }
  };

  if (!apiAvailable && !loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Demos</h1>
            <p className="text-sm text-slate-400 mt-0.5">Track SolarNova product demo schedules and outcomes</p>
          </div>
          <button onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm">
            <Plus size={16} /> Schedule Demo
          </button>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center">
          <AlertCircle size={48} className="mx-auto text-yellow-600 mb-3" />
          <h3 className="text-lg font-semibold text-yellow-800">Demos API Not Available</h3>
          <p className="text-yellow-700 mt-2 max-w-md mx-auto">
            The backend demos endpoints are not fully implemented. Please ensure the updated backend router is deployed.
          </p>
          <button onClick={() => { setApiAvailable(true); loadDemos(); }} className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition">
            Retry
          </button>
        </div>
        {showCreateModal && <DemoModal onClose={() => setShowCreateModal(false)} onCreated={handleDemoCreated} leads={leads} users={usersList} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Demos</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {pagination?.total ?? "—"} total demos · Track SolarNova product demo schedules and outcomes
          </p>
        </div>
        <button onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm">
          <Plus size={16} /> Schedule Demo
        </button>
      </div>

      {/* Search & Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search demos (title, lead, feedback)..."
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
          <button onClick={loadDemos} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition">
            <RefreshCcw size={15} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
            <SelectBox value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Statuses</option>
              {Object.entries(DEMO_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterMode} onChange={e => { setFilterMode(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Modes</option>
              {DEMO_MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </SelectBox>
            {activeFilters > 0 && (
              <button onClick={clearFilters} className="px-3 py-2 text-xs font-semibold text-red-500 border border-red-200 rounded-xl bg-red-50 hover:bg-red-100 transition">
                Clear All
              </button>
            )}
          </div>
        )}
      </div>

      {/* Demos Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Demo</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Lead</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Date</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Time</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Mode</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Status</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Given By</th>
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
              ) : demos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <AlertCircle size={32} className="mx-auto text-slate-200 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No demos found</p>
                    <p className="text-slate-300 text-xs mt-1">Schedule your first demo using the button above</p>
                  </td>
                </tr>
              ) : (
                demos.map((demo) => (
                  <tr key={demo.demo_id} className="hover:bg-blue-50/30 transition group cursor-pointer" onClick={() => setSelectedDemo(demo)}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-xs">
                          <Video size={14} />
                        </div>
                        <span className="font-medium text-slate-700 text-sm">{demo.demo_title || "—"}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{getLeadName(demo.lead_id)}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-1"><CalendarIcon size={12} />{formatDate(demo.demo_date)}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-1"><Clock size={12} />{demo.demo_start_time || "—"}</span>
                    </td>
                    <td className="px-5 py-4"><ModeBadge mode={demo.demo_mode} /></td>
                    <td className="px-5 py-4"><StatusBadge status={demo.demo_status} /></td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      <span className="flex items-center gap-1"><User size={12} />{getUserName(demo.demo_given_by)}</span>
                    </td>
                    <td className="px-5 py-4 text-right opacity-0 group-hover:opacity-100 transition">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={e => { e.stopPropagation(); setSelectedDemo(demo); }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50" title="View/Edit">
                          <Eye size={15} />
                        </button>
                        {isAdminOrManager && (
                          <button onClick={async (e) => {
                            e.stopPropagation();
                            if (!window.confirm(`Delete demo "${demo.demo_title}"?`)) return;
                            try {
                              await axiosClient.delete(`/demos/${demo.demo_id}`);
                              await handleDemoDeleted(demo.demo_id);
                              toast.success("Demo deleted");
                            } catch (err) {
                              toast.error(err.response?.data?.detail || "Delete failed");
                            }
                          }} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" title="Delete">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
            <p className="text-xs text-slate-400">
              Showing <span className="font-semibold text-slate-600">{((page-1)*10)+1}–{Math.min(page*10, pagination.total)}</span> of{" "}
              <span className="font-semibold text-slate-600">{pagination.total}</span>
            </p>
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

      {showCreateModal && <DemoModal onClose={()=>setShowCreateModal(false)} onCreated={handleDemoCreated} leads={leads} users={usersList} />}
      {selectedDemo && <DemoDrawer demo={selectedDemo} onClose={()=>setSelectedDemo(null)} onUpdate={handleDemoUpdated} onDelete={handleDemoDeleted} leads={leads} users={usersList} isAdminOrManager={isAdminOrManager} />}
    </div>
  );
}

export default DemosPage;