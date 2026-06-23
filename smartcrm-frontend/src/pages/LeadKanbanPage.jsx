import { useState, useEffect, useRef, useMemo } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import {
  Trash2, Loader, AlertCircle, GripVertical, X,
  Building2, Phone, Mail, MapPin, Edit2, CheckCircle,
  Flame, Snowflake, Sun, RefreshCcw, Eye
} from "lucide-react";
import toast from "react-hot-toast";

// ─── Constants ─────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  NEW:              { label: "New",            emoji: "🆕", gradient: "from-blue-500 to-blue-600", color: "bg-blue-50 text-blue-700" },
  CONTACTED:        { label: "Contacted",      emoji: "📞", gradient: "from-indigo-500 to-indigo-600", color: "bg-indigo-50 text-indigo-700" },
  QUALIFIED:        { label: "Qualified",      emoji: "✅", gradient: "from-teal-500 to-teal-600", color: "bg-teal-50 text-teal-700" },
  DEMO_SCHEDULED:   { label: "Demo Scheduled", emoji: "📅", gradient: "from-purple-500 to-purple-600", color: "bg-purple-50 text-purple-700" },
  DEMO_DONE:        { label: "Demo Done",      emoji: "🎥", gradient: "from-pink-500 to-pink-600", color: "bg-pink-50 text-pink-700" },
  PROPOSAL_SENT:    { label: "Proposal Sent",  emoji: "📄", gradient: "from-amber-500 to-amber-600", color: "bg-amber-50 text-amber-700" },
  NEGOTIATION:      { label: "Negotiation",    emoji: "🤝", gradient: "from-orange-500 to-orange-600", color: "bg-orange-50 text-orange-700" },
  WON:              { label: "Won",            emoji: "🏆", gradient: "from-green-500 to-green-600", color: "bg-green-50 text-green-700" },
  LOST:             { label: "Lost",           emoji: "❌", gradient: "from-red-500 to-red-600", color: "bg-red-50 text-red-700" },
  NOT_INTERESTED:   { label: "Not Interested", emoji: "😞", gradient: "from-gray-500 to-gray-600", color: "bg-gray-100 text-gray-700" },
  FUTURE_FOLLOW_UP: { label: "Future Follow-up", emoji: "⏰", gradient: "from-yellow-500 to-yellow-600", color: "bg-yellow-50 text-yellow-700" },
};

const COLUMN_ORDER = [
  "NEW","CONTACTED","QUALIFIED","DEMO_SCHEDULED","DEMO_DONE",
  "PROPOSAL_SENT","NEGOTIATION","WON","LOST","NOT_INTERESTED","FUTURE_FOLLOW_UP",
];

const STATUS_OPTIONS = Object.entries(STATUS_CONFIG).map(([k, v]) => ({ value: k, label: v.label }));

const PRIORITY_STYLE = {
  HOT:  "bg-red-100 text-red-700 border-red-200",
  WARM: "bg-orange-100 text-orange-700 border-orange-200",
  COLD: "bg-blue-100 text-blue-700 border-blue-200",
};

// ─── Inline styles for custom horizontal scroll (improved) ─────────────────
const scrollStyles = `
  .kanban-scroll {
    overflow-x: auto;
    scroll-behavior: smooth;
    scrollbar-width: thin;
    scrollbar-color: #cbd5e1 #f1f5f9;
  }
  .kanban-scroll::-webkit-scrollbar {
    height: 8px;
  }
  .kanban-scroll::-webkit-scrollbar-track {
    background: #f1f5f9;
    border-radius: 12px;
  }
  .kanban-scroll::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 12px;
    transition: background 0.2s;
  }
  .kanban-scroll::-webkit-scrollbar-thumb:hover {
    background: #94a3b8;
  }
  /* Optional: smooth scroll indicator shadow when scrollable */
  .kanban-scroll {
    scroll-behavior: smooth;
  }
`;

// ─── Lead Detail Drawer ────────────────────────────────────────────────────

