import { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import {
  Plus, Search, RefreshCcw, Edit2, Trash2, Eye, X, CheckCircle,
  AlertCircle, Filter, ChevronLeft, ChevronRight,
  Building2, Package, FileText,
  Users, XCircle, Clock, Rocket, Star, Award,
  Phone as PhoneIcon, Mail as MailIcon, Download,
} from "lucide-react";
import toast from "react-hot-toast";

// ─── Error message extraction ──────────────────────────────────────────────
const getErrorMessage = (error) => {
  if (error.response?.data) {
    const data = error.response.data;
    if (Array.isArray(data.detail) && data.detail.length > 0)
      return data.detail.map((e) => e.msg || JSON.stringify(e)).join("; ");
    if (typeof data.detail === "string") return data.detail;
    if (typeof data === "object") return JSON.stringify(data);
    return String(data);
  }
  return error.message || "An unexpected error occurred";
};

// ─── Constants ─────────────────────────────────────────────────────────────
const SUBSCRIPTION_PLANS = {
  FREE_TRIAL: { label: "Free Trial", color: "bg-gray-100 text-gray-700 border-gray-200",     icon: Clock   },
  STANDARD:   { label: "Standard",   color: "bg-blue-100 text-blue-700 border-blue-200",     icon: Package },
  PRO:        { label: "Pro",        color: "bg-purple-100 text-purple-700 border-purple-200", icon: Rocket },
  ENTERPRISE: { label: "Enterprise", color: "bg-amber-100 text-amber-700 border-amber-200",  icon: Star    },
  CUSTOM:     { label: "Custom",     color: "bg-indigo-100 text-indigo-700 border-indigo-200", icon: Award  },
};

const SUBSCRIPTION_STATUS = {
  TRIAL:     { label: "Trial",     color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: Clock       },
  ACTIVE:    { label: "Active",    color: "bg-green-100 text-green-700 border-green-200",    icon: CheckCircle },
  EXPIRED:   { label: "Expired",   color: "bg-red-100 text-red-700 border-red-200",          icon: XCircle     },
  CANCELLED: { label: "Cancelled", color: "bg-gray-100 text-gray-600 border-gray-200",       icon: X           },
  SUSPENDED: { label: "Suspended", color: "bg-orange-100 text-orange-700 border-orange-200", icon: AlertCircle },
};

const ONBOARDING_STATUS = {
  NOT_STARTED: { label: "Not Started", color: "bg-gray-100 text-gray-600 border-gray-200",    icon: Clock       },
  IN_PROGRESS: { label: "In Progress", color: "bg-blue-100 text-blue-700 border-blue-200",    icon: Users       },
  COMPLETED:   { label: "Completed",   color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
  ON_HOLD:     { label: "On Hold",     color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: XCircle  },
};

const CUSTOMER_TYPES = [
  "EPC", "SOLAR_DEVELOPER", "O_AND_M_COMPANY", "C_AND_I_CUSTOMER",
  "RESIDENTIAL_INSTALLER", "CONSULTANT", "MANUFACTURER", "GOVERNMENT", "OTHER",
];

const EMPTY_FORM = {
  company_name: "",
  contact_person: "",
  email: "",
  mobile: "",
  customer_type: "EPC",
  city: "",
  state: "",
  country: "India",
  address: "",
  gst_no: "",
  pan_no: "",
  subscription_plan: "FREE_TRIAL",
  subscription_status: "TRIAL",
  onboarding_status: "NOT_STARTED",
};

// ─── Shared UI primitives ──────────────────────────────────────────────────
function PlanBadge({ plan }) {
  const cfg = SUBSCRIPTION_PLANS[plan] || SUBSCRIPTION_PLANS.FREE_TRIAL;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function SubscriptionStatusBadge({ status }) {
  const cfg = SUBSCRIPTION_STATUS[status] || SUBSCRIPTION_STATUS.TRIAL;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function OnboardingStatusBadge({ status }) {
  const cfg = ONBOARDING_STATUS[status] || ONBOARDING_STATUS.NOT_STARTED;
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

function SectionTitle({ children }) {
  return (
    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 pt-1 border-t border-slate-100">
      {children}
    </p>
  );
}

// ─── Customer Drawer ───────────────────────────────────────────────────────
function CustomerDrawer({ customer, onClose, onUpdate, onDelete, leads, isAdminOrManager }) {
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [form, setForm]         = useState({ ...customer });

  useEffect(() => { setForm({ ...customer }); setEditMode(false); }, [customer]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const res     = await axiosClient.put(`/customers/${customer.customer_id}`, form);
      const updated = res.data?.data || res.data;
      toast.success("Customer updated");
      onUpdate(updated);
      setEditMode(false);
    } catch (err) {
      toast.error(getErrorMessage(err) || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete customer "${customer.company_name}"? This cannot be undone.`)) return;
    try {
      await axiosClient.delete(`/customers/${customer.customer_id}`);
      toast.success("Customer deleted");
      onDelete(customer.customer_id);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err) || "Delete failed");
    }
  };

  const associatedLead = leads.find((l) => l.lead_id === customer.lead_id);

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-50 shadow-2xl flex flex-col"
        style={{ animation: "slideIn 0.22s ease-out" }}>
        <style>{`@keyframes slideIn { from { transform: translateX(100%); opacity:0; } to { transform: translateX(0); opacity:1; } }`}</style>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center shadow-sm">
              <Users size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">{customer.company_name}</h2>
              <p className="text-xs text-slate-400">Customer #{customer.customer_id}</p>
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
              <button onClick={() => { setEditMode(false); setForm({ ...customer }); }}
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
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-0.5">Converted from Lead</p>
              <p className="text-sm font-medium text-slate-800">{associatedLead.company_name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{associatedLead.contact_person} · {associatedLead.city}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Plan</p>
              {editMode ? (
                <SelectBox value={form.subscription_plan} onChange={(e) => set("subscription_plan", e.target.value)}>
                  {Object.entries(SUBSCRIPTION_PLANS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              ) : <PlanBadge plan={customer.subscription_plan} />}
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Sub Status</p>
              {editMode ? (
                <SelectBox value={form.subscription_status} onChange={(e) => set("subscription_status", e.target.value)}>
                  {Object.entries(SUBSCRIPTION_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              ) : <SubscriptionStatusBadge status={customer.subscription_status} />}
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Onboarding Status</p>
            {editMode ? (
              <SelectBox value={form.onboarding_status} onChange={(e) => set("onboarding_status", e.target.value)}>
                {Object.entries(ONBOARDING_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </SelectBox>
            ) : <OnboardingStatusBadge status={customer.onboarding_status} />}
          </div>

          <div>
            <SectionTitle>Company Details</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <p className="text-xs font-semibold text-slate-400 mb-1">Company Name</p>
                {editMode ? <InputBox value={form.company_name} onChange={(e) => set("company_name", e.target.value)} />
                  : <p className="text-sm text-slate-800 font-medium">{customer.company_name || "—"}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">Customer Type</p>
                {editMode ? (
                  <SelectBox value={form.customer_type} onChange={(e) => set("customer_type", e.target.value)}>
                    {CUSTOMER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </SelectBox>
                ) : <p className="text-sm text-slate-700">{customer.customer_type || "—"}</p>}
              </div>
            </div>
          </div>

          <div>
            <SectionTitle>Contact Info</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">Contact Person</p>
                {editMode ? <InputBox value={form.contact_person || ""} onChange={(e) => set("contact_person", e.target.value)} />
                  : <p className="text-sm text-slate-700">{customer.contact_person || "—"}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">Mobile</p>
                {editMode ? <InputBox value={form.mobile || ""} onChange={(e) => set("mobile", e.target.value)} />
                  : customer.mobile
                    ? <a href={`tel:${customer.mobile}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1"><PhoneIcon size={11}/>{customer.mobile}</a>
                    : <p className="text-sm text-slate-400">—</p>}
              </div>
              <div className="col-span-2">
                <p className="text-xs font-semibold text-slate-400 mb-1">Email</p>
                {editMode ? <InputBox type="email" value={form.email || ""} onChange={(e) => set("email", e.target.value)} />
                  : customer.email
                    ? <a href={`mailto:${customer.email}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1"><MailIcon size={11}/>{customer.email}</a>
                    : <p className="text-sm text-slate-400">—</p>}
              </div>
            </div>
          </div>

          <div>
            <SectionTitle>Location</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">City</p>
                {editMode ? <InputBox value={form.city || ""} onChange={(e) => set("city", e.target.value)} />
                  : <p className="text-sm text-slate-700">{customer.city || "—"}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">State</p>
                {editMode ? <InputBox value={form.state || ""} onChange={(e) => set("state", e.target.value)} />
                  : <p className="text-sm text-slate-700">{customer.state || "—"}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">Country</p>
                {editMode ? <InputBox value={form.country || "India"} onChange={(e) => set("country", e.target.value)} />
                  : <p className="text-sm text-slate-700">{customer.country || "India"}</p>}
              </div>
              <div className="col-span-2">
                <p className="text-xs font-semibold text-slate-400 mb-1">Address</p>
                {editMode ? <TextArea rows={2} value={form.address || ""} onChange={(e) => set("address", e.target.value)} />
                  : <p className="text-sm text-slate-700">{customer.address || "—"}</p>}
              </div>
            </div>
          </div>

          <div>
            <SectionTitle>Tax Information</SectionTitle>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">GST No</p>
                {editMode ? <InputBox value={form.gst_no || ""} onChange={(e) => set("gst_no", e.target.value)} placeholder="27AAACG1234F1Z5" />
                  : <p className="text-sm text-slate-700 font-mono">{customer.gst_no || "—"}</p>}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-1">PAN No</p>
                {editMode ? <InputBox value={form.pan_no || ""} onChange={(e) => set("pan_no", e.target.value)} placeholder="ABCDE1234F" />
                  : <p className="text-sm text-slate-700 font-mono">{customer.pan_no || "—"}</p>}
              </div>
            </div>
          </div>

          {customer.converted_at && (
            <div className="text-xs text-slate-400 border-t border-slate-100 pt-4">
              Converted: {new Date(customer.converted_at).toLocaleString("en-IN")}
            </div>
          )}
        </div>

        {editMode && (
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
            <button onClick={() => { setEditMode(false); setForm({ ...customer }); }}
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

// ─── Convert Lead Modal (shows ALL leads) ──────────────────────────────────
function ConvertLeadModal({ onClose, onConverted, leads }) {
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [selectedLead, setSelectedLead]     = useState(null);
  const [saving, setSaving]                 = useState(false);
  const [extra, setExtra] = useState({
    gst_no: "",
    pan_no: "",
    address: "",
    country: "India",
    subscription_plan: "FREE_TRIAL",
    subscription_status: "TRIAL",
    onboarding_status: "NOT_STARTED",
  });

  const setE = (k, v) => setExtra((f) => ({ ...f, [k]: v }));

  const handleLeadChange = (leadId) => {
    setSelectedLeadId(leadId);
    const lead = leads.find((l) => l.lead_id === parseInt(leadId, 10)) || null;
    setSelectedLead(lead);
    if (lead?.address) setE("address", lead.address);
  };

  const handleSubmit = async () => {
    if (!selectedLeadId) return toast.error("Please select a lead");
    setSaving(true);
    try {
      const payload = {
        gst_no:              extra.gst_no.trim()              || null,
        pan_no:              extra.pan_no.trim()              || null,
        address:             extra.address.trim()             || selectedLead?.address || null,
        country:             extra.country.trim()             || "India",
        subscription_plan:   extra.subscription_plan,
        subscription_status: extra.subscription_status,
        onboarding_status:   extra.onboarding_status,
      };
      const res      = await axiosClient.post(`/customers/convert/${selectedLeadId}`, payload);
      const customer = res.data?.data || res.data;
      toast.success("Lead converted to customer!");
      onConverted(customer);
      onClose();
    } catch (err) {
      toast.error(`Conversion failed: ${getErrorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  };

  const convertibleLeads = leads.filter((l) => !["LOST", "NOT_INTERESTED"].includes(l.lead_status));

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Convert Lead to Customer</h2>
            <p className="text-xs text-slate-400 mt-0.5">Select a lead and fill subscription details</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {convertibleLeads.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle size={32} className="mx-auto text-amber-400 mb-2" />
              <p className="text-sm font-medium text-slate-600">No convertible leads</p>
              <p className="text-xs text-slate-400 mt-1">Add leads first, then convert them.</p>
            </div>
          ) : (
            <>
              <FormField label="Select Lead" required>
                <SelectBox value={selectedLeadId} onChange={(e) => handleLeadChange(e.target.value)}>
                  <option value="">Choose a lead…</option>
                  {convertibleLeads.map((l) => (
                    <option key={l.lead_id} value={l.lead_id}>
                      {l.company_name} ({l.contact_person || "No contact"}) — {l.lead_status}
                    </option>
                  ))}
                </SelectBox>
              </FormField>

              {selectedLead && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-sm space-y-1">
                  <p className="font-semibold text-slate-800">{selectedLead.company_name}</p>
                  <p className="text-xs text-slate-500">
                    {selectedLead.contact_person || "—"} ·{" "}
                    {selectedLead.email || "No email"} ·{" "}
                    {selectedLead.mobile || "No phone"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {[selectedLead.city, selectedLead.state].filter(Boolean).join(", ") || "No location"} · {selectedLead.lead_status}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <FormField label="Subscription Plan" required>
                  <SelectBox value={extra.subscription_plan} onChange={(e) => setE("subscription_plan", e.target.value)}>
                    {Object.entries(SUBSCRIPTION_PLANS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </SelectBox>
                </FormField>
                <FormField label="Subscription Status" required>
                  <SelectBox value={extra.subscription_status} onChange={(e) => setE("subscription_status", e.target.value)}>
                    {Object.entries(SUBSCRIPTION_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </SelectBox>
                </FormField>
              </div>

              <FormField label="Onboarding Status" required>
                <SelectBox value={extra.onboarding_status} onChange={(e) => setE("onboarding_status", e.target.value)}>
                  {Object.entries(ONBOARDING_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              </FormField>

              <div className="grid grid-cols-2 gap-4">
                <FormField label="GST No">
                  <InputBox value={extra.gst_no} onChange={(e) => setE("gst_no", e.target.value)} placeholder="27AAACG1234F1Z5" maxLength={15} />
                </FormField>
                <FormField label="PAN No">
                  <InputBox value={extra.pan_no} onChange={(e) => setE("pan_no", e.target.value.toUpperCase())} placeholder="ABCDE1234F" maxLength={10} />
                </FormField>
              </div>

              <FormField label="Country">
                <InputBox value={extra.country} onChange={(e) => setE("country", e.target.value)} placeholder="India" />
              </FormField>
              <FormField label="Address">
                <TextArea rows={2} value={extra.address} onChange={(e) => setE("address", e.target.value)} placeholder="Full office address" />
              </FormField>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !selectedLeadId || convertibleLeads.length === 0}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-60 flex items-center gap-2">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Converting…</> : <><CheckCircle size={14}/>Convert to Customer</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Add Customer Modal ────────────────────────────────────────────────────
function CustomerModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!form.company_name.trim()) return toast.error("Company name is required");

    const payload = {
      company_name:        form.company_name.trim(),
      contact_person:      form.contact_person.trim()  || null,
      email:               form.email.trim()           || null,
      mobile:              form.mobile.trim()           || null,
      customer_type:       form.customer_type          || "EPC",
      city:                form.city.trim()             || null,
      state:               form.state.trim()            || null,
      country:             form.country.trim()          || "India",
      address:             form.address.trim()          || null,
      gst_no:              form.gst_no.trim()           || null,
      pan_no:              form.pan_no.trim()            || null,
      subscription_plan:   form.subscription_plan       || "FREE_TRIAL",
      subscription_status: form.subscription_status     || "TRIAL",
      onboarding_status:   form.onboarding_status       || "NOT_STARTED",
    };

    setSaving(true);
    try {
      let res;
      try {
        res = await axiosClient.post("/customers/", payload);
      } catch (err) {
        if (err.response?.status === 405) {
          res = await axiosClient.post("/customers", payload);
        } else throw err;
      }
      const created = res.data?.data || res.data;
      toast.success("Customer created successfully!");
      onCreated(created);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err) || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Add Customer</h2>
            <p className="text-xs text-slate-400 mt-0.5">Add a customer manually without converting a lead</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Company</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Company Name" required>
                <InputBox required value={form.company_name} onChange={(e) => set("company_name", e.target.value)} placeholder="e.g. GreenFuture Solar" />
              </FormField>
              <FormField label="Customer Type">
                <SelectBox value={form.customer_type} onChange={(e) => set("customer_type", e.target.value)}>
                  {CUSTOMER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </SelectBox>
              </FormField>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Contact</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Contact Person">
                <InputBox value={form.contact_person} onChange={(e) => set("contact_person", e.target.value)} placeholder="Full name" />
              </FormField>
              <FormField label="Mobile">
                <InputBox value={form.mobile} onChange={(e) => set("mobile", e.target.value)} placeholder="+91 00000 00000" />
              </FormField>
              <div className="md:col-span-2">
                <FormField label="Email">
                  <InputBox type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="contact@company.com" />
                </FormField>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Location</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="City">
                <InputBox value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="City" />
              </FormField>
              <FormField label="State">
                <InputBox value={form.state} onChange={(e) => set("state", e.target.value)} placeholder="State" />
              </FormField>
              <FormField label="Country">
                <InputBox value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="India" />
              </FormField>
              <div className="md:col-span-2">
                <FormField label="Address">
                  <TextArea rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Full office address" />
                </FormField>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Tax Information</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="GST No">
                <InputBox value={form.gst_no} onChange={(e) => set("gst_no", e.target.value)} placeholder="27AAACG1234F1Z5" maxLength={15} />
              </FormField>
              <FormField label="PAN No">
                <InputBox value={form.pan_no} onChange={(e) => set("pan_no", e.target.value.toUpperCase())} placeholder="ABCDE1234F" maxLength={10} />
              </FormField>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Subscription</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField label="Plan">
                <SelectBox value={form.subscription_plan} onChange={(e) => set("subscription_plan", e.target.value)}>
                  {Object.entries(SUBSCRIPTION_PLANS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              </FormField>
              <FormField label="Subscription Status">
                <SelectBox value={form.subscription_status} onChange={(e) => set("subscription_status", e.target.value)}>
                  {Object.entries(SUBSCRIPTION_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              </FormField>
              <FormField label="Onboarding Status">
                <SelectBox value={form.onboarding_status} onChange={(e) => set("onboarding_status", e.target.value)}>
                  {Object.entries(ONBOARDING_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </SelectBox>
              </FormField>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">Cancel</button>
          <button onClick={handleSubmit} disabled={saving}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
            {saving ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Creating…</> : <><Plus size={14}/>Add Customer</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Customers Page (with auto-refresh + ALL leads for conversion) ─────
function CustomersPage() {
  const { user } = useAuth();
  const isAdminOrManager = user?.role === "ADMIN" || user?.role === "SALES_MANAGER";

  const [customers, setCustomers]               = useState([]);
  const [leads, setLeads]                       = useState([]);
  const [loading, setLoading]                   = useState(true);
  const [search, setSearch]                     = useState("");
  const [searchInput, setSearchInput]           = useState("");
  const [page, setPage]                         = useState(1);
  const [pagination, setPagination]             = useState(null);
  const [showCreateModal, setShowCreateModal]   = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [filterPlan, setFilterPlan]             = useState("");
  const [filterSubStatus, setFilterSubStatus]   = useState("");
  const [filterOnboard, setFilterOnboard]       = useState("");
  const [filterType, setFilterType]             = useState("");
  const [showFilters, setShowFilters]           = useState(false);
  const [apiAvailable, setApiAvailable]         = useState(true);
  const [exporting, setExporting]               = useState(false);

  const activeFilters = [filterPlan, filterSubStatus, filterOnboard, filterType].filter(Boolean).length;

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (search)          params.set("search",              search);
      if (filterPlan)      params.set("plan",                filterPlan);
      if (filterSubStatus) params.set("subscription_status", filterSubStatus);
      if (filterOnboard)   params.set("onboarding_status",   filterOnboard);
      if (filterType)      params.set("customer_type",       filterType);

      const res = await axiosClient.get(`/customers/?${params}`);
      setCustomers(res.data.data || []);
      setPagination(res.data.pagination || null);
      setApiAvailable(true);
    } catch (err) {
      if (err.response?.status === 404) setApiAvailable(false);
      else toast.error("Failed to load customers");
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterPlan, filterSubStatus, filterOnboard, filterType]);

  // ✅ FIX: Fetch ALL leads by looping through all pages
  const loadLeads = useCallback(async () => {
    try {
      let allLeads = [];
      let currentPage = 1;
      const limit = 100;
      let hasMore = true;

      while (hasMore) {
        const res = await axiosClient.get(`/leads/?page=${currentPage}&limit=${limit}`);
        const pageData = res.data.data || [];
        allLeads = [...allLeads, ...pageData];
        
        const paginationData = res.data.pagination;
        if (!paginationData || currentPage >= paginationData.pages) {
          hasMore = false;
        } else {
          currentPage++;
        }
      }
      
      setLeads(allLeads);
      console.log(`Loaded ${allLeads.length} leads for conversion dropdown`);
    } catch (err) {
      console.error("Failed to load leads", err);
      try {
        const fallbackRes = await axiosClient.get("/leads/");
        setLeads(fallbackRes.data.data || []);
      } catch (e) {
        console.error("Fallback failed", e);
        setLeads([]);
      }
    }
  }, []);

  useEffect(() => { loadCustomers(); loadLeads(); }, [loadCustomers, loadLeads]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearFilters = () => {
    setFilterPlan(""); setFilterSubStatus(""); setFilterOnboard(""); setFilterType(""); setPage(1);
  };

  // ─── AUTO-REFRESH HANDLERS ───────────────────────────────────────────────
  const handleCustomerCreated = async (c) => {
    await loadCustomers();
    await loadLeads(); // Refresh leads list as well
    setPage(1);
  };

  const handleCustomerUpdated = async (c) => {
    await loadCustomers();
    if (selectedCustomer?.customer_id === c.customer_id) setSelectedCustomer(c);
  };

  const handleCustomerDeleted = async (id) => {
    await loadCustomers();
    if (selectedCustomer?.customer_id === id) setSelectedCustomer(null);
  };

  const getLeadName = (leadId) => {
    if (!leadId) return "—";
    return leads.find((l) => l.lead_id === leadId)?.company_name || "—";
  };

  // ─── Export CSV ──────────────────────────────────────────────────────────
  const exportToCSV = async () => {
    setExporting(true);
    try {
      let allCustomers = [];
      let currentPage = 1;
      const limit = 100;
      let hasMore = true;

      while (hasMore) {
        const params = new URLSearchParams({ page: currentPage, limit });
        if (search)          params.set("search", search);
        if (filterPlan)      params.set("plan", filterPlan);
        if (filterSubStatus) params.set("subscription_status", filterSubStatus);
        if (filterOnboard)   params.set("onboarding_status", filterOnboard);
        if (filterType)      params.set("customer_type", filterType);

        const res = await axiosClient.get(`/customers/?${params}`);
        const pageData = res.data.data || [];
        allCustomers = [...allCustomers, ...pageData];

        const paginationData = res.data.pagination;
        if (!paginationData || currentPage >= paginationData.pages) {
          hasMore = false;
        } else {
          currentPage++;
        }
      }

      if (allCustomers.length === 0) {
        toast("No customers to export", { icon: "ℹ️" });
        return;
      }

      const cols = [
        { key: "customer_id",         h: "Customer ID"         },
        { key: "company_name",        h: "Company"             },
        { key: "contact_person",      h: "Contact Person"      },
        { key: "email",               h: "Email"               },
        { key: "mobile",              h: "Mobile"              },
        { key: "customer_type",       h: "Customer Type"       },
        { key: "city",                h: "City"                },
        { key: "state",               h: "State"               },
        { key: "country",             h: "Country"             },
        { key: "address",             h: "Address"             },
        { key: "gst_no",              h: "GST No"              },
        { key: "pan_no",              h: "PAN No"              },
        { key: "subscription_plan",   h: "Subscription Plan"   },
        { key: "subscription_status", h: "Subscription Status" },
        { key: "onboarding_status",   h: "Onboarding Status"   },
        { key: "converted_at",        h: "Converted At"        },
        { key: "created_at",          h: "Created At"          },
        { key: "updated_at",          h: "Updated At"          },
      ];

      const planLabel   = (v) => SUBSCRIPTION_PLANS[v]?.label   || v || "";
      const subLabel    = (v) => SUBSCRIPTION_STATUS[v]?.label  || v || "";
      const boardLabel  = (v) => ONBOARDING_STATUS[v]?.label    || v || "";
      const formatDate  = (v) => v ? new Date(v).toLocaleString("en-IN") : "";

      const resolveValue = (row, key) => {
        const v = row[key];
        if (key === "subscription_plan")   return planLabel(v);
        if (key === "subscription_status") return subLabel(v);
        if (key === "onboarding_status")   return boardLabel(v);
        if (["converted_at", "created_at", "updated_at"].includes(key)) return formatDate(v);
        return v;
      };

      const esc = (v) => {
        if (v == null) return "";
        const s = String(v).replace(/"/g, '""');
        return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s}"` : s;
      };

      const BOM = "\uFEFF";
      const csv = BOM + [
        cols.map((c) => c.h).join(","),
        ...allCustomers.map((row) => cols.map((c) => esc(resolveValue(row, c.key))).join(",")),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `smartcrm-customers-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${allCustomers.length} customer${allCustomers.length !== 1 ? "s" : ""}`);
    } catch (err) {
      console.error(err);
      toast.error("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  if (!apiAvailable && !loading) {
    return (
      <div className="space-y-6">
        <PageHeader total={null} onConvert={() => setShowConvertModal(true)} onCreate={() => setShowCreateModal(true)} onExport={exportToCSV} exporting={exporting} />
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center">
          <AlertCircle size={48} className="mx-auto text-yellow-600 mb-3" />
          <h3 className="text-lg font-semibold text-yellow-800">Customers API Not Available</h3>
          <p className="text-yellow-700 mt-2 max-w-md mx-auto text-sm">The <code className="font-mono bg-yellow-100 px-1 rounded">/customers/</code> endpoint is not responding.</p>
          <button onClick={() => { setApiAvailable(true); loadCustomers(); }} className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition text-sm font-semibold">Retry</button>
        </div>
        {showCreateModal  && <CustomerModal    onClose={() => setShowCreateModal(false)}  onCreated={handleCustomerCreated} />}
        {showConvertModal && <ConvertLeadModal onClose={() => setShowConvertModal(false)} onConverted={handleCustomerCreated} leads={leads} />}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader total={pagination?.total} onConvert={() => setShowConvertModal(true)} onCreate={() => setShowCreateModal(true)} onExport={exportToCSV} exporting={exporting} />

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by company, contact, email, or GST…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 transition"
            />
            {searchInput && (
              <button onClick={() => setSearchInput("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500">
                <X size={14} />
              </button>
            )}
          </div>
          <button onClick={() => setShowFilters((f) => !f)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition ${showFilters || activeFilters > 0 ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`}>
            <Filter size={15} /> Filters
            {activeFilters > 0 && <span className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{activeFilters}</span>}
          </button>
          <button onClick={loadCustomers} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition" title="Refresh">
            <RefreshCcw size={15} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
            <SelectBox value={filterPlan} onChange={(e) => { setFilterPlan(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Plans</option>
              {Object.entries(SUBSCRIPTION_PLANS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterSubStatus} onChange={(e) => { setFilterSubStatus(e.target.value); setPage(1); }} className="w-48 text-sm py-2">
              <option value="">All Sub Statuses</option>
              {Object.entries(SUBSCRIPTION_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterOnboard} onChange={(e) => { setFilterOnboard(e.target.value); setPage(1); }} className="w-44 text-sm py-2">
              <option value="">All Onboarding</option>
              {Object.entries(ONBOARDING_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </SelectBox>
            <SelectBox value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }} className="w-44 text-sm py-2">
              <option value="">All Types</option>
              {CUSTOMER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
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
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Company</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Contact</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Type</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Plan</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Subscription</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Onboarding</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Location</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">From Lead</th>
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
                    <td className="px-5 py-4"><div className="h-4 bg-slate-100 rounded-full w-3/4" /></td>
                  </tr>
                ))
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-16">
                    <FileText size={32} className="mx-auto text-slate-200 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No customers found</p>
                    <p className="text-slate-300 text-xs mt-1">Convert a WON lead or add a customer manually</p>
                  </td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr key={customer.customer_id} className="hover:bg-blue-50/30 transition group cursor-pointer" onClick={() => setSelectedCustomer(customer)}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-sm flex-shrink-0">
                          {customer.company_name?.[0]?.toUpperCase() || "?"}
                        </div>
                        <span className="font-medium text-slate-800 text-sm">{customer.company_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">{customer.contact_person || "—"}</p>
                      {customer.email  && <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><MailIcon size={10}/>{customer.email}</p>}
                      {customer.mobile && <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5"><PhoneIcon size={10}/>{customer.mobile}</p>}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{customer.customer_type || "—"}</td>
                    <td className="px-5 py-4"><PlanBadge plan={customer.subscription_plan} /></td>
                    <td className="px-5 py-4"><SubscriptionStatusBadge status={customer.subscription_status} /></td>
                    <td className="px-5 py-4"><OnboardingStatusBadge status={customer.onboarding_status} /></td>
                    <td className="px-5 py-4 text-sm text-slate-600">{([customer.city, customer.state].filter(Boolean).join(", ") || "—")}</td>
                    <td className="px-5 py-4 text-sm text-slate-500">{getLeadName(customer.lead_id)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition">
                        <button onClick={(e) => { e.stopPropagation(); setSelectedCustomer(customer); }} className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition" title="View / Edit"><Eye size={15} /></button>
                        {isAdminOrManager && (
                          <button onClick={async (e) => {
                            e.stopPropagation();
                            if (!window.confirm(`Delete "${customer.company_name}"?`)) return;
                            try {
                              await axiosClient.delete(`/customers/${customer.customer_id}`);
                              await handleCustomerDeleted(customer.customer_id);
                              toast.success("Customer deleted");
                            } catch (err) { toast.error(getErrorMessage(err)); }
                          }} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition" title="Delete"><Trash2 size={15} /></button>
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
            <p className="text-xs text-slate-400">Showing <span className="font-semibold text-slate-600">{((page - 1) * 10) + 1}–{Math.min(page * 10, pagination.total)}</span> of <span className="font-semibold text-slate-600">{pagination.total}</span></p>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronLeft size={16} /></button>
              {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => {
                const p = i + 1;
                return <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-lg text-sm font-medium ${page === p ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"}`}>{p}</button>;
              })}
              <button disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>

      {showCreateModal  && <CustomerModal    onClose={() => setShowCreateModal(false)}  onCreated={handleCustomerCreated} />}
      {showConvertModal && <ConvertLeadModal onClose={() => setShowConvertModal(false)} onConverted={handleCustomerCreated} leads={leads} />}
      {selectedCustomer && (
        <CustomerDrawer customer={selectedCustomer} onClose={() => setSelectedCustomer(null)} onUpdate={handleCustomerUpdated} onDelete={handleCustomerDeleted} leads={leads} isAdminOrManager={isAdminOrManager} />
      )}
    </div>
  );
}

function PageHeader({ total, onConvert, onCreate, onExport, exporting }) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
        <p className="text-sm text-slate-400 mt-0.5">{total != null ? `${total} total · ` : ""}Manage converted customers and subscriptions</p>
      </div>
      <div className="flex gap-2">
        <button onClick={onExport} disabled={exporting} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition shadow-sm disabled:opacity-60">
          {exporting ? <><span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"/>Exporting…</> : <><Download size={15}/>Export CSV</>}
        </button>
        <button onClick={onConvert} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition shadow-sm">
          <RefreshCcw size={15} /> Convert Lead
        </button>
        <button onClick={onCreate} className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm">
          <Plus size={15} /> Add Customer
        </button>
      </div>
    </div>
  );
}

export default CustomersPage;