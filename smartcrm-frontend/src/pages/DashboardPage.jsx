import { useEffect, useState, useCallback, useRef } from "react";
import axiosClient from "../api/axiosClient";
import endpoints from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import {
  Users, UserCheck, TrendingUp, Briefcase,
  Video, FileText, CheckSquare, RefreshCcw,
  Flame, Trophy, XCircle, ArrowUpRight, ArrowDownRight,
  Target, BarChart2, Clock, AlertTriangle, CalendarCheck,
  IndianRupee, Percent, Star, Activity, Zap,
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  Tooltip, PieChart, Pie, Cell, CartesianGrid,
} from "recharts";

// ─── Indian currency formatter ────────────────────────────────────────────────

const fmt = {
  number: (n) => {
    const num = Number(n) || 0;
    if (num >= 10_000_000) return `₹${(num / 10_000_000).toFixed(2)}Cr`;
    if (num >= 100_000)    return `₹${(num / 100_000).toFixed(2)}L`;
    if (num >= 1_000)      return `₹${(num / 1_000).toFixed(1)}K`;
    return num === 0 ? "₹0" : `₹${num.toLocaleString("en-IN")}`;
  },
  count: (n) => Number(n || 0).toLocaleString("en-IN"),
  pct:   (a, b) => (b ? ((a / b) * 100).toFixed(1) : "0.0"),
  float: (n, d = 1) => (Number(n) || 0).toFixed(d),
};

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ className = "" }) {
  return <div className={`animate-pulse bg-slate-100 rounded-xl ${className}`} />;
}

// ─── Stat Card themes ─────────────────────────────────────────────────────────

const THEMES = {
  blue:   { bg: "from-blue-600 to-blue-700",     ring: "ring-blue-200",   light: "bg-blue-50",   text: "text-blue-600",   icon: "bg-blue-500/20 text-blue-100"   },
  green:  { bg: "from-emerald-500 to-emerald-600", ring: "ring-emerald-200", light: "bg-emerald-50", text: "text-emerald-600", icon: "bg-emerald-500/20 text-emerald-100" },
  amber:  { bg: "from-amber-500 to-orange-500",  ring: "ring-amber-200",  light: "bg-amber-50",  text: "text-amber-600",  icon: "bg-amber-500/20 text-amber-100"  },
  purple: { bg: "from-violet-600 to-purple-600", ring: "ring-violet-200", light: "bg-violet-50", text: "text-violet-600", icon: "bg-violet-500/20 text-violet-100" },
  rose:   { bg: "from-rose-500 to-pink-600",     ring: "ring-rose-200",   light: "bg-rose-50",   text: "text-rose-600",   icon: "bg-rose-500/20 text-rose-100"    },
  indigo: { bg: "from-indigo-600 to-indigo-700", ring: "ring-indigo-200", light: "bg-indigo-50", text: "text-indigo-600", icon: "bg-indigo-500/20 text-indigo-100" },
  teal:   { bg: "from-teal-500 to-teal-600",     ring: "ring-teal-200",   light: "bg-teal-50",   text: "text-teal-600",   icon: "bg-teal-500/20 text-teal-100"    },
  slate:  { bg: "from-slate-600 to-slate-700",   ring: "ring-slate-200",  light: "bg-slate-50",  text: "text-slate-600",  icon: "bg-slate-500/20 text-slate-100"  },
};