function LeadDrawer({ lead, onClose, onUpdate, onDelete, isAdminOrManager }) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...lead });

  useEffect(() => { setForm({ ...lead }); setEditMode(false); }, [lead]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axiosClient.put(`/leads/${lead.lead_id}`, form);
      const updated = res.data?.data || res.data;
      toast.success("Lead updated");
      onUpdate(updated);
      setEditMode(false);
    } catch {
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${lead.company_name}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/leads/${lead.lead_id}`);
      toast.success("Lead deleted");
      onDelete(lead.lead_id);
      onClose();
    } catch {
      toast.error("Delete failed");
    }
  };

  const Field = ({ label, children }) => (
    <div>
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">{label}</p>
      {children}
    </div>
  );

  const InputBox = ({ ...props }) => (
    <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none
      focus:ring-2 focus:ring-blue-500 focus:border-transparent transition" {...props} />
  );

  const SelectBox = ({ children, ...props }) => (
    <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none
      focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white" {...props}>
      {children}
    </select>
  );

  const cfg = STATUS_CONFIG[lead.lead_status] || STATUS_CONFIG.NEW;

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div
        className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col"
        style={{ animation: "drawerIn 0.22s ease-out" }}
      >
        <style>{`@keyframes drawerIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>

        <div className={`bg-gradient-to-r ${cfg.gradient} px-6 py-5 text-white`}>
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-white/70 text-xs font-medium">Lead #{lead.lead_id}</span>
                <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full font-medium">
                  {cfg.emoji} {cfg.label}
                </span>
              </div>
              <h2 className="text-lg font-bold truncate">{lead.company_name}</h2>
              <p className="text-white/70 text-sm mt-0.5">{lead.customer_type}</p>
            </div>
            <div className="flex items-center gap-1 ml-3 flex-shrink-0">
              {isAdminOrManager && !editMode && (
                <button onClick={handleDelete}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-white">
                  <Trash2 size={15} />
                </button>
              )}
              {!editMode ? (
                <button onClick={() => setEditMode(true)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-semibold transition">
                  <Edit2 size={12} /> Edit
                </button>
              ) : (
                <button onClick={() => { setEditMode(false); setForm({ ...lead }); }}
                  className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-semibold transition">
                  Cancel
                </button>
              )}
              <button onClick={onClose}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-white">
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Status</p>
              {editMode
                ? <SelectBox value={form.lead_status} onChange={e => set("lead_status", e.target.value)}>
                    {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </SelectBox>
                : <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_CONFIG[lead.lead_status]?.color || "bg-gray-100"}`}>
                    {cfg.emoji} {cfg.label}
                  </span>}
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Priority</p>
              {editMode
                ? <SelectBox value={form.lead_priority} onChange={e => set("lead_priority", e.target.value)}>
                    <option value="HOT">🔥 HOT</option>
                    <option value="WARM">☀️ WARM</option>
                    <option value="COLD">❄️ COLD</option>
                  </SelectBox>
                : <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${PRIORITY_STYLE[lead.lead_priority] || "bg-gray-100 text-gray-600"}`}>
                    {lead.lead_priority === "HOT" ? "🔥" : lead.lead_priority === "WARM" ? "☀️" : "❄️"} {lead.lead_priority}
                  </span>}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Contact</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Contact Person">
                {editMode
                  ? <InputBox value={form.contact_person || ""} onChange={e => set("contact_person", e.target.value)} />
                  : <p className="text-sm font-medium text-slate-800">{lead.contact_person || "—"}</p>}
              </Field>
              <Field label="Mobile">
                {editMode
                  ? <InputBox value={form.mobile || ""} onChange={e => set("mobile", e.target.value)} />
                  : lead.mobile
                    ? <a href={`tel:${lead.mobile}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1"><Phone size={12}/>{lead.mobile}</a>
                    : <p className="text-sm text-slate-400">—</p>}
              </Field>
              <div className="col-span-2">
                <Field label="Email">
                  {editMode
                    ? <InputBox type="email" value={form.email || ""} onChange={e => set("email", e.target.value)} />
                    : lead.email
                      ? <a href={`mailto:${lead.email}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1"><Mail size={12}/>{lead.email}</a>
                      : <p className="text-sm text-slate-400">—</p>}
                </Field>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Company</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Field label="Company Name">
                  {editMode
                    ? <InputBox value={form.company_name || ""} onChange={e => set("company_name", e.target.value)} />
                    : <p className="text-sm font-semibold text-slate-800">{lead.company_name}</p>}
                </Field>
              </div>
              <Field label="Customer Type">
                {editMode
                  ? <SelectBox value={form.customer_type} onChange={e => set("customer_type", e.target.value)}>
                      {["EPC","SOLAR_DEVELOPER","O_AND_M","UTILITY","DISTRIBUTOR","OTHER"].map(t =>
                        <option key={t} value={t}>{t}</option>)}
                    </SelectBox>
                  : <p className="text-sm text-slate-700">{lead.customer_type || "—"}</p>}
              </Field>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Location</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="City">
                {editMode
                  ? <InputBox value={form.city || ""} onChange={e => set("city", e.target.value)} />
                  : <p className="text-sm text-slate-700">{lead.city || "—"}</p>}
              </Field>
              <Field label="State">
                {editMode
                  ? <InputBox value={form.state || ""} onChange={e => set("state", e.target.value)} />
                  : <p className="text-sm text-slate-700">{lead.state || "—"}</p>}
              </Field>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Notes</p>
            {editMode
              ? <textarea rows={4} value={form.notes || ""} onChange={e => set("notes", e.target.value)}
                  placeholder="Add notes…"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
                    focus:ring-2 focus:ring-blue-500 transition resize-none" />
              : <div className="bg-slate-50 rounded-xl p-4 text-sm text-slate-600 min-h-[70px]">
                  {lead.notes || <span className="text-slate-300 italic">No notes</span>}
                </div>}
          </div>

          {!editMode && (lead.created_at || lead.updated_at) && (
            <div className="text-xs text-slate-400 border-t border-slate-100 pt-4 space-y-1">
              {lead.created_at && <p>Created: {new Date(lead.created_at).toLocaleDateString("en-IN", { day:"numeric",month:"short",year:"numeric" })}</p>}
              {lead.updated_at && <p>Updated: {new Date(lead.updated_at).toLocaleDateString("en-IN", { day:"numeric",month:"short",year:"numeric" })}</p>}
            </div>
          )}
        </div>

        {editMode && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
            <button onClick={() => { setEditMode(false); setForm({ ...lead }); }}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">
              Discard
            </button>
            <button onClick={handleSave} disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
              {saving
                ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Saving…</>
                : <><CheckCircle size={14}/>Save Changes</>}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Kanban Card (improved UI) ───────────────────────────────────────────

function KanbanCard({ lead, provided, snapshot, onOpen, onDelete, isAdminOrManager }) {
  return (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      onClick={() => onOpen(lead)}
      className={`bg-white/80 backdrop-blur-sm rounded-xl border p-3.5 cursor-pointer
        hover:shadow-lg hover:border-blue-200 transition-all duration-200 group
        ${snapshot.isDragging ? "shadow-xl rotate-1 border-blue-300 bg-white scale-[1.02]" : "border-slate-200"}`}
    >
      <div className="flex items-start gap-2">
        <div
          {...provided.dragHandleProps}
          className="mt-0.5 flex-shrink-0 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition"
          onClick={e => e.stopPropagation()}
        >
          <GripVertical size={14} className="text-slate-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <p className="font-semibold text-slate-800 text-sm leading-tight truncate flex-1">
              {lead.company_name}
            </p>
            <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition">
              <button
                onClick={e => { e.stopPropagation(); onOpen(lead); }}
                className="p-1 rounded text-slate-400 hover:text-blue-600 transition"
              >
                <Eye size={13} />
              </button>
              {isAdminOrManager && (
                <button
                  onClick={e => { e.stopPropagation(); onDelete(lead.lead_id, lead.company_name); }}
                  className="p-1 rounded text-slate-400 hover:text-red-500 transition"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {lead.contact_person || "No contact"}
          </p>
          <div className="flex items-center gap-2 mt-2">
            {lead.city && (
              <span className="flex items-center gap-0.5 text-xs text-slate-500">
                <MapPin size={9} /> {lead.city}
              </span>
            )}
            <span className={`ml-auto px-2 py-0.5 rounded-full text-xs font-semibold
              ${lead.lead_priority === "HOT" ? "bg-red-100 text-red-600" :
                lead.lead_priority === "WARM" ? "bg-orange-100 text-orange-600" :
                "bg-blue-100 text-blue-600"}`}>
              {lead.lead_priority === "HOT" ? "🔥" : lead.lead_priority === "WARM" ? "☀️" : "❄️"} {lead.lead_priority}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page (with AUTO-REFRESH) ─────────────────────────────────────────

function LeadKanbanPage() {
  const [leadsByStatus, setLeadsByStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";
  const scrollRef = useRef(null);

  const fetchKanban = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axiosClient.get("/leads/kanban");
      if (response.data.status === "success") {
        setLeadsByStatus(response.data.data);
      } else {
        throw new Error("Invalid response");
      }
    } catch (err) {
      setError(err.message || "Failed to load");
      toast.error("Could not load Kanban board");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchKanban(); }, []);

  // --- FILTER LEADS BY SEARCH TERM (local, no API call) ---
  const filteredLeadsByStatus = useMemo(() => {
    if (!searchTerm.trim()) return leadsByStatus;
    const lowerTerm = searchTerm.toLowerCase();
    const filtered = {};
    for (const [status, leads] of Object.entries(leadsByStatus)) {
      filtered[status] = leads.filter(lead =>
        (lead.company_name || "").toLowerCase().includes(lowerTerm) ||
        (lead.contact_person || "").toLowerCase().includes(lowerTerm) ||
        (lead.city || "").toLowerCase().includes(lowerTerm)
      );
    }
    return filtered;
  }, [leadsByStatus, searchTerm]);

  // ─── AUTO-REFRESH HANDLERS ───────────────────────────────────────────────
  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination || source.droppableId === destination.droppableId) return;

    const newStatus = destination.droppableId;
    const leadId = parseInt(draggableId, 10);
    const sourceStatus = source.droppableId;
    const movedLead = leadsByStatus[sourceStatus]?.find(l => l.lead_id === leadId);
    if (!movedLead) return;

    // Optimistic update
    setLeadsByStatus(prev => ({
      ...prev,
      [sourceStatus]: prev[sourceStatus].filter(l => l.lead_id !== leadId),
      [newStatus]: [{ ...movedLead, lead_status: newStatus }, ...(prev[newStatus] || [])],
    }));

    if (selectedLead?.lead_id === leadId) {
      setSelectedLead(l => ({ ...l, lead_status: newStatus }));
    }

    try {
      await axiosClient.put(`/leads/${leadId}`, { lead_status: newStatus });
      toast.success(`Moved to ${STATUS_CONFIG[newStatus]?.label || newStatus}`);
      await fetchKanban(); // Auto-refresh after move
    } catch {
      // Revert optimistic update
      setLeadsByStatus(prev => ({
        ...prev,
        [sourceStatus]: [movedLead, ...(prev[sourceStatus] || [])],
        [newStatus]: prev[newStatus].filter(l => l.lead_id !== leadId),
      }));
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (leadId, leadName) => {
    if (!window.confirm(`Delete "${leadName}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/leads/${leadId}`);
      toast.success("Lead deleted");
      await fetchKanban(); // Auto-refresh after delete
      if (selectedLead?.lead_id === leadId) setSelectedLead(null);
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleLeadUpdated = async (updated) => {
    await fetchKanban(); // Auto-refresh after update
    setSelectedLead(updated);
  };

  const handleLeadDeleted = async (id) => {
    await fetchKanban(); // Auto-refresh after delete
    if (selectedLead?.lead_id === id) setSelectedLead(null);
  };

  const totalLeads = Object.values(leadsByStatus).reduce((a, arr) => a + (arr?.length || 0), 0);
  const wonCount = leadsByStatus["WON"]?.length || 0;
  const hotCount = Object.values(leadsByStatus)
    .flat().filter(l => l?.lead_priority === "HOT").length;

  if (loading) return (
    <div className="flex flex-col justify-center items-center h-96 gap-4">
      <div className="w-10 h-10 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
      <p className="text-sm text-slate-400 font-medium">Loading Kanban board…</p>
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center h-96 gap-4">
      <AlertCircle className="text-red-400" size={40} />
      <p className="text-slate-600 font-medium">{error}</p>
      <button onClick={fetchKanban}
        className="px-5 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition">
        Retry
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <style>{scrollStyles}</style>

      {/* Header with stats + search */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
            Lead Kanban
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="text-sm text-slate-500">
              {totalLeads} total leads
            </p>
            <div className="flex items-center gap-2 text-xs">
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700">🏆 {wonCount} won</span>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700">🔥 {hotCount} hot</span>
            </div>
          </div>
        </div>

        {/* Search bar + refresh */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Search leads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-2 w-64 rounded-xl border border-slate-200 bg-white text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button onClick={fetchKanban}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:shadow-sm transition">
            <RefreshCcw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Kanban Board with custom horizontal scroll */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div
          ref={scrollRef}
          className="kanban-scroll flex gap-4 pb-6"
          style={{ minHeight: "calc(100vh - 200px)" }}
        >
          {COLUMN_ORDER.map(status => {
            const leads = filteredLeadsByStatus[status] || [];
            const cfg = STATUS_CONFIG[status];
            return (
              <Droppable key={status} droppableId={status}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-shrink-0 w-80 flex flex-col rounded-2xl border transition-all duration-200
                      ${snapshot.isDraggingOver
                        ? "bg-blue-50/80 border-blue-300 shadow-md"
                        : "bg-slate-50/50 border-slate-200"}`}
                  >
                    {/* Column Header with gradient */}
                    <div className={`bg-gradient-to-r ${cfg.gradient} rounded-t-2xl px-4 py-3 text-white`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{cfg.emoji}</span>
                          <span className="font-semibold text-sm">{cfg.label}</span>
                        </div>
                        <span className="bg-white/20 backdrop-blur-sm text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                          {leads.length}
                        </span>
                      </div>
                    </div>

                    {/* Cards container */}
                    <div className="flex-1 p-3 space-y-2 overflow-y-auto" style={{ maxHeight: "calc(100vh - 280px)" }}>
                      {leads.map((lead, idx) => (
                        <Draggable key={lead.lead_id} draggableId={String(lead.lead_id)} index={idx}>
                          {(provided, snapshot) => (
                            <KanbanCard
                              lead={lead}
                              provided={provided}
                              snapshot={snapshot}
                              onOpen={setSelectedLead}
                              onDelete={handleDelete}
                              isAdminOrManager={isAdminOrManager}
                            />
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}

                      {leads.length === 0 && !snapshot.isDraggingOver && (
                        <div className="text-center text-slate-400 text-sm py-10 border-2 border-dashed border-slate-200 rounded-xl bg-white/50 backdrop-blur-sm">
                          <p className="font-medium">✨ Empty</p>
                          <p className="text-xs mt-1">Drag leads here</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>

      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onUpdate={handleLeadUpdated}
          onDelete={handleLeadDeleted}
          isAdminOrManager={isAdminOrManager}
        />
      )}
    </div>
  );
}

export default LeadKanbanPage;