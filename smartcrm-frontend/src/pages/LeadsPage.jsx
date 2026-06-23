import { useEffect, useState, useCallback, useRef } from "react";
import axiosClient from "../api/axiosClient";
import * as XLSX from "xlsx";
import {
  Plus, Search, Phone, Mail, Building2, RefreshCcw,
  X, ChevronLeft, ChevronRight, Eye, Edit2,
  Trash2, AlertCircle, CheckCircle,
  Flame, Snowflake, Sun, SlidersHorizontal,
  Download, FileSpreadsheet, Upload, Loader2, Info,
  CalendarDays,
  Calendar as CalendarIcon,
  History,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Power,
  UserX,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIORITY_CONFIG = {
  HOT:  { label: "HOT",  icon: Flame,     bg: "bg-red-50",    text: "text-red-700",    border: "border-red-200"    },
  WARM: { label: "WARM", icon: Sun,       bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
  COLD: { label: "COLD", icon: Snowflake, bg: "bg-blue-50",   text: "text-blue-700",   border: "border-blue-200"   },
};

const STATUS_OPTIONS = [
  "NEW","CONTACTED","QUALIFIED","DEMO_SCHEDULED","DEMO_DONE",
  "PROPOSAL_SENT","NEGOTIATION","WON","LOST","NOT_INTERESTED","FUTURE_FOLLOW_UP","DISQUALIFIED",
];

const STATUS_STYLE = {
  NEW:              "bg-blue-50 text-blue-700 border-blue-200",
  CONTACTED:        "bg-indigo-50 text-indigo-700 border-indigo-200",
  QUALIFIED:        "bg-teal-50 text-teal-700 border-teal-200",
  DEMO_SCHEDULED:   "bg-purple-50 text-purple-700 border-purple-200",
  DEMO_DONE:        "bg-pink-50 text-pink-700 border-pink-200",
  PROPOSAL_SENT:    "bg-amber-50 text-amber-700 border-amber-200",
  NEGOTIATION:      "bg-orange-50 text-orange-700 border-orange-200",
  WON:              "bg-green-50 text-green-700 border-green-200",
  LOST:             "bg-red-50 text-red-700 border-red-200",
  NOT_INTERESTED:   "bg-gray-100 text-gray-600 border-gray-200",
  FUTURE_FOLLOW_UP: "bg-yellow-50 text-yellow-700 border-yellow-200",
  DISQUALIFIED:     "bg-slate-100 text-slate-500 border-slate-300",
};

const STATUS_LABEL = {
  NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified",
  DEMO_SCHEDULED: "Demo Scheduled", DEMO_DONE: "Demo Done",
  PROPOSAL_SENT: "Proposal Sent", NEGOTIATION: "Negotiation",
  WON: "Won", LOST: "Lost", NOT_INTERESTED: "Not Interested",
  FUTURE_FOLLOW_UP: "Future Follow-up",
  DISQUALIFIED: "Disqualified",
};

const AUTO_DEACTIVATE_STATUSES = new Set(["NOT_INTERESTED", "DISQUALIFIED"]);

const CUSTOMER_TYPES = [
  "EPC","SOLAR_DEVELOPER","O_AND_M_COMPANY","C_AND_I_CUSTOMER",
  "RESIDENTIAL_INSTALLER","CONSULTANT","MANUFACTURER","GOVERNMENT","OTHER"
];

const COMM_TYPE_CONFIG = {
  PHONE_CALL: { label: "CALL",      bg: "bg-emerald-100 text-emerald-700", icon: "📞" },
  EMAIL:      { label: "EMAIL",     bg: "bg-blue-100 text-blue-700",       icon: "✉️" },
  WHATSAPP:   { label: "WHATSAPP",  bg: "bg-green-100 text-green-700",     icon: "💬" },
  MEETING:    { label: "MEETING",   bg: "bg-purple-100 text-purple-700",   icon: "🤝" },
};

const COMMUNICATION_TYPES = [
  { value: "PHONE_CALL", label: "📞 Phone Call" },
  { value: "EMAIL",      label: "✉️ Email"       },
  { value: "WHATSAPP",   label: "💬 WhatsApp"    },
  { value: "MEETING",    label: "🤝 Meeting"     },
];

const NEXT_ACTIONS = [
  { value: "CALL_BACK",            label: "📞 Call Back"           },
  { value: "SCHEDULE_DEMO",        label: "🎥 Schedule Demo"       },
  { value: "SEND_PROPOSAL",        label: "📄 Send Proposal"       },
  { value: "SEND_QUOTATION",       label: "💰 Send Quotation"      },
  { value: "SEND_BROCHURE",        label: "📑 Send Brochure"       },
  { value: "SEND_VIDEO",           label: "🎬 Send Video"          },
  { value: "TROUBLESHOOTING_CALL", label: "🔧 Troubleshooting Call"},
  { value: "NOT_INTERESTED",       label: "🚫 Not Interested"      },
];

const DEMO_MODES = [
  { value: "ONLINE",  label: "💻 Online"  },
  { value: "OFFLINE", label: "🏢 Offline" },
  { value: "PHONE",   label: "📞 Phone"   },
];

const DEMO_STATUSES = ["SCHEDULED","COMPLETED","RESCHEDULED","CANCELLED","NO_SHOW"];

const DEMO_STATUS_STYLE = {
  SCHEDULED:   "bg-blue-50 text-blue-700 border-blue-200",
  COMPLETED:   "bg-green-50 text-green-700 border-green-200",
  RESCHEDULED: "bg-yellow-50 text-yellow-700 border-yellow-200",
  CANCELLED:   "bg-red-50 text-red-700 border-red-200",
  NO_SHOW:     "bg-gray-100 text-gray-600 border-gray-200",
};

const DEMO_MODE_CONFIG = {
  ONLINE:  { label: "💻 Online",  style: "bg-sky-50 text-sky-700 border-sky-200"         },
  OFFLINE: { label: "🏢 Offline", style: "bg-orange-50 text-orange-700 border-orange-200" },
  PHONE:   { label: "📞 Phone",   style: "bg-green-50 text-green-700 border-green-200"    },
};

const EMPTY_FORM = {
  company_name: "", contact_person: "", designation: "",
  mobile: "", alternate_mobile: "", email: "", website: "",
  customer_type: "EPC", city: "", state: "", pincode: "", address: "",
  lead_priority: "WARM", lead_status: "NEW", notes: "",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getErrorMessage = (err) => {
  if (err.response?.data?.detail) {
    const d = err.response.data.detail;
    if (Array.isArray(d)) return d.map(e => `${e.loc?.slice(-1)[0]||""}: ${e.msg}`).join("; ");
    return String(d);
  }
  return err.message || "Request failed";
};

const getNextActionLabel = (v) =>
  NEXT_ACTIONS.find(a => a.value === v)?.label || v || "—";

function getActionStatus(comm) {
  if (!comm.next_action_date) return "pending";
  const due = new Date(comm.next_action_date + (comm.next_action_time ? `T${comm.next_action_time}` : ""));
  return due < new Date() ? "overdue" : "pending";
}

// ─── UI Primitives ────────────────────────────────────────────────────────────

function PriorityBadge({ priority }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.WARM;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
      <Icon size={10} /> {cfg.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const cls = STATUS_STYLE[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function DemoStatusBadge({ status }) {
  const cls = DEMO_STATUS_STYLE[status] || "bg-gray-100 text-gray-600 border-gray-200";
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}>
      {status || "—"}
    </span>
  );
}

function DemoModeBadge({ mode }) {
  const cfg = DEMO_MODE_CONFIG[mode];
  if (!cfg) return <span className="text-xs text-slate-400">{mode || "—"}</span>;
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cfg.style}`}>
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
    <input className={`w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
      focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white
      placeholder:text-slate-300 disabled:bg-slate-50 disabled:text-slate-400 ${className}`} {...props} />
  );
}

function TextArea({ className = "", ...props }) {
  return (
    <textarea className={`w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
      focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none
      disabled:bg-slate-50 disabled:text-slate-400 ${className}`} {...props} />
  );
}

function SelectBox({ className = "", children, ...props }) {
  return (
    <select className={`w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none
      focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white
      disabled:bg-slate-50 disabled:text-slate-400 ${className}`} {...props}>
      {children}
    </select>
  );
}

// ─── Communication History Modal ──────────────────────────────────────────────
function CommunicationHistoryModal({ lead, onClose, onAddNew }) {
  const [communications, setCommunications] = useState([]);
  const [loading, setLoading]               = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`/log-communications/lead/${lead.lead_id}`);
      setCommunications(res.data.data || []);
    } catch {
      setCommunications([]);
    } finally {
      setLoading(false);
    }
  }, [lead.lead_id]);

  useEffect(() => { load(); }, [load]);

  const sorted = [...communications].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );

  const totalComms = communications.length;
  const lastComm   = sorted[0] || null;
  const latestType = lastComm
    ? COMM_TYPE_CONFIG[lastComm.communication_type]?.label || lastComm.communication_type
    : "—";
  const hasOverdue = communications.some(c => getActionStatus(c) === "overdue");

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-t-2xl px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-base flex-shrink-0">
                {lead.company_name?.[0]?.toUpperCase() || "L"}
              </div>
              <div>
                <h2 className="font-bold text-white text-base leading-tight">{lead.company_name}</h2>
                <p className="text-white/70 text-xs mt-0.5">
                  Lead ID: {lead.lead_id}
                  {lead.mobile && <> · 📞 {lead.mobile}</>}
                  {lead.email  && <> · ✉ {lead.email}</>}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/20 transition">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0 border-b border-slate-100 bg-slate-50 flex-shrink-0">
          <div className="text-center px-4 py-3 border-r border-slate-100">
            <p className="text-2xl font-bold text-slate-800">{totalComms}</p>
            <p className="text-xs text-slate-500 mt-0.5">Total Communications</p>
          </div>
          <div className="text-center px-4 py-3 border-r border-slate-100">
            <p className="text-sm font-semibold text-slate-700 mt-0.5">
              {lastComm
                ? new Date(lastComm.created_at).toLocaleString("en-IN", {
                    day: "2-digit", month: "short", year: "numeric",
                    hour: "2-digit", minute: "2-digit",
                  })
                : "—"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Last Communication</p>
          </div>
          <div className="text-center px-4 py-3">
            <p className="text-sm font-semibold text-slate-700 mt-0.5">{latestType}</p>
            <p className="text-xs text-slate-500 mt-0.5">Latest Type</p>
          </div>
        </div>

        {hasOverdue && (
          <div className="mx-6 mt-3 bg-red-50 border border-red-200 rounded-xl px-4 py-2 flex items-center gap-2 flex-shrink-0">
            <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />
            <p className="text-xs font-semibold text-red-700 flex-1">
              Next Action Pending — You have overdue follow-ups
            </p>
            <span className="text-xs font-bold bg-red-600 text-white px-2 py-0.5 rounded-full">Yes</span>
          </div>
        )}

        <div className="px-6 pt-3 flex-shrink-0">
          <button onClick={onAddNew}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition">
            <Plus size={16} /> Add New Communication
          </button>
        </div>

        <div className="px-6 pt-3 pb-2 flex items-center justify-between flex-shrink-0">
          <h3 className="text-sm font-bold text-slate-700">
            Complete Conversation History ({totalComms})
          </h3>
          <p className="text-xs text-slate-400">↕ Ordered: Newest → Oldest</p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
          {loading ? (
            <div className="text-center py-12">
              <Loader2 size={24} className="mx-auto animate-spin text-slate-300 mb-2" />
              <p className="text-xs text-slate-400">Loading history…</p>
            </div>
          ) : sorted.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare size={32} className="mx-auto text-slate-200 mb-2" />
              <p className="text-sm text-slate-400 mb-3">No communication history yet</p>
              <p className="text-xs text-slate-300">Click "Add New Communication" to log the first interaction</p>
            </div>
          ) : (
            sorted.map((comm, idx) => {
              const cfg       = COMM_TYPE_CONFIG[comm.communication_type] || COMM_TYPE_CONFIG.PHONE_CALL;
              const isOverdue = getActionStatus(comm) === "overdue";
              const num   = idx + 1;
              const total = sorted.length;
              return (
                <div key={comm.call_id || idx}
                  className={`rounded-xl border p-4 ${isOverdue ? "bg-red-50 border-red-100" : "bg-white border-slate-100"}`}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${cfg.bg}`}>
                      {cfg.icon} {cfg.label} #{comm.call_number || (total - idx)}
                    </span>
                    <span className="text-xs text-slate-400">{num} of {total}</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-2">
                    {new Date(comm.created_at).toLocaleString("en-IN", {
                      day: "2-digit", month: "long", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Summary:</p>
                  <p className="text-sm text-slate-700 mb-3 leading-relaxed whitespace-pre-wrap">{comm.call_log || "—"}</p>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">⊙ Next Action:</p>
                  <div className={`rounded-lg border px-3 py-2 flex items-center justify-between
                    ${isOverdue ? "bg-red-50 border-red-200" : "bg-slate-50 border-slate-100"}`}>
                    <span className={`text-sm font-medium ${isOverdue ? "text-red-700" : "text-slate-700"}`}>
                      {getNextActionLabel(comm.next_action)}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1
                      ${isOverdue ? "bg-red-100 text-red-700 border border-red-200" : "bg-slate-200 text-slate-600"}`}>
                      {isOverdue ? <><AlertTriangle size={10} /> OVERDUE</> : <><CheckCircle2 size={10} /> PENDING</>}
                    </span>
                  </div>
                  {comm.next_action_date && (
                    <div className={`flex items-center gap-3 mt-1.5 text-xs ${isOverdue ? "text-red-500" : "text-slate-400"}`}>
                      <span className="flex items-center gap-1"><CalendarIcon size={10} /> Due: {comm.next_action_date}</span>
                      {comm.next_action_time && (
                        <span className="flex items-center gap-1"><Clock size={10} /> at {comm.next_action_time}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Add Lead Modal ───────────────────────────────────────────────────────────
function AddLeadModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.company_name.trim()) return toast.error("Company name is required");
    setSaving(true);
    try {
      const res = await axiosClient.post("/leads/", { ...form });
      toast.success("Lead created successfully");
      onCreated(res.data?.data || res.data);
      onClose();
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally      { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div><h2 className="text-lg font-bold text-slate-800">Add Lead</h2><p className="text-xs text-slate-400 mt-0.5">Fill in the lead details below</p></div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"><X size={18}/></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Company Name" required><InputBox value={form.company_name} onChange={e=>set("company_name",e.target.value)} placeholder="e.g. SolarTech Pvt Ltd"/></FormField>
            <FormField label="Customer Type"><SelectBox value={form.customer_type} onChange={e=>set("customer_type",e.target.value)}>{CUSTOMER_TYPES.map(t=><option key={t} value={t}>{t.replace(/_/g," ")}</option>)}</SelectBox></FormField>
            <FormField label="Contact Person"><InputBox value={form.contact_person} onChange={e=>set("contact_person",e.target.value)} placeholder="Full name"/></FormField>
            <FormField label="Designation"><InputBox value={form.designation} onChange={e=>set("designation",e.target.value)} placeholder="e.g. Director"/></FormField>
            <FormField label="Mobile"><InputBox value={form.mobile} onChange={e=>set("mobile",e.target.value)} placeholder="10-digit number"/></FormField>
            <FormField label="Alternate Mobile"><InputBox value={form.alternate_mobile} onChange={e=>set("alternate_mobile",e.target.value)} placeholder="Optional"/></FormField>
            <FormField label="Email"><InputBox type="email" value={form.email} onChange={e=>set("email",e.target.value)} placeholder="email@company.com"/></FormField>
            <FormField label="Website"><InputBox value={form.website} onChange={e=>set("website",e.target.value)} placeholder="https://"/></FormField>
            <FormField label="City"><InputBox value={form.city} onChange={e=>set("city",e.target.value)} placeholder="City"/></FormField>
            <FormField label="State"><InputBox value={form.state} onChange={e=>set("state",e.target.value)} placeholder="State"/></FormField>
            <FormField label="Pincode"><InputBox value={form.pincode} onChange={e=>set("pincode",e.target.value)} placeholder="6-digit pincode"/></FormField>
            <FormField label="Lead Priority"><SelectBox value={form.lead_priority} onChange={e=>set("lead_priority",e.target.value)}><option value="HOT">🔥 HOT</option><option value="WARM">☀️ WARM</option><option value="COLD">❄️ COLD</option></SelectBox></FormField>
            <FormField label="Lead Status"><SelectBox value={form.lead_status} onChange={e=>set("lead_status",e.target.value)}>{STATUS_OPTIONS.map(s=><option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</SelectBox></FormField>
            <div className="md:col-span-2"><FormField label="Address"><TextArea rows={2} value={form.address} onChange={e=>set("address",e.target.value)} placeholder="Full address"/></FormField></div>
            <div className="md:col-span-2"><FormField label="Notes"><TextArea rows={3} value={form.notes} onChange={e=>set("notes",e.target.value)} placeholder="Any additional notes..."/></FormField></div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
            {saving?<><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Creating...</>:<><Plus size={14}/>Add Lead</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Import Excel Modal ───────────────────────────────────────────────────────
const HEADER_MAP = {
  "company_name":"company_name","contact_person":"contact_person","designation":"designation",
  "mobile":"mobile","alternate_mobile":"alternate_mobile","email":"email","website":"website",
  "customer_type":"customer_type","city":"city","state":"state","pincode":"pincode",
  "address":"address","lead_priority":"lead_priority","lead_status":"lead_status","notes":"notes",
  "company name":"company_name","company":"company_name","organisation":"company_name",
  "contact person":"contact_person","contact":"contact_person","name":"contact_person",
  "contact_name":"contact_person","contact name":"contact_person",
  "title":"designation","job title":"designation",
  "phone":"mobile","mobile number":"mobile","phone number":"mobile","phone_number":"mobile",
  "alternate mobile":"alternate_mobile","alt mobile":"alternate_mobile",
  "email address":"email","e-mail":"email",
  "web":"website","url":"website",
  "customer type":"customer_type","type":"customer_type",
  "town":"city","province":"state",
  "pin code":"pincode","zip":"pincode","zip code":"pincode",
  "priority":"lead_priority","lead priority":"lead_priority",
  "status":"lead_status","lead status":"lead_status",
  "remarks":"notes","comment":"notes","comments":"notes",
  "installed_capacity_kwp":"installed_capacity_handled","installed capacity kwp":"installed_capacity_handled",
  "number_of_installations":"monthly_project_volume","number of installations":"monthly_project_volume",
};

function normalizeHeader(h) { return String(h||"").toLowerCase().trim().replace(/\s+/g," "); }

function buildRowMapper(headers) {
  const mapping = {};
  headers.forEach((h,idx) => { const f=HEADER_MAP[normalizeHeader(h)]; if(f&&!(f in mapping)) mapping[f]=idx; });
  return (row) => {
    const lead = { ...EMPTY_FORM };
    for (const [f,idx] of Object.entries(mapping)) {
      const v = row[idx];
      if (v!==undefined && v!==null && String(v).trim()!=="") lead[f]=String(v).trim();
    }
    if (lead.lead_priority) lead.lead_priority=lead.lead_priority.toUpperCase();
    if (lead.lead_status)   lead.lead_status=lead.lead_status.toUpperCase().replace(/ /g,"_");
    if (!Object.keys(PRIORITY_CONFIG).includes(lead.lead_priority)) lead.lead_priority="WARM";
    if (!STATUS_OPTIONS.includes(lead.lead_status))                 lead.lead_status="NEW";
    if (!lead.customer_type) lead.customer_type="EPC";
    return lead;
  };
}

function ImportModal({ onClose, onImported }) {
  const [file,setFile]=useState(null);const [preview,setPreview]=useState([]);const [rows,setRows]=useState([]);
  const [headers,setHeaders]=useState([]);const [importing,setImporting]=useState(false);
  const [results,setResults]=useState(null);const [dragOver,setDragOver]=useState(false);

  const isDuplicate = async (lead) => {
    try {
      const res = await axiosClient.get(`/leads/?${new URLSearchParams({search:lead.company_name})}`);
      return (res.data.data||[]).some(ex=>ex.company_name.toLowerCase()===lead.company_name.toLowerCase()&&(ex.email===lead.email||ex.mobile===lead.mobile));
    } catch { return false; }
  };

  const parseFile = (f) => {
    if(!f) return;
    const ext=f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    if(![".xlsx",".xls",".csv"].includes(ext)){toast.error("Please upload .xlsx/.xls/.csv");return;}
    setFile(f);setResults(null);
    const reader=new FileReader();
    reader.onload=async(e)=>{
      try{
        const wb=XLSX.read(new Uint8Array(e.target.result),{type:"array"});
        const sheet=wb.Sheets[wb.SheetNames[0]];
        const allRows=XLSX.utils.sheet_to_json(sheet,{header:1,defval:""});
        if(allRows.length<2){toast.error("File is empty");return;}
        const exHdr=allRows[0],dataRows=allRows.slice(1).filter(r=>r.some(c=>String(c).trim()!==""));
        const mapper=buildRowMapper(exHdr),mapped=dataRows.map(mapper);
        setHeaders(exHdr);setRows(mapped);setPreview(mapped.slice(0,5));
      } catch(err){toast.error("Failed to parse: "+err.message);}
    };
    reader.readAsArrayBuffer(f);
  };

  const handleImport = async () => {
    if(!rows.length) return toast.error("No rows to import");
    const valid=rows.filter(r=>r.company_name.trim()),skip=rows.length-valid.length;
    if(!valid.length){toast.error("No Company Name found");return;}
    setImporting(true);
    const success=[],failed=[],dupSkip=[];
    for(let i=0;i<valid.length;i++){
      const lead=valid[i];
      if(await isDuplicate(lead)){dupSkip.push({row:lead.company_name||`Row ${i+2}`,error:"Duplicate"});continue;}
      try{success.push((await axiosClient.post("/leads/",lead)).data?.data);}
      catch(err){failed.push({row:lead.company_name||`Row ${i+2}`,error:getErrorMessage(err)});}
    }
    setImporting(false);
    setResults({success:success.length,failed:failed.length,skipped:skip+dupSkip.length,errors:[...failed,...dupSkip]});
    if(success.length>0){toast.success(`Imported ${success.length} leads`);onImported(success);}
    if(failed.length>0) toast.error(`${failed.length} rows failed`);
    if(dupSkip.length>0) toast(`Skipped ${dupSkip.length} duplicates`,{icon:"⚠️"});
  };

  const downloadTemplate = () => {
    const ws=XLSX.utils.aoa_to_sheet([["Company_Name","Contact_Name","Email","Phone_Number","Installed_Capacity_kWp","Number_of_Installations"],["SolarTech Solutions","Rajesh Mehta","rajesh@solartech.com","9876543210","100","5"]]);
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Leads");
    XLSX.writeFile(wb,"leads_import_template.xlsx");toast.success("Template downloaded");
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div><h2 className="text-lg font-bold text-slate-800">Import Leads from Excel / CSV</h2>
            <p className="text-xs text-slate-400 mt-0.5">Columns: Company_Name, Contact_Name, Email, Phone_Number, Installed_Capacity_kWp, Number_of_Installations</p></div>
          <div className="flex items-center gap-2">
            <button onClick={downloadTemplate} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition"><Download size={12}/> Download Template</button>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"><X size={18}/></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
            <Info size={20} className="text-blue-500 flex-shrink-0 mt-0.5"/>
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">How to import leads:</p>
              <ol className="list-decimal list-inside text-xs space-y-0.5 text-blue-700 ml-2">
                <li>Download the template and fill your data.</li>
                <li>Save as .xlsx/.csv and upload below.</li>
                <li>Duplicates are skipped automatically.</li>
              </ol>
            </div>
          </div>
          <div onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={()=>setDragOver(false)}
            onDrop={e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f)parseFile(f);}}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition cursor-pointer ${dragOver?"border-blue-400 bg-blue-50":"border-slate-200 hover:border-blue-300 hover:bg-slate-50"}`}
            onClick={()=>document.getElementById("excel-file-input").click()}>
            <input id="excel-file-input" type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e=>parseFile(e.target.files[0])}/>
            <Upload size={32} className={`mx-auto mb-3 ${dragOver?"text-blue-500":"text-slate-300"}`}/>
            {file?<div><p className="text-sm font-semibold text-slate-700">{file.name}</p><p className="text-xs text-slate-400 mt-1">{rows.length} rows found</p></div>
              :<div><p className="text-sm font-semibold text-slate-600">Drop file here or click to browse</p><p className="text-xs text-slate-400 mt-1">.xlsx .xls .csv</p></div>}
          </div>
          {preview.length>0&&!results&&(
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Preview ({preview.length} rows)</p>
              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50">
                    <tr>{["Company","Contact","Mobile","Email","Priority","Status"].map(h=>(
                      <th key={h} className="px-3 py-2 text-left font-semibold text-slate-500">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {preview.map((row,i)=>(
                      <tr key={i}>
                        <td className="px-3 py-2 font-medium">{row.company_name||<span className="text-red-400">MISSING</span>}</td>
                        <td className="px-3 py-2 text-slate-600">{row.contact_person||"—"}</td>
                        <td className="px-3 py-2 text-slate-600">{row.mobile||"—"}</td>
                        <td className="px-3 py-2 text-slate-600">{row.email||"—"}</td>
                        <td className="px-3 py-2"><PriorityBadge priority={row.lead_priority}/></td>
                        <td className="px-3 py-2"><StatusBadge status={row.lead_status}/></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length>5&&<p className="text-xs text-slate-400 mt-1.5 text-center">...and {rows.length-5} more</p>}
            </div>
          )}
          {results&&(
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center"><p className="text-2xl font-bold text-green-700">{results.success}</p><p className="text-xs text-green-600 mt-0.5">Imported</p></div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center"><p className="text-2xl font-bold text-red-700">{results.failed}</p><p className="text-xs text-red-600 mt-0.5">Failed</p></div>
                <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3 text-center"><p className="text-2xl font-bold text-yellow-700">{results.skipped}</p><p className="text-xs text-yellow-600 mt-0.5">Skipped</p></div>
              </div>
              {results.errors.length>0&&<div className="bg-red-50 border border-red-100 rounded-xl p-3 max-h-40 overflow-y-auto">
                <p className="text-xs font-bold text-red-700 mb-2">Issues:</p>
                {results.errors.map((e,i)=><p key={i} className="text-xs text-red-600 mb-1"><span className="font-semibold">{e.row}</span>: {e.error}</p>)}
              </div>}
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-between items-center">
          <p className="text-xs text-slate-400">{rows.length>0&&!results?`${rows.filter(r=>r.company_name.trim()).length} of ${rows.length} rows valid`:""}</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">{results?"Close":"Cancel"}</button>
            {!results&&<button onClick={handleImport} disabled={importing||!rows.filter(r=>r.company_name.trim()).length}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-60 flex items-center gap-2">
              {importing?<><Loader2 size={14} className="animate-spin"/>Importing...</>:<><FileSpreadsheet size={14}/>Import {rows.filter(r=>r.company_name.trim()).length} Lead{rows.filter(r=>r.company_name.trim()).length!==1?"s":""}</>}
            </button>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Schedule Demo Modal ──────────────────────────────────────────────────────
function ScheduleDemoModal({ lead, onClose, onSuccess, prefillData = null }) {
  const { user } = useAuth();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    demo_title:"SolarNova Product Demo", demo_product_id:"",
    demo_date:new Date().toISOString().slice(0,10), demo_start_time:"10:00",
    demo_end_time:"", demo_mode:"ONLINE", meeting_link:"", location:"",
    demo_status:"SCHEDULED", demo_given_by:"", demo_feedback:"", next_step:"",
  });

  useEffect(()=>{
    if(prefillData) setForm(f=>({...f,
      demo_date:prefillData.demo_date||f.demo_date,
      demo_start_time:prefillData.demo_start_time||f.demo_start_time,
      demo_feedback:prefillData.demo_feedback||f.demo_feedback,
    }));
  },[prefillData]);

  useEffect(()=>{axiosClient.get("/users/").then(r=>setUsers(r.data.data||[])).catch(()=>{});}, []);

  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(!form.demo_date)       return toast.error("Demo date required");
    if(!form.demo_start_time) return toast.error("Start time required");
    setLoading(true);
    try {
      const payload = {
        lead_id:Number(lead.lead_id),
        demo_title:form.demo_title||"SolarNova Product Demo",
        demo_product_id:form.demo_product_id?parseInt(form.demo_product_id):null,
        demo_date:form.demo_date, demo_start_time:form.demo_start_time,
        demo_end_time:form.demo_end_time||null, demo_mode:form.demo_mode,
        meeting_link:form.demo_mode==="ONLINE"?(form.meeting_link||null):null,
        location:form.demo_mode==="OFFLINE"?(form.location||null):null,
        demo_status:form.demo_status,
        demo_given_by:form.demo_given_by?parseInt(form.demo_given_by):null,
        demo_feedback:form.demo_feedback||null, next_step:form.next_step||null,
      };
      const res = await axiosClient.post("/demos/", payload);
      toast.success(`Demo scheduled for ${lead.company_name}!`);
      if(onSuccess) onSuccess({...res.data?.data, scheduled_date:form.demo_date, scheduled_time:form.demo_start_time});
      onClose();
    } catch(err){ toast.error(getErrorMessage(err)); }
    finally    { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div><h2 className="text-lg font-bold text-slate-800">Schedule Demo</h2>
            <p className="text-xs text-slate-400 mt-0.5">Lead: <span className="font-semibold">{lead.company_name}</span></p></div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"><X size={18}/></button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Demo Title"><InputBox value={form.demo_title} onChange={e=>set("demo_title",e.target.value)}/></FormField>
            <FormField label="Demo Mode"><SelectBox value={form.demo_mode} onChange={e=>set("demo_mode",e.target.value)}>{DEMO_MODES.map(m=><option key={m.value} value={m.value}>{m.label}</option>)}</SelectBox></FormField>
            <FormField label="Status"><SelectBox value={form.demo_status} onChange={e=>set("demo_status",e.target.value)}>{DEMO_STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</SelectBox></FormField>
            <FormField label="Demo Date" required><InputBox type="date" required value={form.demo_date} onChange={e=>set("demo_date",e.target.value)}/></FormField>
            <FormField label="Start Time" required><InputBox type="time" required value={form.demo_start_time} onChange={e=>set("demo_start_time",e.target.value)}/></FormField>
            <FormField label="End Time (Optional)"><InputBox type="time" value={form.demo_end_time||""} onChange={e=>set("demo_end_time",e.target.value)}/></FormField>
            <FormField label="Demo Given By"><SelectBox value={form.demo_given_by||""} onChange={e=>set("demo_given_by",e.target.value)}><option value="">Unassigned</option>{users.map(u=><option key={u.user_id} value={u.user_id}>{u.full_name}</option>)}</SelectBox></FormField>
            <FormField label="Product ID (Optional)"><InputBox type="number" value={form.demo_product_id} onChange={e=>set("demo_product_id",e.target.value)} placeholder="e.g., 1"/></FormField>
            {form.demo_mode==="ONLINE"&&<div className="md:col-span-2"><FormField label="Meeting Link"><InputBox type="url" value={form.meeting_link} onChange={e=>set("meeting_link",e.target.value)} placeholder="https://meet.google.com/..."/></FormField></div>}
            {form.demo_mode==="OFFLINE"&&<div className="md:col-span-2"><FormField label="Location"><InputBox value={form.location} onChange={e=>set("location",e.target.value)} placeholder="Office address..."/></FormField></div>}
            <div className="md:col-span-2"><FormField label="Feedback / Notes"><TextArea rows={2} value={form.demo_feedback} onChange={e=>set("demo_feedback",e.target.value)} placeholder="Any initial notes..."/></FormField></div>
            <div className="md:col-span-2"><FormField label="Next Steps"><TextArea rows={2} value={form.next_step} onChange={e=>set("next_step",e.target.value)} placeholder="What happens after this demo?"/></FormField></div>
          </div>
        </form>
        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">Cancel</button>
          <button onClick={handleSubmit} disabled={loading} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-60 flex items-center gap-2">
            {loading?<><Loader2 size={14} className="animate-spin"/>Scheduling...</>:<><CalendarDays size={14}/>Schedule Demo</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Log Communication Modal ──────────────────────────────────────────────────
function LogCommunicationModal({ lead, onClose, onSuccess }) {
  const [loading, setLoading]         = useState(false);
  const [callNumber, setCallNumber]   = useState(null);
  const [openDemo, setOpenDemo]       = useState(false);
  const [demoPrefill, setDemoPrefill] = useState(null);

  const [form, setForm] = useState({
    lead_id:lead.lead_id, communication_type:"PHONE_CALL", call_log:"",
    next_action:"CALL_BACK",
    next_action_date:new Date().toISOString().slice(0,10),
    next_action_time:"12:00",
  });

  useEffect(()=>{
    axiosClient.get(`/log-communications/lead/${lead.lead_id}`)
      .then(r=>setCallNumber((r.data.data||[]).length+1))
      .catch(()=>setCallNumber(1));
  },[lead.lead_id]);

  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(!form.call_log.trim()) return toast.error("Please enter call log details");

    if (form.next_action === "NOT_INTERESTED") {
      try {
        await axiosClient.put(`/leads/${lead.lead_id}`, {
          lead_status: "NOT_INTERESTED",
          is_active:   false,
        });
        toast.success("Lead marked as Not Interested and deactivated automatically");
      } catch (err) {
        toast.error("Failed to update lead: " + getErrorMessage(err));
        return;
      }
    }

    if(form.next_action==="SCHEDULE_DEMO"){
      setDemoPrefill({demo_date:form.next_action_date, demo_start_time:form.next_action_time, demo_feedback:form.call_log.substring(0,200)});
      setOpenDemo(true);
      return;
    }

    setLoading(true);
    try {
      const res = await axiosClient.post("/log-communications/", {
        lead_id:form.lead_id, communication_type:form.communication_type,
        call_log:form.call_log, next_action:form.next_action,
        next_action_date:form.next_action_date, next_action_time:form.next_action_time,
      });
      toast.success(`Call #${callNumber} logged! Next: ${getNextActionLabel(form.next_action)}`);
      onSuccess(res.data?.data);
      onClose();
    } catch(err){ toast.error(getErrorMessage(err)); }
    finally    { setLoading(false); }
  };

  const handleDemoSaved = async (demoData) => {
    try {
      await axiosClient.post("/log-communications/", {
        lead_id:form.lead_id, communication_type:form.communication_type,
        call_log:`${form.call_log}\n\n✅ Demo Scheduled for ${demoData.scheduled_date||form.next_action_date} at ${demoData.scheduled_time||form.next_action_time}`,
        next_action:"CALL_BACK",
        next_action_date:demoData.scheduled_date||form.next_action_date,
        next_action_time:demoData.scheduled_time||form.next_action_time,
      });
      toast.success(`Call #${callNumber} logged and Demo scheduled!`);
    } catch { toast.error("Demo scheduled but communication log failed"); }
    onSuccess(demoData);
    setOpenDemo(false);
    onClose();
  };

  const submitBtnCls =
    form.next_action === "SCHEDULE_DEMO"   ? "bg-emerald-600 hover:bg-emerald-700" :
    form.next_action === "NOT_INTERESTED"  ? "bg-red-600 hover:bg-red-700"         :
                                             "bg-blue-600 hover:bg-blue-700";

  return (
    <>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Log New Communication</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Lead: <span className="font-semibold">{lead.company_name}</span>
                {callNumber && <span className="ml-2 text-emerald-600 font-semibold">Call #{callNumber}</span>}
              </p>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"><X size={18}/></button>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            <FormField label="Communication Type">
              <SelectBox value={form.communication_type} onChange={e=>set("communication_type",e.target.value)}>
                {COMMUNICATION_TYPES.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}
              </SelectBox>
            </FormField>
            <FormField label="Call Log / Notes" required>
              <TextArea rows={4} value={form.call_log} onChange={e=>set("call_log",e.target.value)}
                placeholder="Describe the conversation, meeting, or interaction..."/>
            </FormField>
            <FormField label="Next Action">
              <SelectBox value={form.next_action} onChange={e=>set("next_action",e.target.value)}>
                {NEXT_ACTIONS.map(a=><option key={a.value} value={a.value}>{a.label}</option>)}
              </SelectBox>
            </FormField>
            {form.next_action === "SCHEDULE_DEMO" && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-start gap-2">
                <CalendarDays size={16} className="text-emerald-600 flex-shrink-0 mt-0.5"/>
                <p className="text-xs text-emerald-700">You'll be taken to the Demo Scheduling form. Date, time and notes will be pre-filled.</p>
              </div>
            )}
            {form.next_action === "NOT_INTERESTED" && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-start gap-2">
                <AlertCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5"/>
                <div className="text-xs text-red-700 space-y-1">
                  <p>Lead status will be set to <span className="font-bold">Not Interested</span>.</p>
                  <p className="flex items-center gap-1">
                    <Power size={11} className="text-red-500 flex-shrink-0"/>
                    <span>Lead will be <span className="font-bold">automatically deactivated</span> — no future actions will be possible until reactivated.</span>
                  </p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Due Date"><InputBox type="date" value={form.next_action_date} onChange={e=>set("next_action_date",e.target.value)}/></FormField>
              <FormField label="Due Time"><InputBox type="time" value={form.next_action_time} onChange={e=>set("next_action_time",e.target.value)}/></FormField>
            </div>
          </form>

          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
            <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">Cancel</button>
            <button onClick={handleSubmit} disabled={loading}
              className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition disabled:opacity-60 flex items-center gap-2 ${submitBtnCls}`}>
              {loading
                ? <><Loader2 size={14} className="animate-spin"/>Processing...</>
                : form.next_action === "SCHEDULE_DEMO"
                  ? <><CalendarDays size={14}/>Proceed to Schedule Demo</>
                  : form.next_action === "NOT_INTERESTED"
                    ? <><AlertCircle size={14}/>Mark Not Interested & Deactivate</>
                    : <><Phone size={14}/>Log Communication</>}
            </button>
          </div>
        </div>
      </div>
      {openDemo && (
        <ScheduleDemoModal lead={lead} prefillData={demoPrefill}
          onClose={()=>setOpenDemo(false)} onSuccess={handleDemoSaved}/>
      )}
    </>
  );
}

// ─── Demo Schedules Table ─────────────────────────────────────────────────────
function DemoSchedulesTable({ demos, loading, users }) {
  const getUserName = (id) => {
    if (!id && id !== 0) return "—";
    const u = users.find(u => String(u.user_id) === String(id));
    return u ? u.full_name : `#${id}`;
  };

  const fmtDate = (d) => d
    ? new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })
    : "—";

  const fmtDateTime = (d) => d
    ? new Date(d).toLocaleString("en-IN", { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" })
    : "—";

  const COLS = [
    { key:"demo_id",         label:"Demo ID"      },
    { key:"lead_id",         label:"Lead ID"      },
    { key:"demo_title",      label:"Title"        },
    { key:"demo_product_id", label:"Product ID"   },
    { key:"demo_date",       label:"Date"         },
    { key:"demo_start_time", label:"Start"        },
    { key:"demo_end_time",   label:"End"          },
    { key:"demo_mode",       label:"Mode"         },
    { key:"meeting_link",    label:"Meeting Link" },
    { key:"location",        label:"Location"     },
    { key:"demo_status",     label:"Status"       },
    { key:"demo_given_by",   label:"Given By"     },
    { key:"demo_feedback",   label:"Feedback"     },
    { key:"next_step",       label:"Next Step"    },
    { key:"created_by",      label:"Created By"   },
    { key:"created_at",      label:"Created At"   },
    { key:"updated_at",      label:"Updated At"   },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[1800px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              {COLS.map(c => (
                <th key={c.key} className="px-4 py-3.5 text-left text-xs font-bold text-slate-400 uppercase whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              Array.from({length:5}).map((_,i) => (
                <tr key={i} className="animate-pulse">
                  {COLS.map((_,j) => (
                    <td key={j} className="px-4 py-4"><div className="h-3.5 bg-slate-100 rounded-full"></div></td>
                  ))}
                </tr>
              ))
            ) : demos.length === 0 ? (
              <tr>
                <td colSpan={COLS.length} className="text-center py-16">
                  <CalendarDays size={32} className="mx-auto text-slate-200 mb-3"/>
                  <p className="text-slate-400 text-sm font-medium">No demo schedules found</p>
                  <p className="text-slate-300 text-xs mt-1">Scheduled demos will appear here</p>
                </td>
              </tr>
            ) : (
              demos.map(demo => (
                <tr key={demo.demo_id} className="hover:bg-blue-50/30 transition">
                  <td className="px-4 py-3.5 text-xs font-mono text-slate-500 whitespace-nowrap">#{demo.demo_id}</td>
                  <td className="px-4 py-3.5 text-xs font-mono text-slate-500 whitespace-nowrap">#{demo.lead_id}</td>
                  <td className="px-4 py-3.5 max-w-[180px]"><p className="text-sm font-medium text-slate-700 truncate" title={demo.demo_title}>{demo.demo_title || "—"}</p></td>
                  <td className="px-4 py-3.5 text-sm text-slate-600 text-center">{demo.demo_product_id ?? <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">{fmtDate(demo.demo_date)}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {demo.demo_start_time ? <span className="flex items-center gap-1 text-sm text-slate-700"><Clock size={11} className="text-slate-400"/>{demo.demo_start_time}</span> : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {demo.demo_end_time ? <span className="flex items-center gap-1 text-sm text-slate-600"><Clock size={11} className="text-slate-300"/>{demo.demo_end_time}</span> : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><DemoModeBadge mode={demo.demo_mode}/></td>
                  <td className="px-4 py-3.5 max-w-[140px]">
                    {demo.meeting_link ? <a href={demo.meeting_link} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs flex items-center gap-1 truncate" title={demo.meeting_link}>🔗 <span className="truncate">Join</span></a> : <span className="text-slate-300 text-xs">—</span>}
                  </td>
                  <td className="px-4 py-3.5 max-w-[140px]"><p className="text-sm text-slate-600 truncate" title={demo.location}>{demo.location || <span className="text-slate-300">—</span>}</p></td>
                  <td className="px-4 py-3.5 whitespace-nowrap"><DemoStatusBadge status={demo.demo_status}/></td>
                  <td className="px-4 py-3.5 text-sm text-slate-600 whitespace-nowrap">{getUserName(demo.demo_given_by)}</td>
                  <td className="px-4 py-3.5 max-w-[180px]"><p className="text-xs text-slate-600 truncate" title={demo.demo_feedback}>{demo.demo_feedback || <span className="text-slate-300">—</span>}</p></td>
                  <td className="px-4 py-3.5 max-w-[160px]"><p className="text-xs text-slate-600 truncate" title={demo.next_step}>{demo.next_step || <span className="text-slate-300">—</span>}</p></td>
                  <td className="px-4 py-3.5 text-sm text-slate-600 whitespace-nowrap">{getUserName(demo.created_by)}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-400 whitespace-nowrap">{fmtDateTime(demo.created_at)}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-400 whitespace-nowrap">{fmtDateTime(demo.updated_at)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Deactivated Leads Table ──────────────────────────────────────────────────
function DeactivatedLeadsTable({ leads, loading, onReactivate, reactivatingIds }) {
  const fmtDate = (d) => d
    ? new Date(d).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" })
    : "—";

  const HEADERS = ["Lead ID","Company","Contact","Mobile","Email","Customer Type","Priority","Status","City","Last Updated","Action"];

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {HEADERS.map(h => (
                  <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-slate-400 uppercase whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({length:5}).map((_,i) => (
                <tr key={i} className="animate-pulse">
                  {HEADERS.map((_,j) => (
                    <td key={j} className="px-4 py-4"><div className="h-3.5 bg-slate-100 rounded-full"/></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
        <div className="text-center py-16">
          <UserX size={36} className="mx-auto text-slate-200 mb-3"/>
          <p className="text-slate-400 text-sm font-medium">No deactivated leads</p>
          <p className="text-slate-300 text-xs mt-1">Leads you deactivate will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              {HEADERS.map(h => (
                <th key={h} className="px-4 py-3.5 text-left text-xs font-bold text-slate-400 uppercase whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {leads.map(lead => {
              const isReactivating = reactivatingIds.has(lead.lead_id);
              return (
                <tr key={lead.lead_id} className="hover:bg-slate-50/80 transition">
                  <td className="px-4 py-3.5 text-sm text-slate-500 font-mono">#{lead.lead_id}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center flex-shrink-0 text-xs font-bold border border-slate-200">
                        {lead.company_name?.[0]?.toUpperCase() || "?"}
                      </div>
                      <span className="font-medium text-sm text-slate-600">{lead.company_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-slate-500">{lead.contact_person || "—"}</td>
                  <td className="px-4 py-3.5 text-sm text-slate-500">{lead.mobile || "—"}</td>
                  <td className="px-4 py-3.5 text-sm text-slate-500 max-w-[160px] truncate">{lead.email || "—"}</td>
                  <td className="px-4 py-3.5 text-sm text-slate-500">{lead.customer_type ? lead.customer_type.replace(/_/g," ") : "—"}</td>
                  <td className="px-4 py-3.5"><PriorityBadge priority={lead.lead_priority}/></td>
                  <td className="px-4 py-3.5"><StatusBadge status={lead.lead_status}/></td>
                  <td className="px-4 py-3.5 text-sm text-slate-500">{lead.city || "—"}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-400 whitespace-nowrap">{fmtDate(lead.updated_at || lead.created_at)}</td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => onReactivate(lead)}
                      disabled={isReactivating}
                      title="Reactivate this lead"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition disabled:opacity-50 whitespace-nowrap">
                      {isReactivating
                        ? <><Loader2 size={11} className="animate-spin"/><span>Activating…</span></>
                        : <><Power size={11}/><span>Activate</span></>}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Lead Drawer ──────────────────────────────────────────────────────────────
function LeadDrawer({ lead, onClose, onUpdate, onDelete, isAdminOrManager, onLogCommunication }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm]           = useState({});
  const [saving, setSaving]       = useState(false);
  const [togglingActive, setTogglingActive] = useState(false);

  const isActive = lead.is_active !== false;

  useEffect(() => {
    setForm({
      company_name: lead.company_name || "", contact_person: lead.contact_person || "",
      designation: lead.designation || "", mobile: lead.mobile || "", alternate_mobile: lead.alternate_mobile || "",
      email: lead.email || "", website: lead.website || "", customer_type: lead.customer_type || "EPC",
      city: lead.city || "", state: lead.state || "", pincode: lead.pincode || "",
      address: lead.address || "", lead_priority: lead.lead_priority || "WARM",
      lead_status: lead.lead_status || "NEW", notes: lead.notes || "",
    });
    setIsEditing(false);
  }, [lead]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const updateData = { ...form };
      if (AUTO_DEACTIVATE_STATUSES.has(form.lead_status)) {
        updateData.is_active = false;
      }
      const res = await axiosClient.put(`/leads/${lead.lead_id}`, updateData);
      const updated = res.data?.data || res.data;
      if (AUTO_DEACTIVATE_STATUSES.has(form.lead_status)) {
        toast.success(`Lead updated and automatically deactivated (status: ${STATUS_LABEL[form.lead_status] || form.lead_status})`);
      } else {
        toast.success("Lead updated successfully");
      }
      onUpdate(updated);
      setIsEditing(false);
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const handleToggleActive = async () => {
    const newActive = !isActive;
    setTogglingActive(true);
    try {
      const res = await axiosClient.put(`/leads/${lead.lead_id}`, { is_active: newActive });
      toast.success(`Lead ${newActive ? "activated" : "deactivated"} successfully`);
      onUpdate(res.data?.data || res.data);
    } catch (err) {
      toast.error(getErrorMessage(err) || "Failed to update lead status");
    } finally {
      setTogglingActive(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-end z-50">
      <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col animate-in slide-in-from-right">
        <div className={`flex items-center justify-between px-6 py-4 border-b border-slate-100 rounded-tl-2xl
          ${isActive ? "bg-gradient-to-r from-indigo-600 to-purple-600" : "bg-gradient-to-r from-slate-500 to-slate-600"}`}>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">{lead.company_name}</h2>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold border
                ${isActive ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}`}>
                {isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-white/70 text-xs mt-0.5">Lead ID: {lead.lead_id}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleToggleActive} disabled={togglingActive}
              title={isActive ? "Deactivate this lead" : "Activate this lead"}
              className={`p-2 rounded-lg transition disabled:opacity-60
                ${isActive ? "text-green-200 hover:text-white hover:bg-white/20" : "text-red-300 hover:text-white hover:bg-white/20"}`}>
              {togglingActive
                ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin block"/>
                : <Power size={17} />}
            </button>
            <button onClick={onClose} className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/20 transition">
              <X size={18} />
            </button>
          </div>
        </div>

        {!isActive && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
            <Power size={16} className="text-red-500 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-700">This lead is inactive</p>
              <p className="text-xs text-red-500 mt-0.5">All actions are disabled. Click the power button in the header to reactivate.</p>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {!isEditing ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <InfoItem label="Contact Person" value={lead.contact_person} />
                <InfoItem label="Designation" value={lead.designation} />
                <InfoItem label="Mobile" value={lead.mobile} icon="📞" />
                <InfoItem label="Alternate Mobile" value={lead.alternate_mobile} />
                <InfoItem label="Email" value={lead.email} icon="✉️" />
                <InfoItem label="Website" value={lead.website} />
                <InfoItem label="Customer Type" value={lead.customer_type?.replace(/_/g, " ")} />
                <InfoItem label="Lead Priority" value={<PriorityBadge priority={lead.lead_priority} />} />
                <InfoItem label="Lead Status" value={<StatusBadge status={lead.lead_status} />} />
                <InfoItem label="City" value={lead.city} />
                <InfoItem label="State" value={lead.state} />
                <InfoItem label="Pincode" value={lead.pincode} />
              </div>
              <InfoItem label="Address" value={lead.address} fullWidth />
              <InfoItem label="Notes" value={lead.notes} fullWidth />
            </div>
          ) : (
            <div className="space-y-4">
              {AUTO_DEACTIVATE_STATUSES.has(form.lead_status) && (
                <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex items-start gap-2">
                  <AlertTriangle size={15} className="text-orange-500 flex-shrink-0 mt-0.5"/>
                  <p className="text-xs text-orange-700">
                    Saving with status <span className="font-bold">{STATUS_LABEL[form.lead_status]}</span> will automatically <span className="font-bold">deactivate</span> this lead.
                  </p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <FormField label="Company Name"><InputBox value={form.company_name} onChange={e=>set("company_name",e.target.value)} /></FormField>
                <FormField label="Contact Person"><InputBox value={form.contact_person} onChange={e=>set("contact_person",e.target.value)} /></FormField>
                <FormField label="Designation"><InputBox value={form.designation} onChange={e=>set("designation",e.target.value)} /></FormField>
                <FormField label="Mobile"><InputBox value={form.mobile} onChange={e=>set("mobile",e.target.value)} /></FormField>
                <FormField label="Alternate Mobile"><InputBox value={form.alternate_mobile} onChange={e=>set("alternate_mobile",e.target.value)} /></FormField>
                <FormField label="Email"><InputBox value={form.email} onChange={e=>set("email",e.target.value)} /></FormField>
                <FormField label="Website"><InputBox value={form.website} onChange={e=>set("website",e.target.value)} /></FormField>
                <FormField label="Customer Type">
                  <SelectBox value={form.customer_type} onChange={e=>set("customer_type",e.target.value)}>
                    {CUSTOMER_TYPES.map(t=><option key={t} value={t}>{t.replace(/_/g," ")}</option>)}
                  </SelectBox>
                </FormField>
                <FormField label="Lead Priority">
                  <SelectBox value={form.lead_priority} onChange={e=>set("lead_priority",e.target.value)}>
                    <option value="HOT">🔥 HOT</option><option value="WARM">☀️ WARM</option><option value="COLD">❄️ COLD</option>
                  </SelectBox>
                </FormField>
                <FormField label="Lead Status">
                  <SelectBox value={form.lead_status} onChange={e=>set("lead_status",e.target.value)}>
                    {STATUS_OPTIONS.map(s=><option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </SelectBox>
                </FormField>
                <FormField label="City"><InputBox value={form.city} onChange={e=>set("city",e.target.value)} /></FormField>
                <FormField label="State"><InputBox value={form.state} onChange={e=>set("state",e.target.value)} /></FormField>
                <FormField label="Pincode"><InputBox value={form.pincode} onChange={e=>set("pincode",e.target.value)} /></FormField>
              </div>
              <FormField label="Address"><TextArea rows={2} value={form.address} onChange={e=>set("address",e.target.value)} /></FormField>
              <FormField label="Notes"><TextArea rows={3} value={form.notes} onChange={e=>set("notes",e.target.value)} /></FormField>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => isActive && onLogCommunication(lead)}
              disabled={!isActive}
              title={isActive ? "Log a new communication" : "Lead is inactive — reactivate first"}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition
                ${isActive ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-slate-100 text-slate-400 cursor-not-allowed"}`}>
              <Phone size={14}/> Log Communication
            </button>
          </div>
          <div className="flex gap-3">
            {!isEditing ? (
              <>
                {isAdminOrManager && (
                  <button onClick={() => isActive && setIsEditing(true)} disabled={!isActive}
                    title={isActive ? "Edit lead" : "Lead is inactive"}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold transition
                      ${isActive ? "text-slate-600 bg-slate-100 hover:bg-slate-200" : "text-slate-300 bg-slate-50 cursor-not-allowed"}`}>
                    <Edit2 size={14} className="inline mr-1"/> Edit
                  </button>
                )}
                {isAdminOrManager && (
                  <button onClick={async () => {
                    if (window.confirm(`Delete lead "${lead.company_name}"?`)) {
                      await axiosClient.delete(`/leads/${lead.lead_id}`);
                      toast.success("Lead deleted");
                      onDelete();
                      onClose();
                    }
                  }} className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition">
                    <Trash2 size={14} className="inline mr-1"/> Delete
                  </button>
                )}
              </>
            ) : (
              <>
                <button onClick={() => setIsEditing(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">Cancel</button>
                <button onClick={handleSave} disabled={saving} className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition flex items-center gap-2">
                  {saving ? <Loader2 size={14} className="animate-spin"/> : <CheckCircle size={14}/>} Save
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value, icon, fullWidth }) {
  if (!value) return null;
  return (
    <div className={fullWidth ? "col-span-2" : ""}>
      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{label}</p>
      <p className="text-sm text-slate-700 mt-1 break-words">{icon ? `${icon} ${value}` : value}</p>
    </div>
  );
}

// ─── Main LeadsPage ───────────────────────────────────────────────────────────
function LeadsPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";

  const [loading, setLoading]                         = useState(true);
  const [leads, setLeads]                             = useState([]);
  const [search, setSearch]                           = useState("");
  const [searchInput, setSearchInput]                 = useState("");
  const [page, setPage]                               = useState(1);
  const [pagination, setPagination]                   = useState(null);
  const [showAddModal, setShowAddModal]               = useState(false);
  const [showImportModal, setShowImportModal]         = useState(false);
  const [selectedLead, setSelectedLead]               = useState(null);
  const [historyLead, setHistoryLead]                 = useState(null);
  const [filterPriority, setFilterPriority]           = useState("");
  const [filterStatus, setFilterStatus]               = useState("");
  const [filterCity, setFilterCity]                   = useState("");
  const [showFilters, setShowFilters]                 = useState(false);
  const [exporting, setExporting]                     = useState(false);
  const [showScheduleModal, setShowScheduleModal]     = useState(false);
  const [selectedLeadForDemo, setSelectedLeadForDemo] = useState(null);
  const [showCommModal, setShowCommModal]             = useState(false);
  const [selectedLeadForComm, setSelectedLeadForComm]= useState(null);
  const [nextActions, setNextActions]                 = useState({});
  const [togglingIds, setTogglingIds]                 = useState(new Set());

  const [activeTab, setActiveTab]                     = useState("leads");
  const [demos, setDemos]                             = useState([]);
  const [demosLoading, setDemosLoading]               = useState(false);
  const [demoUsers, setDemoUsers]                     = useState([]);

  const [deactivatedLeads, setDeactivatedLeads]       = useState([]);
  const [deactivatedLoading, setDeactivatedLoading]   = useState(false);
  const [reactivatingIds, setReactivatingIds]         = useState(new Set());

  const activeFilters = [filterPriority, filterStatus, filterCity].filter(Boolean).length;
  const uniqueCities  = [...new Set(leads.map(l => l.city).filter(c => c?.trim()))].sort();

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (search)         params.set("search",       search);
      if (filterPriority) params.set("lead_priority", filterPriority);
      if (filterStatus)   params.set("lead_status",   filterStatus);
      if (filterCity)     params.set("city",          filterCity);
      const res  = await axiosClient.get(`/leads/?${params}`);
      const data = res.data.data || [];
      setLeads(data);
      setPagination(res.data.pagination || null);

      const map = {};
      await Promise.allSettled(
        data.map(async lead => {
          try {
            const r     = await axiosClient.get(`/log-communications/lead/${lead.lead_id}`);
            const comms = r.data.data || [];
            if (comms.length > 0) {
              const latest = [...comms].sort((a,b) => new Date(b.created_at) - new Date(a.created_at))[0];
              map[lead.lead_id] = { action: latest.next_action, date: latest.next_action_date };
            }
          } catch {}
        })
      );
      setNextActions(map);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterPriority, filterStatus, filterCity]);

  const loadDemos = useCallback(async () => {
    setDemosLoading(true);
    try {
      const [demosRes, usersRes] = await Promise.all([
        axiosClient.get("/demos/"),
        axiosClient.get("/users/"),
      ]);
      setDemos(demosRes.data?.data || demosRes.data || []);
      setDemoUsers(usersRes.data?.data || []);
    } catch (err) {
      toast.error("Failed to load demo schedules");
      setDemos([]);
    } finally {
      setDemosLoading(false);
    }
  }, []);

  // ── Load deactivated leads ─────────────────────────────────────────────────
  // Strategy: fetch ALL leads page by page (no is_active filter param needed),
  // then keep only those with is_active === false.
  // This is robust regardless of whether the backend supports the is_active filter param.
  const loadDeactivatedLeads = useCallback(async () => {
  setDeactivatedLoading(true);
  try {
    let all = [];
    let cur = 1;
    while (true) {
      const params = new URLSearchParams({ page: cur, limit: 100, include_inactive: "true" });
      const res = await axiosClient.get(`/leads/?${params}`);
      const data = res.data.data || [];
      all = all.concat(data);
      const pag = res.data.pagination;
      if (!pag || cur >= pag.pages || data.length === 0) break;
      cur++;
    }
    setDeactivatedLeads(all.filter(l => l.is_active === false));
  } catch (err) {
    toast.error("Failed to load deactivated leads");
    setDeactivatedLeads([]);
  } finally {
    setDeactivatedLoading(false);
  }
}, []);
  useEffect(() => { loadLeads(); }, [loadLeads]);
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);
  useEffect(() => {
    if (activeTab === "demos")       loadDemos();
    if (activeTab === "deactivated") loadDeactivatedLeads();
  }, [activeTab, loadDemos, loadDeactivatedLeads]);

  const clearFilters = () => { setFilterPriority(""); setFilterStatus(""); setFilterCity(""); setPage(1); };

  const handleLeadCreated   = async ()        => { setPage(1); await loadLeads(); };
  const handleLeadUpdated   = async (updated) => {
    if (updated?.lead_id) {
      setLeads(prev => prev.map(l => l.lead_id === updated.lead_id ? { ...l, ...updated } : l));
      if (selectedLead?.lead_id === updated.lead_id) {
        setSelectedLead(prev => ({ ...prev, ...updated }));
      }
    }
    await loadLeads();
    if (activeTab === "deactivated" || updated?.is_active === false) {
      loadDeactivatedLeads();
    }
  };
  const handleLeadDeleted   = async () => { await loadLeads(); if (selectedLead) setSelectedLead(null); };
  const handleBulkImported  = async () => { setPage(1); await loadLeads(); };
  const handleDemoScheduled = async () => {
    setShowScheduleModal(false); setSelectedLeadForDemo(null);
    await loadLeads();
    if (activeTab === "demos") await loadDemos();
  };
  const handleCommLogged    = async () => {
    await loadLeads();
    // Re-sync deactivated list in case NOT_INTERESTED was logged
    loadDeactivatedLeads();
  };

  const openCommModal = (lead) => {
    setSelectedLeadForComm(lead);
    setShowCommModal(true);
  };

  const handleToggleActive = async (e, lead) => {
    e.stopPropagation();
    if (togglingIds.has(lead.lead_id)) return;
    const newActive = !(lead.is_active !== false);

    // Optimistic update
    setTogglingIds(prev => new Set([...prev, lead.lead_id]));
    setLeads(prev => prev.map(l => l.lead_id === lead.lead_id ? { ...l, is_active: newActive } : l));
    if (selectedLead?.lead_id === lead.lead_id) {
      setSelectedLead(prev => ({ ...prev, is_active: newActive }));
    }

    try {
      await axiosClient.put(`/leads/${lead.lead_id}`, { is_active: newActive });
      toast.success(
        newActive
          ? `✅ Lead "${lead.company_name}" activated — all actions enabled`
          : `🔴 Lead "${lead.company_name}" deactivated — all actions disabled`
      );
      // Always refresh the deactivated list after any toggle
      loadDeactivatedLeads();
    } catch (err) {
      // Rollback optimistic update
      setLeads(prev => prev.map(l => l.lead_id === lead.lead_id ? { ...l, is_active: !newActive } : l));
      if (selectedLead?.lead_id === lead.lead_id) {
        setSelectedLead(prev => ({ ...prev, is_active: !newActive }));
      }
      toast.error(getErrorMessage(err) || "Failed to update lead status");
    } finally {
      setTogglingIds(prev => { const s = new Set(prev); s.delete(lead.lead_id); return s; });
    }
  };

  const handleReactivate = async (lead) => {
    if (reactivatingIds.has(lead.lead_id)) return;
    setReactivatingIds(prev => new Set([...prev, lead.lead_id]));
    // Optimistic: remove from deactivated list immediately
    setDeactivatedLeads(prev => prev.filter(l => l.lead_id !== lead.lead_id));
    try {
      await axiosClient.put(`/leads/${lead.lead_id}`, { is_active: true });
      toast.success(`✅ Lead "${lead.company_name}" reactivated successfully`);
      await loadLeads();
    } catch (err) {
      // Rollback: put it back
      setDeactivatedLeads(prev => [...prev, lead]);
      toast.error(getErrorMessage(err) || "Failed to reactivate lead");
    } finally {
      setReactivatingIds(prev => { const s = new Set(prev); s.delete(lead.lead_id); return s; });
    }
  };

  const exportToCSV = async () => {
    setExporting(true);
    try {
      let all = [], cur = 1;
      while (true) {
        const params = new URLSearchParams({ page: cur, limit: 100 });
        if (search)         params.set("search",       search);
        if (filterPriority) params.set("lead_priority", filterPriority);
        if (filterStatus)   params.set("lead_status",   filterStatus);
        if (filterCity)     params.set("city",          filterCity);
        const res = await axiosClient.get(`/leads/?${params}`);
        all = all.concat(res.data.data || []);
        const pag = res.data.pagination;
        if (!pag || cur >= pag.pages) break;
        cur++;
      }
      if (!all.length) { toast("No leads to export", { icon: "ℹ️" }); return; }
      const cols = [
        {k:"lead_id",h:"Lead ID"},{k:"company_name",h:"Company"},{k:"contact_person",h:"Contact Person"},
        {k:"designation",h:"Designation"},{k:"email",h:"Email"},{k:"mobile",h:"Mobile"},
        {k:"alternate_mobile",h:"Alternate Mobile"},{k:"city",h:"City"},{k:"state",h:"State"},
        {k:"pincode",h:"Pincode"},{k:"customer_type",h:"Customer Type"},{k:"lead_priority",h:"Priority"},
        {k:"lead_status",h:"Status"},{k:"notes",h:"Notes"},{k:"created_at",h:"Created At"},
      ];
      const esc = v => { if(v==null)return""; const s=String(v).replace(/"/g,'""'); return s.includes(",")||s.includes('"')||s.includes("\n")?`"${s}"`:s; };
      const csv = "\uFEFF"+[cols.map(c=>c.h).join(","),...all.map(l=>cols.map(c=>esc(l[c.k])).join(","))].join("\n");
      const url = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));
      const a = Object.assign(document.createElement("a"),{href:url,download:`leads-${new Date().toISOString().slice(0,10)}.csv`});
      document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);
      toast.success(`Exported ${all.length} leads`);
    } catch(err){ toast.error(getErrorMessage(err)); }
    finally    { setExporting(false); }
  };

  return (
    <div className="space-y-5">

      {/* Page header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Leads</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {pagination?.total != null ? `${pagination.total} total leads · ` : ""}SolarNova pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={exportToCSV} disabled={exporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-sm disabled:opacity-60">
            {exporting?<><span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"/>Exporting...</>:<><Download size={15}/>Export CSV</>}
          </button>
          <button onClick={()=>setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition shadow-sm">
            <FileSpreadsheet size={15}/> Import Excel
          </button>
          <button onClick={()=>setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 active:scale-95 transition shadow-sm shadow-blue-200">
            <Plus size={16}/> Add Lead
          </button>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        <button onClick={()=>setActiveTab("leads")}
          className={`px-5 py-2 rounded-lg text-sm font-semibold transition ${activeTab==="leads"?"bg-white text-slate-800 shadow-sm":"text-slate-500 hover:text-slate-700"}`}>
          Leads
        </button>
        <button onClick={()=>setActiveTab("demos")}
          className={`flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold transition ${activeTab==="demos"?"bg-white text-slate-800 shadow-sm":"text-slate-500 hover:text-slate-700"}`}>
          <CalendarDays size={14}/> Demo Schedules
          {demos.length>0&&activeTab!=="demos"&&(
            <span className="bg-emerald-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{demos.length}</span>
          )}
        </button>
        <button onClick={()=>setActiveTab("deactivated")}
          className={`flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold transition ${activeTab==="deactivated"?"bg-white text-slate-800 shadow-sm":"text-slate-500 hover:text-slate-700"}`}>
          <UserX size={14}/> Deactivated
          {deactivatedLeads.length>0&&activeTab!=="deactivated"&&(
            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{deactivatedLeads.length}</span>
          )}
        </button>
      </div>

      {/* ── Demo Schedules Tab ── */}
      {activeTab === "demos" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 font-medium">{demos.length} demo{demos.length!==1?"s":""} total</p>
            <button onClick={loadDemos} disabled={demosLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 bg-white text-slate-600 rounded-lg hover:bg-slate-50 transition">
              <RefreshCcw size={12} className={demosLoading?"animate-spin":""}/> Refresh
            </button>
          </div>
          <DemoSchedulesTable demos={demos} loading={demosLoading} users={demoUsers}/>
        </div>
      )}

      {/* ── Deactivated Leads Tab ── */}
      {activeTab === "deactivated" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600 font-semibold">
                {deactivatedLoading ? "Loading…" : `${deactivatedLeads.length} deactivated lead${deactivatedLeads.length !== 1 ? "s" : ""}`}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">Click "Activate" on any row to restore full access to that lead</p>
            </div>
            <button
              onClick={loadDeactivatedLeads}
              disabled={deactivatedLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 bg-white text-slate-600 rounded-lg hover:bg-slate-50 transition disabled:opacity-60">
              <RefreshCcw size={12} className={deactivatedLoading ? "animate-spin" : ""}/> Refresh
            </button>
          </div>
          <DeactivatedLeadsTable
            leads={deactivatedLeads}
            loading={deactivatedLoading}
            onReactivate={handleReactivate}
            reactivatingIds={reactivatingIds}
          />
        </div>
      )}

      {/* ── Leads Tab ── */}
      {activeTab === "leads" && (
        <>
          {/* Search & filter bar */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/>
                <input type="text" placeholder="Search company, contact, city..."
                  value={searchInput} onChange={e=>setSearchInput(e.target.value)}
                  className="w-full pl-10 pr-9 py-2.5 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 transition"/>
                {searchInput&&<button onClick={()=>setSearchInput("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500"><X size={14}/></button>}
              </div>
              <button onClick={()=>setShowFilters(f=>!f)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition
                  ${showFilters||activeFilters>0?"bg-blue-50 text-blue-700 border-blue-200":"bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`}>
                <SlidersHorizontal size={15}/> Filters
                {activeFilters>0&&<span className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{activeFilters}</span>}
              </button>
              <button onClick={loadLeads} title="Refresh"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition">
                <RefreshCcw size={15}/>
              </button>
            </div>
            {showFilters&&(
              <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
                <select value={filterCity} onChange={e=>{setFilterCity(e.target.value);setPage(1);}}
                  className="w-48 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="">All Cities</option>
                  {uniqueCities.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <select value={filterPriority} onChange={e=>{setFilterPriority(e.target.value);setPage(1);}}
                  className="w-40 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="">All Priorities</option>
                  <option value="HOT">🔥 HOT</option><option value="WARM">☀️ WARM</option><option value="COLD">❄️ COLD</option>
                </select>
                <select value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setPage(1);}}
                  className="w-52 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map(s=><option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
                {activeFilters>0&&<button onClick={clearFilters} className="px-3 py-2 text-xs font-semibold text-red-500 border border-red-200 rounded-xl bg-red-50 hover:bg-red-100 transition">Clear All</button>}
              </div>
            )}
          </div>

          {/* Leads table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {["Lead ID","Company Name","Contact Person","Mobile","Email","Customer Type","Lead Priority","Status","City","Next Action","Active","Actions"].map(h => (
                      <th key={h} className={`px-4 py-3.5 text-xs font-bold text-slate-400 uppercase ${h==="Actions"?"text-right":"text-left"}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    Array.from({length:5}).map((_,i) => (
                      <tr key={i} className="animate-pulse">
                        {Array.from({length:12}).map((_,j) => (
                          <td key={j} className="px-4 py-4"><div className="h-3.5 bg-slate-100 rounded-full"/></td>
                        ))}
                      </tr>
                    ))
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="text-center py-16">
                        <AlertCircle size={32} className="mx-auto text-slate-200 mb-3"/>
                        <p className="text-slate-400 text-sm font-medium">No leads found</p>
                        <p className="text-slate-300 text-xs mt-1">Add a lead or adjust your filters</p>
                      </td>
                    </tr>
                  ) : (
                    leads.map(lead => {
                      const na       = nextActions[lead.lead_id];
                      const isActive = lead.is_active !== false;
                      const toggling = togglingIds.has(lead.lead_id);

                      return (
                        <tr key={lead.lead_id}
                          onClick={() => setSelectedLead(lead)}
                          className={`transition group cursor-pointer
                            ${isActive ? "hover:bg-blue-50/30" : "opacity-60 bg-slate-50/80 border-l-4 border-l-red-200"}`}>

                          <td className="px-4 py-4 text-sm text-slate-500">{lead.lead_id}</td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold
                                ${isActive ? "bg-blue-100 text-blue-600" : "bg-slate-200 text-slate-400"}`}>
                                {lead.company_name?.[0]?.toUpperCase() || "?"}
                              </div>
                              <span className="font-medium text-sm text-slate-700">{lead.company_name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">{lead.contact_person || "—"}</td>
                          <td className="px-4 py-4 text-sm text-slate-600">{lead.mobile || "—"}</td>
                          <td className="px-4 py-4 text-sm text-slate-600 max-w-[160px] truncate">{lead.email || "—"}</td>
                          <td className="px-4 py-4 text-sm text-slate-600">{lead.customer_type ? lead.customer_type.replace(/_/g," ") : "—"}</td>
                          <td className="px-4 py-4"><PriorityBadge priority={lead.lead_priority}/></td>
                          <td className="px-4 py-4"><StatusBadge status={lead.lead_status}/></td>
                          <td className="px-4 py-4 text-sm text-slate-600">{lead.city || "—"}</td>
                          <td className="px-4 py-4">
                            {na ? (
                              <div>
                                <p className="text-xs font-medium text-emerald-600">{getNextActionLabel(na.action)}</p>
                                {na.date && (
                                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                    <CalendarIcon size={10}/>{new Date(na.date).toLocaleDateString("en-IN")}
                                  </p>
                                )}
                              </div>
                            ) : <span className="text-xs text-slate-400">—</span>}
                          </td>

                          {/* Active column */}
                          <td className="px-4 py-4">
                            {isActive
                              ? <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 border border-green-200">Active</span>
                              : <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">Inactive</span>}
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-4 text-right" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition">

                              {/* Toggle switch */}
                              <button
                                onClick={e => handleToggleActive(e, lead)}
                                disabled={toggling}
                                title={isActive ? "Click to deactivate" : "Click to activate"}
                                className="flex items-center rounded-lg px-1 py-1 transition disabled:opacity-50">
                                {toggling ? (
                                  <span className="w-9 h-5 flex items-center justify-center">
                                    <Loader2 size={13} className="animate-spin text-slate-400"/>
                                  </span>
                                ) : (
                                  <span className={`relative inline-flex items-center w-9 h-5 rounded-full transition-colors duration-200
                                    ${isActive ? "bg-green-500" : "bg-slate-300"}`}>
                                    <span className={`inline-block w-3.5 h-3.5 bg-white rounded-full shadow transition-transform duration-200
                                      ${isActive ? "translate-x-4" : "translate-x-0.5"}`}/>
                                  </span>
                                )}
                              </button>

                              <button
                                onClick={() => isActive && openCommModal(lead)}
                                disabled={!isActive}
                                title={isActive ? "Log Communication" : "Lead is inactive"}
                                className={`p-1.5 rounded-lg transition
                                  ${isActive ? "bg-blue-50 text-blue-600 hover:bg-blue-100" : "bg-slate-100 text-slate-300 cursor-not-allowed"}`}>
                                <Phone size={15}/>
                              </button>

                              {lead.lead_status === "QUALIFIED" && (
                                <button
                                  onClick={() => isActive && (setSelectedLeadForDemo(lead), setShowScheduleModal(true))}
                                  disabled={!isActive}
                                  title={isActive ? "Schedule Demo" : "Lead is inactive"}
                                  className={`p-1.5 rounded-lg transition
                                    ${isActive ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" : "bg-slate-100 text-slate-300 cursor-not-allowed"}`}>
                                  <CalendarDays size={15}/>
                                </button>
                              )}

                              <button
                                onClick={() => isActive && setHistoryLead(lead)}
                                disabled={!isActive}
                                title={isActive ? "View Communication History" : "Lead is inactive"}
                                className={`p-1.5 rounded-lg transition
                                  ${isActive ? "text-slate-400 hover:text-purple-600 hover:bg-purple-50" : "bg-slate-100 text-slate-300 cursor-not-allowed"}`}>
                                <Eye size={15}/>
                              </button>

                              {isAdminOrManager && (
                                <button
                                  onClick={async () => {
                                    if (!window.confirm(`Delete lead "${lead.company_name}"?`)) return;
                                    try {
                                      await axiosClient.delete(`/leads/${lead.lead_id}`);
                                      toast.success("Lead deleted");
                                      await handleLeadDeleted();
                                    } catch(err) { toast.error(getErrorMessage(err)); }
                                  }}
                                  title="Delete lead"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition">
                                  <Trash2 size={15}/>
                                </button>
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
                <p className="text-xs text-slate-400">
                  Showing {((page-1)*10)+1}–{Math.min(page*10, pagination.total)} of {pagination.total}
                </p>
                <div className="flex gap-1">
                  <button disabled={page===1} onClick={()=>setPage(p=>p-1)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={16}/></button>
                  {Array.from({length:Math.min(pagination.pages,7)},(_,i) => {
                    const p = i+1;
                    return (
                      <button key={p} onClick={()=>setPage(p)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition ${page===p?"bg-blue-600 text-white":"text-slate-500 hover:bg-slate-100"}`}>
                        {p}
                      </button>
                    );
                  })}
                  <button disabled={page>=pagination.pages} onClick={()=>setPage(p=>p+1)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronRight size={16}/></button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      {showAddModal    && <AddLeadModal   onClose={()=>setShowAddModal(false)}    onCreated={handleLeadCreated}/>}
      {showImportModal && <ImportModal    onClose={()=>setShowImportModal(false)} onImported={handleBulkImported}/>}

      {selectedLead && (
        <LeadDrawer
          lead={selectedLead}
          onClose={()=>setSelectedLead(null)}
          onUpdate={handleLeadUpdated}
          onDelete={handleLeadDeleted}
          isAdminOrManager={isAdminOrManager}
          onLogCommunication={openCommModal}
        />
      )}

      {historyLead && (
        <CommunicationHistoryModal
          lead={historyLead}
          onClose={()=>setHistoryLead(null)}
          onAddNew={()=>{ setHistoryLead(null); openCommModal(historyLead); }}
        />
      )}

      {showScheduleModal && selectedLeadForDemo && (
        <ScheduleDemoModal
          lead={selectedLeadForDemo}
          onClose={()=>{ setShowScheduleModal(false); setSelectedLeadForDemo(null); }}
          onSuccess={handleDemoScheduled}
        />
      )}

      {showCommModal && selectedLeadForComm && (
        <LogCommunicationModal
          lead={selectedLeadForComm}
          onClose={()=>{ setShowCommModal(false); setSelectedLeadForComm(null); }}
          onSuccess={handleCommLogged}
        />
      )}
    </div>
  );
}

export default LeadsPage;