function StatCard({ title, value, icon, color = "blue", trendLabel, featured = false, loading, subValue }) {
  const th = THEMES[color] || THEMES.blue;
  if (loading) return <Skeleton className="h-32" />;

  if (featured) {
    return (
      <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${th.bg} p-5 text-white shadow-lg`}>
        <div className="absolute -top-6 -right-6 w-32 h-32 bg-white/10 rounded-full" />
        <div className="absolute -bottom-8 -right-2 w-20 h-20 bg-white/5 rounded-full" />
        <div className={`w-10 h-10 rounded-xl ${th.icon} flex items-center justify-center mb-4`}>
          {icon}
        </div>
        <p className="text-3xl font-bold tracking-tight">{value}</p>
        {subValue && <p className="text-sm text-white/80 mt-0.5 font-semibold">{subValue}</p>}
        <p className="text-sm text-white/60 mt-1">{title}</p>
        {trendLabel && <p className="text-xs text-white/40 mt-0.5">{trendLabel}</p>}
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md hover:ring-1 ${th.ring} transition-all`}>
      <div className={`w-9 h-9 rounded-xl ${th.light} flex items-center justify-center mb-3`}>
        <span className={th.text}>{icon}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      {subValue && <p className="text-xs font-semibold text-slate-500 mt-0.5">{subValue}</p>}
      <p className="text-sm text-slate-500 mt-0.5">{title}</p>
      {trendLabel && <p className="text-xs text-slate-400 mt-0.5">{trendLabel}</p>}
    </div>
  );
}

// ─── Chart card wrapper ───────────────────────────────────────────────────────

function ChartCard({ title, subtitle, children, loading }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
      <div className="mb-5">
        <h3 className="text-base font-bold text-slate-800">{title}</h3>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {loading ? <Skeleton className="h-64" /> : children}
    </div>
  );
}

// ─── Custom recharts tooltip ──────────────────────────────────────────────────

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-3 py-2">
      <p className="text-xs font-semibold text-slate-600 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-bold" style={{ color: p.color || p.fill }}>
          {typeof p.value === "number" ? p.value.toLocaleString("en-IN") : p.value}
        </p>
      ))}
    </div>
  );
}

// ─── Empty chart placeholder ──────────────────────────────────────────────────

function EmptyChart({ message = "No data available yet" }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 gap-2">
      <BarChart2 size={32} className="text-slate-200" />
      <p className="text-slate-400 text-sm">{message}</p>
    </div>
  );
}

// ─── Pipeline funnel bar ──────────────────────────────────────────────────────

function FunnelBar({ label, value, max, color, pct }) {
  const width = max > 0 ? Math.max(4, (value / max) * 100) : 4;
  return (
    <div className="flex items-center gap-3">
      <p className="text-xs font-medium text-slate-500 w-24 text-right flex-shrink-0">{label}</p>
      <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
        <div
          className="h-full rounded-full flex items-center px-2 transition-all duration-700"
          style={{ width: `${width}%`, backgroundColor: color }}
        >
          {value > 0 && <span className="text-white text-xs font-bold leading-none">{value}</span>}
        </div>
      </div>
      <p className="text-xs text-slate-400 w-10 flex-shrink-0 text-right">{pct}%</p>
    </div>
  );
}

// ─── Section label ────────────────────────────────────────────────────────────

function SectionLabel({ children }) {
  return <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">{children}</p>;
}

// ─── Greeting helper ──────────────────────────────────────────────────────────

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

// ─── FIX: Custom XAxis tick that wraps long labels into two lines ─────────────
// This prevents "Demo Scheduled" and "Not Interested" from being clipped.

