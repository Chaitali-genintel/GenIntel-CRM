import { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import {
  Plus, Search, RefreshCcw, Edit2, Trash2, Eye, X, CheckCircle,
  AlertCircle, Filter, ChevronLeft, ChevronRight,
  Users, UserPlus, Lock, Mail, Phone, Shield, Clock,
  User as UserIcon, Key, Save, XCircle, Check, Activity, Power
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
const ROLES = {
  ADMIN: { label: "Admin", color: "bg-red-100 text-red-700 border-red-200" },
  SALES_MANAGER: { label: "Sales Manager", color: "bg-blue-100 text-blue-700 border-blue-200" },
  SALES_EXECUTIVE: { label: "Sales Executive", color: "bg-green-100 text-green-700 border-green-200" },
  MARKETING: { label: "Marketing", color: "bg-purple-100 text-purple-700 border-purple-200" },
  SUPPORT: { label: "Support", color: "bg-amber-100 text-amber-700 border-amber-200" },
};

const STATUS = {
  ACTIVE: { label: "Active", color: "bg-green-100 text-green-700 border-green-200", icon: CheckCircle },
  INACTIVE: { label: "Inactive", color: "bg-gray-100 text-gray-600 border-gray-200", icon: XCircle },
};

const EMPTY_FORM = {
  full_name: "",
  email: "",
  mobile: "",
  password: "",
  confirm_password: "",
  role: "SALES_EXECUTIVE",
};

// ─── Shared UI primitives ──────────────────────────────────────────────────
function RoleBadge({ role }) {
  const cfg = ROLES[role] || ROLES.SALES_EXECUTIVE;
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const cfg = STATUS[status] || STATUS.ACTIVE;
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

// ─── Add User Modal ────────────────────────────────────────────────────────
function AddUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const err = {};
    if (!form.full_name.trim()) err.full_name = "Full name required";
    if (!form.email.trim()) err.email = "Email required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) err.email = "Invalid email";
    if (!form.password) err.password = "Password required";
    else if (form.password.length < 6) err.password = "Password must be at least 6 characters";
    if (form.password !== form.confirm_password) err.confirm_password = "Passwords do not match";
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const res = await axiosClient.post("/auth/register", {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim() || null,
        password: form.password,
        role: form.role,
      });
      const user = res.data?.data || res.data;
      toast.success("User created successfully");
      onCreated(user);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err) || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Add New User</h2>
            <p className="text-xs text-slate-400 mt-0.5">Create a new system user</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <FormField label="Full Name" required>
            <InputBox
              required
              value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)}
              placeholder="John Doe"
            />
            {errors.full_name && <p className="text-xs text-red-500 mt-1">{errors.full_name}</p>}
          </FormField>

          <FormField label="Email" required>
            <InputBox
              type="email"
              required
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="john@example.com"
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </FormField>

          <FormField label="Mobile">
            <InputBox
              value={form.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              placeholder="+91 00000 00000"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Password" required>
              <InputBox
                type="password"
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="******"
              />
              {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
            </FormField>
            <FormField label="Confirm Password" required>
              <InputBox
                type="password"
                value={form.confirm_password}
                onChange={(e) => set("confirm_password", e.target.value)}
                placeholder="******"
              />
              {errors.confirm_password && <p className="text-xs text-red-500 mt-1">{errors.confirm_password}</p>}
            </FormField>
          </div>

          <FormField label="Role">
            <SelectBox value={form.role} onChange={(e) => set("role", e.target.value)}>
              <option value="ADMIN">Admin</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="MARKETING">Marketing</option>
              <option value="SUPPORT">Support</option>
            </SelectBox>
          </FormField>
        </form>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
            {saving
              ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Creating…</>
              : <><UserPlus size={14}/>Add User</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Edit User Drawer ──────────────────────────────────────────────────────
function EditUserDrawer({ user, onClose, onUpdate, currentUserId }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: user.full_name,
    role: user.role,
    status: user.status,
    password: "",
    confirm_password: "",
  });
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const err = {};
    if (!form.full_name.trim()) err.full_name = "Full name required";
    if (form.password && form.password.length < 6) err.password = "Password must be at least 6 characters";
    if (form.password !== form.confirm_password) err.confirm_password = "Passwords do not match";
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        role: form.role,
        status: form.status,
      };
      if (form.password) payload.password = form.password;
      const res = await axiosClient.put(`/users/${user.user_id}`, payload);
      const updated = res.data?.data || res.data;
      toast.success("User updated successfully");
      await onUpdate(updated);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err) || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async () => {
    if (!window.confirm(`Activate user "${user.full_name}"? They will be able to log in again.`)) return;
    setSaving(true);
    try {
      const res = await axiosClient.put(`/users/${user.user_id}`, { status: "ACTIVE" });
      toast.success(`User "${user.full_name}" activated successfully`);
      const updated = res.data?.data || res.data;
      await onUpdate(updated);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err) || "Activation failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!window.confirm(`Deactivate user "${user.full_name}"? They will no longer be able to log in.`)) return;
    setSaving(true);
    try {
      await axiosClient.delete(`/users/${user.user_id}`);
      toast.success(`User "${user.full_name}" deactivated`);
      const updated = { ...user, status: "INACTIVE" };
      await onUpdate(updated);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err) || "Deactivation failed");
    } finally {
      setSaving(false);
    }
  };

  const canDeactivate = user.user_id !== currentUserId && user.status === "ACTIVE";
  const canActivate = user.user_id !== currentUserId && user.status === "INACTIVE";

  return (
    <>
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out]">
        <style>{`@keyframes slideIn { from { transform: translateX(100%); opacity:0; } to { transform: translateX(0); opacity:1; } }`}</style>

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
              <Users size={18} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-base leading-tight">{user.full_name}</h2>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Status</p>
            <SelectBox value={form.status} onChange={(e) => set("status", e.target.value)}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </SelectBox>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Full Name</p>
            <InputBox value={form.full_name} onChange={(e) => set("full_name", e.target.value)} />
            {errors.full_name && <p className="text-xs text-red-500 mt-1">{errors.full_name}</p>}
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Role</p>
            <SelectBox value={form.role} onChange={(e) => set("role", e.target.value)}>
              <option value="ADMIN">Admin</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="MARKETING">Marketing</option>
              <option value="SUPPORT">Support</option>
            </SelectBox>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Change Password (optional)</p>
            <InputBox
              type="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="New password"
            />
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>
          <div>
            <InputBox
              type="password"
              value={form.confirm_password}
              onChange={(e) => set("confirm_password", e.target.value)}
              placeholder="Confirm new password"
            />
            {errors.confirm_password && <p className="text-xs text-red-500 mt-1">{errors.confirm_password}</p>}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-between gap-3">
          <div className="flex gap-2">
            {canActivate && (
              <button onClick={handleActivate} disabled={saving}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-green-600 bg-green-50 hover:bg-green-100 transition flex items-center gap-2">
                <Power size={14} /> Activate User
              </button>
            )}
            {canDeactivate && (
              <button onClick={handleDeactivate} disabled={saving}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 transition flex items-center gap-2">
                <XCircle size={14} /> Deactivate User
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition disabled:opacity-60 flex items-center gap-2">
              {saving
                ? <><span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"/>Saving…</>
                : <><Save size={14}/>Save Changes</>}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Main Users Page (with Auto-Refresh) ───────────────────────────────────
function UsersPage() {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === "ADMIN";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [filterRole, setFilterRole] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const activeFilters = [filterRole, filterStatus].filter(Boolean).length;

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (search) params.set("search", search);
      if (filterRole) params.set("role", filterRole);
      if (filterStatus) params.set("status", filterStatus);

      const res = await axiosClient.get(`/users/?${params}`);
      setUsers(res.data.data || []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      toast.error("Failed to load users");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, filterRole, filterStatus, isAdmin]);

  useEffect(() => {
    if (isAdmin) loadUsers();
  }, [loadUsers, isAdmin, page, search, filterRole, filterStatus, refreshTrigger]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const clearFilters = () => {
    setFilterRole(""); setFilterStatus(""); setPage(1);
  };

  const handleUserCreated = async () => {
    setPage(1);
    setRefreshTrigger(prev => prev + 1);
  };

  const handleUserUpdated = async () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Users</h1>
          <p className="text-sm text-slate-400 mt-1">Manage SmartCRM users and roles</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-8 text-center">
          <Shield size={48} className="mx-auto text-yellow-600 mb-3" />
          <h3 className="text-lg font-semibold text-yellow-800">Access Restricted</h3>
          <p className="text-yellow-700 mt-2 max-w-md mx-auto">
            Only administrators can view and manage users.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Users</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {pagination?.total ?? "—"} total users · Manage SmartCRM users and roles
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition shadow-sm"
        >
          <Plus size={16} /> Add User
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, or mobile..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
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
          <button onClick={loadUsers} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 transition">
            <RefreshCcw size={15} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-3 pt-1 border-t border-slate-100">
            <SelectBox value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(1); }} className="w-40 text-sm py-2">
              <option value="">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="SALES_MANAGER">Sales Manager</option>
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="MARKETING">Marketing</option>
              <option value="SUPPORT">Support</option>
            </SelectBox>
            <SelectBox value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="w-36 text-sm py-2">
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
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
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">User</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Email</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Mobile</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Role</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Status</th>
                <th className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Created</th>
                <th className="text-right px-5 py-3.5 text-xs font-bold text-slate-400 uppercase">Actions</th>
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
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-16">
                    <Users size={32} className="mx-auto text-slate-200 mb-3" />
                    <p className="text-slate-400 text-sm font-medium">No users found</p>
                    <p className="text-slate-300 text-xs mt-1">Add your first user using the button above</p>
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr
                    key={user.user_id}
                    className="hover:bg-blue-50/30 transition group cursor-pointer"
                    onClick={() => setSelectedUser(user)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-blue-200 text-blue-600 flex items-center justify-center font-bold text-sm">
                          {user.full_name?.[0]?.toUpperCase() || "U"}
                        </div>
                        <span className="font-medium text-slate-800 text-sm">{user.full_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">{user.email}</td>
                    <td className="px-5 py-4 text-sm text-slate-600">{user.mobile || "—"}</td>
                    <td className="px-5 py-4"><RoleBadge role={user.role} /></td>
                    <td className="px-5 py-4"><StatusBadge status={user.status} /></td>
                    <td className="px-5 py-4 text-sm text-slate-500">
                      {user.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedUser(user); }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                          title="Edit User"
                        >
                          <Edit2 size={15} />
                        </button>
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
            <p className="text-xs text-slate-400">
              Showing <span className="font-semibold text-slate-600">{((page - 1) * 10) + 1}–{Math.min(page * 10, pagination.total)}</span> of{" "}
              <span className="font-semibold text-slate-600">{pagination.total}</span> users
            </p>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(pagination.pages, 7) }, (_, i) => {
                const p = i + 1;
                return (
                  <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-lg text-sm font-medium ${page === p ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"}`}>
                    {p}
                  </button>
                );
              })}
              <button disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreateModal && <AddUserModal onClose={() => setShowCreateModal(false)} onCreated={handleUserCreated} />}
      {selectedUser && (
        <EditUserDrawer
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={handleUserUpdated}
          currentUserId={currentUser?.user_id}
        />
      )}
    </div>
  );
}

export default UsersPage;