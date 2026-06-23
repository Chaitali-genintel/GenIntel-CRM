function StatusBadge({ status }) {
 
  const value = status || "NA";
 
  const styles = {
 
    NEW: "bg-blue-100 text-blue-700",
 
    CONTACTED: "bg-cyan-100 text-cyan-700",
 
    QUALIFIED: "bg-purple-100 text-purple-700",
 
    DEMO_SCHEDULED: "bg-indigo-100 text-indigo-700",
 
    DEMO_DONE: "bg-violet-100 text-violet-700",
 
    PROPOSAL_SENT: "bg-yellow-100 text-yellow-700",
 
    NEGOTIATION: "bg-orange-100 text-orange-700",
 
    WON: "bg-green-100 text-green-700",
 
    LOST: "bg-red-100 text-red-700",
 
    NOT_INTERESTED: "bg-slate-200 text-slate-700",
 
    FUTURE_FOLLOW_UP: "bg-teal-100 text-teal-700",
 
    ACTIVE: "bg-green-100 text-green-700",
 
    INACTIVE: "bg-red-100 text-red-700",
 
    PENDING: "bg-yellow-100 text-yellow-700",
 
    COMPLETED: "bg-green-100 text-green-700",
 
    OPEN: "bg-blue-100 text-blue-700",
 
    TRIAL: "bg-purple-100 text-purple-700",
  };
 
  return (
 
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[value] || "bg-slate-100 text-slate-700"}`}
>
 
      {value.replaceAll("_", " ")}
 
    </span>
  );
}
 
export default StatusBadge;