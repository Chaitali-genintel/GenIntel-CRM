function StatCard({
  title,
  value,
  icon,
  color = "blue",
  subtitle,
}) {
 
  const colorMap = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    yellow: "bg-yellow-50 text-yellow-600",
    purple: "bg-purple-50 text-purple-600",
    slate: "bg-slate-50 text-slate-600",
  };
 
  return (
 
    <div className="card">
 
      <div className="flex items-center justify-between">
 
        <div>
 
          <p className="text-sm text-muted">
            {title}
</p>
 
          <h3 className="text-3xl font-bold text-secondary mt-2">
            {value}
</h3>
 
          {subtitle && (
 
            <p className="text-xs text-muted mt-2">
              {subtitle}
</p>
          )}
 
        </div>
 
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${colorMap[color]}`}>
 
          {icon}
 
        </div>
 
      </div>
 
    </div>
  );
}
 
export default StatCard;