function WrappedXAxisTick({ x, y, payload }) {
  const words = String(payload.value).split(" ");
  // Split into max two lines: first word(s) on line 1, rest on line 2
  const mid   = words.length > 1 ? Math.ceil(words.length / 2) : 1;
  const line1 = words.slice(0, mid).join(" ");
  const line2 = words.slice(mid).join(" ");
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0} y={0} dy={12}
        textAnchor="middle"
        fill="#94a3b8"
        fontSize={10}
        fontFamily="Inter, sans-serif"
      >
        {line1}
      </text>
      {line2 && (
        <text
          x={0} y={0} dy={24}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize={10}
          fontFamily="Inter, sans-serif"
        >
          {line2}
        </text>
      )}
    </g>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [summary, setSummary] = useState(null);

  // Reference for polling interval
  const intervalRef = useRef(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await axiosClient.get(endpoints.dashboard.summary);
      setSummary(res.data.data);
    } catch (err) {
      console.error("Dashboard load error:", err);
      setError(err.response?.data?.detail || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load and auto‑refresh every 30 seconds
  useEffect(() => {
    loadDashboard();

    // Start polling
    intervalRef.current = setInterval(() => {
      // Only refresh if the page is visible to save resources
      if (document.visibilityState === "visible") {
        loadDashboard();
      }
    }, 30000); // 30 seconds

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [loadDashboard]);

  // ── Safely destructure all sub-sections with defaults ──────────────────────
  const ls  = summary?.lead_summary      || {};
  const ds  = summary?.deal_summary      || {};
  const cs  = summary?.customer_summary  || {};
  const dem = summary?.demo_summary      || {};
  const pro = summary?.proposal_summary  || {};
  const ts  = summary?.task_summary      || {};
  const fs  = summary?.followup_summary  || {};

  // Lead counts
  const totalLeads         = ls.total_leads          || 0;
  const newLeads           = ls.new_leads            || 0;
  const contactedLeads     = ls.contacted_leads      || 0;
  const qualifiedLeads     = ls.qualified_leads      || 0;
  const demoScheduledLeads = ls.demo_scheduled_leads || 0;
  const demoDoneLeads      = ls.demo_done_leads      || 0;
  const proposalSentLeads  = ls.proposal_sent_leads  || 0;
  const negotiationLeads   = ls.negotiation_leads    || 0;
  const wonLeads           = ls.won_leads            || 0;
  const lostLeads          = ls.lost_leads           || 0;
  const notInterestedLeads = ls.not_interested_leads || 0;
  const hotLeads           = ls.hot_leads            || 0;
  const highLeads          = ls.high_leads           || 0;
  const mediumLeads        = ls.medium_leads         || 0;
  const lowLeads           = ls.low_leads            || 0;

  // Deal counts
  const openDeals     = ds.open_deals       || 0;
  const wonDeals      = ds.won_deals        || 0;
  const lostDeals     = ds.lost_deals       || 0;
  const pipelineValue = ds.pipeline_value   || 0;
  const wonDealValue  = ds.won_deal_value   || 0;
  const winRate       = ds.win_rate_percent || 0;

  // Customer counts
  const totalCustomers  = cs.total_customers  || 0;
  const activeCustomers = cs.active_customers || 0;
  const trialCustomers  = cs.trial_customers  || 0;

  // Derived
  const conversionRate = fmt.pct(wonLeads, totalLeads);

  // ── Chart data ─────────────────────────────────────────────────────────────

  // ✅ FIX: "Demo Scheduled" shortened to "Demo Sched" — avoids XAxis overflow.
  //    The full label still appears in the tooltip (via the original data).
  const leadStatusData = [
    { name: "New",           value: newLeads,           fill: "#3b82f6" },
    { name: "Contacted",     value: contactedLeads,     fill: "#6366f1" },
    { name: "Qualified",     value: qualifiedLeads,     fill: "#8b5cf6" },
    { name: "Demo Scheduled",value: demoScheduledLeads, fill: "#a855f7" }, // ← uses WrappedXAxisTick
    { name: "Demo Done",     value: demoDoneLeads,      fill: "#ec4899" },
    { name: "Proposal",      value: proposalSentLeads,  fill: "#f59e0b" },
    { name: "Negotiation",   value: negotiationLeads,   fill: "#f97316" },
    { name: "Won",           value: wonLeads,           fill: "#22c55e" },
    { name: "Lost",          value: lostLeads,          fill: "#ef4444" },
    { name: "Not Interested",value: notInterestedLeads, fill: "#94a3b8" }, // ← also benefits
  ].filter(d => d.value > 0);

  const dealStatusData = [
    { name: "Open", value: openDeals, fill: "#3b82f6" },
    { name: "Won",  value: wonDeals,  fill: "#22c55e" },
    { name: "Lost", value: lostDeals, fill: "#ef4444" },
  ].filter(d => d.value > 0);

  const priorityData = [
    { name: "Hot",    value: hotLeads,    fill: "#ef4444" },
    { name: "High",   value: highLeads,   fill: "#f97316" },
    { name: "Medium", value: mediumLeads, fill: "#3b82f6" },
    { name: "Low",    value: lowLeads,    fill: "#94a3b8" },
  ].filter(d => d.value > 0);

  const customerPlanData = [
    { name: "Free Trial", value: cs.plan_free_trial || 0, fill: "#94a3b8" },
    { name: "Standard",   value: cs.plan_standard   || 0, fill: "#3b82f6" },
    { name: "Pro",        value: cs.plan_pro        || 0, fill: "#8b5cf6" },
    { name: "Enterprise", value: cs.plan_enterprise || 0, fill: "#f59e0b" },
    { name: "Custom",     value: cs.plan_custom     || 0, fill: "#6366f1" },
  ].filter(d => d.value > 0);

  // Sales pipeline funnel
  const funnelMax = totalLeads || 1;
  const funnelStages = [
    { label: "New",         value: newLeads,           color: "#3b82f6", pct: fmt.pct(newLeads,           totalLeads) },
    { label: "Contacted",   value: contactedLeads,     color: "#6366f1", pct: fmt.pct(contactedLeads,     totalLeads) },
    { label: "Qualified",   value: qualifiedLeads,     color: "#8b5cf6", pct: fmt.pct(qualifiedLeads,     totalLeads) },
    { label: "Demo",        value: demoScheduledLeads, color: "#a855f7", pct: fmt.pct(demoScheduledLeads, totalLeads) },
    { label: "Proposal",    value: proposalSentLeads,  color: "#ec4899", pct: fmt.pct(proposalSentLeads,  totalLeads) },
    { label: "Negotiation", value: negotiationLeads,   color: "#f97316", pct: fmt.pct(negotiationLeads,   totalLeads) },
    { label: "Won",         value: wonLeads,           color: "#22c55e", pct: fmt.pct(wonLeads,           totalLeads) },
  ];

  // ── Error state ────────────────────────────────────────────────────────────
  if (error && !loading) return (
    <div className="flex flex-col items-center justify-center h-80 gap-4">
      <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center">
        <XCircle size={28} className="text-red-400" />
      </div>
      <div className="text-center">
        <p className="font-semibold text-slate-700">{error}</p>
        <p className="text-sm text-slate-400 mt-1">Check your connection and try again</p>
      </div>
      <button onClick={loadDashboard}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition">
        <RefreshCcw size={14} /> Retry
      </button>
    </div>
  );

  return (
    <div className="space-y-8 pb-8">

      {/* ── Page header ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Good {getGreeting()}, {user?.full_name?.split(" ")[0] || user?.name?.split(" ")[0] || "there"} 👋
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            &nbsp;· SmartCRM · SolarNova Pipeline
          </p>
        </div>
        <button onClick={loadDashboard} disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition disabled:opacity-50 shadow-sm">
          <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* ── Featured KPI row ───────────────────────────────────────────────── */}
      <div>
        <SectionLabel>Key Metrics</SectionLabel>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="Total Leads"
            value={fmt.count(totalLeads)}
            subValue={`${hotLeads} hot · ${highLeads} high priority`}
            icon={<Users size={20} />}
            color="blue" featured loading={loading}
          />
          <StatCard
            title="Total Customers"
            value={fmt.count(totalCustomers)}
            subValue={`${activeCustomers} active · ${trialCustomers} trial`}
            icon={<UserCheck size={20} />}
            color="green" featured loading={loading}
          />
          <StatCard
            title="Pipeline Value"
            value={fmt.number(pipelineValue)}
            subValue={`${openDeals} open deals`}
            icon={<TrendingUp size={20} />}
            color="amber" featured loading={loading}
          />
          <StatCard
            title="Won Deal Value"
            value={fmt.number(wonDealValue)}
            subValue={`${winRate}% win rate · ${wonDeals} closed`}
            icon={<Trophy size={20} />}
            color="purple" featured loading={loading}
          />
        </div>
      </div>

      {/* ── Secondary stats ────────────────────────────────────────────────── */}
      <div>
        <SectionLabel>Activity Overview</SectionLabel>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard title="Hot Leads"        value={fmt.count(hotLeads)}           icon={<Flame size={18}/>}         color="rose"   loading={loading} />
          <StatCard title="Demos Today"      value={fmt.count(dem.demos_today)}    icon={<Video size={18}/>}         color="indigo" loading={loading} trendLabel={`${dem.demos_this_week || 0} this week`} />
          <StatCard title="Proposals Sent"   value={fmt.count(pro.proposals_sent)} icon={<FileText size={18}/>}      color="amber"  loading={loading} trendLabel={`${pro.acceptance_rate || 0}% acceptance`} />
          <StatCard title="Pending Tasks"    value={fmt.count(ts.pending_tasks)}   icon={<CheckSquare size={18}/>}   color="rose"   loading={loading} trendLabel={`${ts.overdue_tasks || 0} overdue`} />
          <StatCard title="Today Follow-ups" value={fmt.count(fs.today_followups)} icon={<CalendarCheck size={18}/>} color="teal"   loading={loading} trendLabel={`${fs.overdue_followups || 0} overdue`} />
          <StatCard title="Urgent Tasks"     value={fmt.count(ts.urgent_tasks)}    icon={<Zap size={18}/>}           color="rose"   loading={loading} trendLabel={`${ts.due_today || 0} due today`} />
        </div>
      </div>

      {/* ── Conversion rate banner ─────────────────────────────────────────── */}
      {!loading && totalLeads > 0 && (
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl shadow-slate-900/20">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center flex-shrink-0">
              <Target size={26} className="text-white" />
            </div>
            <div>
              <p className="text-white/60 text-sm font-medium">Overall Lead Conversion Rate</p>
              <p className="text-4xl font-bold text-white mt-0.5">
                {conversionRate}<span className="text-2xl text-white/60">%</span>
              </p>
              <p className="text-white/40 text-xs mt-1">{wonLeads} won out of {totalLeads} total leads</p>
            </div>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <p className="text-3xl font-bold text-emerald-400">{wonDeals}</p>
              <p className="text-white/50 text-xs mt-0.5">Won Deals</p>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-red-400">{lostDeals}</p>
              <p className="text-white/50 text-xs mt-0.5">Lost Deals</p>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-amber-400">{openDeals}</p>
              <p className="text-white/50 text-xs mt-0.5">Open Deals</p>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-blue-400">{fmt.float(winRate)}%</p>
              <p className="text-white/50 text-xs mt-0.5">Win Rate</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Charts row ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* ✅ FIX: Lead status bar chart with WrappedXAxisTick + extra bottom margin */}
        <ChartCard
          title="Lead Status Distribution"
          subtitle="All lead stages from New to Won/Lost"
          loading={loading}
        >
          {leadStatusData.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={leadStatusData}
                barSize={28}
                margin={{ top: 16, right: 8, left: -10, bottom: 40 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={<WrappedXAxisTick />}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                  width={28}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc" }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} label={{ position: "top", fontSize: 10, fill: "#64748b" }}>
                  {leadStatusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Deal status pie */}
        <ChartCard
          title="Deal Status Breakdown"
          subtitle="Open / Won / Lost deals"
          loading={loading}
        >
          {dealStatusData.length === 0 ? <EmptyChart /> : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="55%" height={260}>
                <PieChart>
                  <Pie data={dealStatusData} cx="50%" cy="50%" innerRadius={55} outerRadius={95}
                    paddingAngle={3} dataKey="value">
                    {dealStatusData.map((d, i) => <Cell key={i} fill={d.fill} stroke="white" strokeWidth={2} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 flex-1">
                {dealStatusData.map((d) => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.fill }} />
                    <p className="text-sm text-slate-600 flex-1">{d.name}</p>
                    <p className="text-sm font-bold text-slate-800">{d.value}</p>
                    <p className="text-xs text-slate-400 w-12 text-right">{fmt.pct(d.value, openDeals + wonDeals + lostDeals)}%</p>
                  </div>
                ))}
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-400">Win Rate</p>
                  <p className="text-lg font-bold text-slate-800">{fmt.float(winRate)}%</p>
                </div>
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Funnel + Priority + Customer plans ────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Full 7-stage sales funnel */}
        <div className="xl:col-span-2">
          <ChartCard
            title="Sales Pipeline Funnel"
            subtitle="Lead progression through all 7 stages"
            loading={loading}
          >
            {totalLeads === 0 ? <EmptyChart /> : (
              <div className="space-y-3 mt-2">
                {funnelStages.map(s => (
                  <FunnelBar key={s.label} {...s} max={funnelMax} />
                ))}
              </div>
            )}
          </ChartCard>
        </div>

        {/* Lead priority pie */}
        <ChartCard title="Lead Priority Mix" subtitle="HOT / HIGH / MEDIUM / LOW" loading={loading}>
          {priorityData.length === 0 ? <EmptyChart /> : (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={priorityData} cx="50%" cy="50%" outerRadius={68} dataKey="value" paddingAngle={4}>
                    {priorityData.map((d, i) => <Cell key={i} fill={d.fill} stroke="white" strokeWidth={2} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {priorityData.map(d => (
                  <div key={d.name} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.fill }} />
                    <p className="text-sm text-slate-600 flex-1">{d.name}</p>
                    <p className="text-sm font-bold text-slate-800">{d.value}</p>
                    <p className="text-xs text-slate-400 w-10 text-right">{fmt.pct(d.value, totalLeads)}%</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Customer plan breakdown ────────────────────────────────────────── */}
      {!loading && totalCustomers > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* Customer plan bar chart */}
          <ChartCard title="Customer Subscription Plans" subtitle="Distribution across all plan tiers" loading={loading}>
            {customerPlanData.length === 0 ? <EmptyChart /> : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={customerPlanData} barSize={36} margin={{ top: 16, right: 8, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#94a3b8" }} width={28} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "#f8fafc" }} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} label={{ position: "top", fontSize: 11, fill: "#64748b" }}>
                    {customerPlanData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          {/* Onboarding status */}
          <ChartCard title="Customer Onboarding Status" subtitle="Current onboarding progress" loading={loading}>
            {(() => {
              const onboardData = [
                { name: "Not Started", value: cs.onboarding_not_started || 0, fill: "#94a3b8" },
                { name: "In Progress", value: cs.onboarding_in_progress || 0, fill: "#3b82f6" },
                { name: "Completed",   value: cs.onboarding_completed   || 0, fill: "#22c55e" },
                { name: "On Hold",     value: cs.onboarding_on_hold     || 0, fill: "#f59e0b" },
              ].filter(d => d.value > 0);
              return onboardData.length === 0 ? <EmptyChart /> : (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="55%" height={200}>
                    <PieChart>
                      <Pie data={onboardData} cx="50%" cy="50%" innerRadius={45} outerRadius={80}
                        paddingAngle={4} dataKey="value">
                        {onboardData.map((d, i) => <Cell key={i} fill={d.fill} stroke="white" strokeWidth={2} />)}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-3 flex-1">
                    {onboardData.map(d => (
                      <div key={d.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.fill }} />
                        <p className="text-xs text-slate-600 flex-1">{d.name}</p>
                        <p className="text-sm font-bold text-slate-800">{d.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </ChartCard>
        </div>
      )}

      {/* ── Demo & Proposal stats row ──────────────────────────────────────── */}
      {!loading && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          {/* Demo summary cards */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="text-base font-bold text-slate-800 mb-4">Demo Summary</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Scheduled",   value: dem.scheduled_demos   || 0, color: "bg-blue-100 text-blue-700"    },
                { label: "Completed",   value: dem.completed_demos   || 0, color: "bg-green-100 text-green-700"  },
                { label: "Rescheduled", value: dem.rescheduled_demos || 0, color: "bg-yellow-100 text-yellow-700"},
                { label: "Cancelled",   value: dem.cancelled_demos   || 0, color: "bg-red-100 text-red-700"      },
                { label: "No Show",     value: dem.no_show_demos     || 0, color: "bg-gray-100 text-gray-600"    },
                { label: "This Week",   value: dem.demos_this_week   || 0, color: "bg-purple-100 text-purple-700"},
              ].map(d => (
                <div key={d.label} className={`rounded-xl p-3 text-center ${d.color}`}>
                  <p className="text-xl font-bold">{d.value}</p>
                  <p className="text-xs font-medium mt-0.5 opacity-80">{d.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Proposal summary cards */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h3 className="text-base font-bold text-slate-800 mb-1">Proposal Summary</h3>
            <p className="text-xs text-slate-400 mb-4">
              Accepted value: {fmt.number(pro.accepted_value || 0)} · Rate: {pro.acceptance_rate || 0}%
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Draft",    value: pro.draft_proposals    || 0, color: "bg-gray-100 text-gray-600"    },
                { label: "Sent",     value: pro.proposals_sent     || 0, color: "bg-blue-100 text-blue-700"    },
                { label: "Viewed",   value: pro.proposals_viewed   || 0, color: "bg-indigo-100 text-indigo-700"},
                { label: "Accepted", value: pro.accepted_proposals || 0, color: "bg-green-100 text-green-700"  },
                { label: "Rejected", value: pro.rejected_proposals || 0, color: "bg-red-100 text-red-700"      },
                { label: "Expired",  value: pro.expired_proposals  || 0, color: "bg-orange-100 text-orange-700"},
              ].map(d => (
                <div key={d.label} className={`rounded-xl p-3 text-center ${d.color}`}>
                  <p className="text-xl font-bold">{d.value}</p>
                  <p className="text-xs font-medium mt-0.5 opacity-80">{d.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Comprehensive summary table ────────────────────────────────────── */}
      {!loading && (
        <div>
          <SectionLabel>Full Summary Table</SectionLabel>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Metric</th>
                  <th className="text-right px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Value</th>
                  <th className="text-right px-5 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider hidden md:table-cell">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[
                  { label: "Total Leads",         value: fmt.count(totalLeads),          detail: `${hotLeads} hot · ${highLeads} high · ${mediumLeads} medium · ${lowLeads} low` },
                  { label: "Won Leads",           value: fmt.count(wonLeads),            detail: `${fmt.pct(wonLeads, totalLeads)}% of total leads` },
                  { label: "Lost Leads",          value: fmt.count(lostLeads),           detail: `${fmt.pct(lostLeads, totalLeads)}% of total leads` },
                  { label: "In Progress Leads",   value: fmt.count(negotiationLeads + proposalSentLeads + demoDoneLeads + demoScheduledLeads + qualifiedLeads + contactedLeads), detail: "Contacted → Negotiation stages" },
                  { label: "Total Customers",     value: fmt.count(totalCustomers),      detail: `${activeCustomers} active · ${trialCustomers} trial` },
                  { label: "Conversion Rate",     value: `${conversionRate}%`,           detail: `${wonLeads} leads converted to customers` },
                  { label: "Pipeline Value",      value: fmt.number(pipelineValue),      detail: `${openDeals} open deals` },
                  { label: "Won Deal Value",      value: fmt.number(wonDealValue),       detail: `Win rate: ${fmt.float(winRate)}%` },
                  { label: "Total Proposals",     value: fmt.count(pro.total_proposals), detail: `${pro.accepted_proposals || 0} accepted · ${pro.rejected_proposals || 0} rejected` },
                  { label: "Demos Scheduled",     value: fmt.count(dem.scheduled_demos), detail: `${dem.demos_today || 0} today · ${dem.demos_this_week || 0} this week` },
                  { label: "Pending Tasks",       value: fmt.count(ts.pending_tasks),    detail: `${ts.overdue_tasks || 0} overdue · ${ts.urgent_tasks || 0} urgent` },
                  { label: "Today's Follow-ups",  value: fmt.count(fs.today_followups),  detail: `${fs.overdue_followups || 0} overdue follow-ups` },
                ].map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3.5 font-medium text-slate-700">{row.label}</td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900">{row.value}</td>
                    <td className="px-5 py-3.5 text-right text-slate-400 text-xs hidden md:table-cell">{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;