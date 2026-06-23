import { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { Plus, Search, RefreshCcw, Edit2, Trash2, Eye, X, CheckCircle, AlertCircle, Calendar, User, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";

// ─── Constants ─────────────────────────────────────────────────────────────

const TASK_TYPES = [
  { value: "CALL", label: "📞 Call", color: "bg-blue-100 text-blue-700" },
  { value: "EMAIL", label: "✉️ Email", color: "bg-indigo-100 text-indigo-700" },
  { value: "WHATSAPP", label: "💬 WhatsApp", color: "bg-green-100 text-green-700" },
  { value: "SEND_BROCHURE", label: "📄 Send Brochure", color: "bg-amber-100 text-amber-700" },
  { value: "SCHEDULE_DEMO", label: "🎥 Schedule Demo", color: "bg-purple-100 text-purple-700" },
  { value: "SEND_PROPOSAL", label: "📑 Send Proposal", color: "bg-pink-100 text-pink-700" },
  { value: "FOLLOW_UP_PAYMENT", label: "💰 Follow-up Payment", color: "bg-emerald-100 text-emerald-700" },
  { value: "TECHNICAL_DISCUSSION", label: "⚙️ Technical Discussion", color: "bg-slate-100 text-slate-700" },
  { value: "MANAGEMENT_MEETING", label: "👔 Management Meeting", color: "bg-rose-100 text-rose-700" },
  { value: "OTHER", label: "📌 Other", color: "bg-gray-100 text-gray-700" },
];

const TASK_STATUS = {
  PENDING: { label: "Pending", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  IN_PROGRESS: { label: "In Progress", color: "bg-blue-100 text-blue-700 border-blue-200" },
  COMPLETED: { label: "Completed", color: "bg-green-100 text-green-700 border-green-200" },
  CANCELLED: { label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200" },
  OVERDUE: { label: "Overdue", color: "bg-rose-100 text-rose-700 border-rose-200" },
};

const TASK_PRIORITY = {
  LOW: { label: "Low", icon: "🔽", color: "bg-gray-100 text-gray-600" },
  MEDIUM: { label: "Medium", icon: "🔼", color: "bg-blue-100 text-blue-600" },
  HIGH: { label: "High", icon: "⚠️", color: "bg-orange-100 text-orange-700" },
  URGENT: { label: "Urgent", icon: "🔥", color: "bg-red-100 text-red-700" },
};

const EMPTY_FORM = {
  lead_id: "",
  task_title: "",
  task_type: "CALL",
  task_description: "",
  due_date: "",
  priority: "MEDIUM",
  status: "PENDING",
  assigned_to: "",
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const cfg = TASK_STATUS[status] || TASK_STATUS.PENDING;
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const cfg = TASK_PRIORITY[priority] || TASK_PRIORITY.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
      <span>{cfg.icon}</span> {cfg.label}
    </span>
  );
}

function TypeBadge({ type }) {
  const cfg = TASK_TYPES.find(t => t.value === type) || TASK_TYPES[0];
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

// ─── Task Detail / Edit Drawer (with completed_at fix) ─────────────────────

function TaskDrawer({ task, onClose, onUpdate, onDelete, leads, users, isAdminOrManager }) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...task });

  useEffect(() => { setForm({ ...task }); setEditMode(false); }, [task]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.status === "COMPLETED") {
        payload.completed_at = new Date().toISOString();
      } else {
        payload.completed_at = null;
      }
      const res = await axiosClient.put(`/tasks/${task.task_id}`, payload);
      const updated = res.data?.data || res.data;
      toast.success("Task updated");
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
    if (!window.confirm(`Delete task "${task.task_title}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/tasks/${task.task_id}`);
      toast.success("Task deleted");
      onDelete(task.task_id);
      onClose();
    } catch (err) {
      toast.error("Delete failed");
    }
  };

  const associatedLead = leads.find(l => l.lead_id === task.lead_id);

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-sm">
              <CheckCircle size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">{task.task_title}</h2>
              <p className="text-xs text-slate-400">Task #{task.task_id}</p>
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
              <button onClick={() => { setEditMode(false); setForm({ ...task }); }}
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
                <SelectBox value={form.status} onChange={e => set("status", e.target.value)}>
                  {Object.entries(TASK_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              ) : (
                <StatusBadge status={task.status} />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Priority</p>
              {editMode ? (
                <SelectBox value={form.priority} onChange={e => set("priority", e.target.value)}>
                  {Object.entries(TASK_PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              ) : (
                <PriorityBadge priority={task.priority} />
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Task Type</p>
            {editMode ? (
              <SelectBox value={form.task_type} onChange={e => set("task_type", e.target.value)}>
                {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </SelectBox>
            ) : (
              <TypeBadge type={task.task_type} />
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Due Date</p>
            {editMode ? (
              <InputBox type="datetime-local" value={form.due_date?.slice(0, 16)} onChange={e => set("due_date", e.target.value)} />
            ) : (
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Calendar size={14} className="text-slate-400" />
                {new Date(task.due_date).toLocaleString()}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Assigned To</p>
            {editMode ? (
              <SelectBox value={form.assigned_to || ""} onChange={e => set("assigned_to", e.target.value ? parseInt(e.target.value) : null)}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
              </SelectBox>
            ) : (
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <User size={14} className="text-slate-400" />
                {users.find(u => u.user_id === task.assigned_to)?.full_name || "Unassigned"}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Description</p>
            {editMode ? (
              <TextArea rows={4} value={form.task_description || ""} onChange={e => set("task_description", e.target.value)} placeholder="Task description..." />
            ) : (
              <div className="bg-slate-50 rounded-xl p-4 text-sm text-slate-600 min-h-[80px]">
                {task.task_description || <span className="text-slate-300 italic">No description</span>}
              </div>
            )}
          </div>

          {task.created_at && (
            <div className="text-xs text-slate-400 border-t border-slate-100 pt-4">
              Created: {new Date(task.created_at).toLocaleString()}
            </div>
          )}
        </div>

        {editMode && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
            <button onClick={() => { setEditMode(false); setForm({ ...task }); }}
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

// ─── Create Task Modal (with created_at and completed_at fixes) ────────────

function TaskModal({ onClose, onCreated, leads, users }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, due_date: new Date().toISOString().slice(0, 16) });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.task_title.trim()) return toast.error("Task title required");
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.lead_id === "") payload.lead_id = null;
      if (payload.assigned_to === "") payload.assigned_to = null;
      payload.created_at = new Date().toISOString();
      if (payload.status === "COMPLETED") {
        payload.completed_at = new Date().toISOString();
      } else {
        payload.completed_at = null;
      }
      const res = await axiosClient.post("/tasks/", payload);
      const created = res.data?.data || res.data;
      toast.success("Task created");
      onCreated(created);
      onClose();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.detail || err.message || "Create failed";
      toast.error(msg);
      if (err.response?.status === 404) {
        toast.error("Tasks API not found. Please ensure backend tasks routes are implemented.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-7 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Create New Task</h2>
            <p className="text-xs text-slate-400 mt-0.5">Assign follow-ups or activities to a lead</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-7 py-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Task Title" required>
              <InputBox required value={form.task_title} onChange={e => set("task_title", e.target.value)} placeholder="e.g., Call back for demo" />
            </FormField>
            <FormField label="Task Type">
              <SelectBox value={form.task_type} onChange={e => set("task_type", e.target.value)}>
                {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Associated Lead">
              <SelectBox value={form.lead_id} onChange={e => set("lead_id", e.target.value)}>
                <option value="">None</option>
                {leads.map(l => <option key={l.lead_id} value={l.lead_id}>{l.company_name} ({l.contact_person})</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Priority">
              <SelectBox value={form.priority} onChange={e => set("priority", e.target.value)}>
                {Object.entries(TASK_PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Due Date & Time" required>
              <InputBox type="datetime-local" required value={form.due_date} onChange={e => set("due_date", e.target.value)} />
            </FormField>
            <FormField label="Assign To">
              <SelectBox value={form.assigned_to} onChange={e => set("assigned_to", e.target.value)}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}
              </SelectBox>
            </FormField>
            <div className="md:col-span-2">
              <FormField label="Description">
                <TextArea rows={3} value={form.task_description} onChange={e => set("task_description", e.target.value)} placeholder="Details about this task..." />
              </FormField>
            </div>
          </div>
        </form>

        <div className="px-7 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />Creating…</> : <><Plus size={14} />Create Task</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Tasks Page (with Auto-Refresh) ───────────────────────────────────

function TasksPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";

  const [tasks, setTasks] = useState([]);
  const [leads, setLeads] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterType, setFilterType] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [tasksApiAvailable, setTasksApiAvailable] = useState(true);

  const activeFilters = [filterStatus, filterPriority, filterType].filter(Boolean).length;

  const loadTasks = useCallback(async () => {
    setTasksLoading(true);
    try {
      const params = new URLSearchParams({
        page, limit: 10, search,
        ...(filterStatus && { status: filterStatus }),
        ...(filterPriority && { priority: filterPriority }),
        ...(filterType && { type: filterType }),
      });
      const res = await axiosClient.get(`/tasks/?${params}`);
      setTasks(res.data.data || []);
      setPagination(res.data.pagination || null);
      setTasksApiAvailable(true);
    } catch (err) {
      console.error("Tasks API error:", err);
      if (err.response?.status === 404) {
        setTasksApiAvailable(false);
        toast.error("Tasks module not ready. Please implement backend tasks endpoints.");
      } else {
        toast.error("Failed to load tasks");
      }
      setTasks([]);
    } finally {
      setTasksLoading(false);
    }
  }, [page, search, filterStatus, filterPriority, filterType]);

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
          toast.success("Leads loaded (fallback mode)");
        } catch (e) {
          toast.error("Could not load leads. Please check backend leads endpoint.");
        }
      } else {
        toast.error("Could not load leads");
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
    loadTasks();
    loadLeads();
    loadUsers();
  }, [loadTasks, loadLeads, loadUsers]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearFilters = () => {
    setFilterStatus(""); setFilterPriority(""); setFilterType(""); setPage(1);
  };

  // ─── AUTO-REFRESH HANDLERS ───────────────────────────────────────────────
  const handleTaskCreated = async () => {
    await loadTasks();
    setPage(1);
  };

  const handleTaskUpdated = async () => {
    await loadTasks();
  };

  const handleTaskDeleted = async (id) => {
    await loadTasks();
    if (selectedTask?.task_id === id) setSelectedTask(null);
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
    const d = new Date(dateStr);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  if (!tasksApiAvailable && !tasksLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Tasks</h1>
            <p className="text-sm text-slate-400 mt-0.5">Manage follow-ups, calls, demos and sales tasks</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
          >
            <Plus size={16} /> New Task
          </button>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center">
          <AlertCircle size={48} className="mx-auto text-yellow-600 mb-3" />
          <h3 className="text-lg font-semibold text-yellow-800">Tasks API Not Available</h3>
          <p className="text-yellow-700 mt-2 max-w-md mx-auto">
            The backend tasks endpoints (GET /tasks/, POST /tasks/, etc.) are not implemented yet.
            Please create the necessary routes in your FastAPI backend.
          </p>
          <button onClick={() => { setTasksApiAvailable(true); loadTasks(); }} className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition">
            Retry
          </button>
        </div>
        {showCreateModal && (
          <TaskModal
            onClose={() => setShowCreateModal(false)}
            onCreated={handleTaskCreated}
            leads={leads}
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
          <h1 className="text-2xl font-bold text-slate-800">Tasks</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {pagination?.total ?? "—"} total tasks · Manage follow-ups, calls, demos and sales tasks
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
        >
          <Plus size={16} /> New Task
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-350" />
            <input
              type="text"
              placeholder="Search tasks (title, lead, description)..."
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
          <button onClick={loadTasks} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition">
            <RefreshCcw size={15} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
            <SelectBox value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Statuses</option>
              {Object.entries(TASK_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterPriority} onChange={e => { setFilterPriority(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Priorities</option>
              {Object.entries(TASK_PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} className="w-48 text-sm py-2">
              <option value="">All Types</option>
              {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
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
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Task</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Lead</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Type</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Priority</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Due Date</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Assigned To</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Status</th>
                <th className="px-5 py-3.5 text-xs font-bold text-slate-400 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {tasksLoading ? (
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
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <AlertCircle size={32} className="mx-auto text-slate-200 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No tasks found</p>
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.task_id} className="hover:bg-blue-50/30 transition group cursor-pointer" onClick={() => setSelectedTask(task)}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xs">
                          {task.task_title?.[0]?.toUpperCase() || "T"}
                        </div>
                        <span className="font-medium text-slate-700 text-sm">{task.task_title}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{getLeadName(task.lead_id)}</td>
                    <td className="px-5 py-4"><TypeBadge type={task.task_type} /></td>
                    <td className="px-5 py-4"><PriorityBadge priority={task.priority} /></td>
                    <td className="px-5 py-4 text-sm text-slate-600 flex items-center gap-1"><Calendar size={12} />{formatDate(task.due_date)}</td>
                    <td className="px-5 py-4 text-sm text-slate-600"><User size={12} className="inline mr-1" />{getUserName(task.assigned_to)}</td>
                    <td className="px-5 py-4"><StatusBadge status={task.status} /></td>
                    <td className="px-5 py-4 text-right opacity-0 group-hover:opacity-100 transition">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={e => { e.stopPropagation(); setSelectedTask(task); }} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50" title="View/Edit"><Eye size={15} /></button>
                        {isAdminOrManager && (
                          <button onClick={async (e) => {
                            e.stopPropagation();
                            if (!window.confirm(`Delete "${task.task_title}"?`)) return;
                            try {
                              await axiosClient.delete(`/tasks/${task.task_id}`);
                              await handleTaskDeleted(task.task_id);
                              toast.success("Task deleted");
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

      {showCreateModal && <TaskModal onClose={()=>setShowCreateModal(false)} onCreated={handleTaskCreated} leads={leads} users={usersList} />}
      {selectedTask && <TaskDrawer task={selectedTask} onClose={()=>setSelectedTask(null)} onUpdate={handleTaskUpdated} onDelete={handleTaskDeleted} leads={leads} users={usersList} isAdminOrManager={isAdminOrManager} />}
    </div>
  );
}

export default TasksPage;