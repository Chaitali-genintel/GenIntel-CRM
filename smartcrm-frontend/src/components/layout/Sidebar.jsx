import { NavLink } from "react-router-dom";
 
import {
 
  LayoutDashboard,
 
  Users,
 
  KanbanSquare,
 
  CheckSquare,
 
  Presentation,
 
  FileText,
 
  Briefcase,
 
  Building2,
 
  UserCog,
 
  LogOut
 
} from "lucide-react";
 
import { useAuth } from "../../context/AuthContext";
 
 
function Sidebar() {
 
  const { logout } = useAuth();
 
 
  const menuItems = [
 
    {
      title: "Dashboard",
      icon: <LayoutDashboard size={18} />,
      path: "/dashboard",
    },
 
    {
      title: "Leads",
      icon: <Users size={18} />,
      path: "/leads",
    },
 
    {
      title: "Lead Kanban",
      icon: <KanbanSquare size={18} />,
      path: "/lead-kanban",
    },
 
    {
      title: "Tasks",
      icon: <CheckSquare size={18} />,
      path: "/tasks",
    },
 
    {
      title: "Demos",
      icon: <Presentation size={18} />,
      path: "/demos",
    },
 
    {
      title: "Proposals",
      icon: <FileText size={18} />,
      path: "/proposals",
    },
 
    {
      title: "Deals",
      icon: <Briefcase size={18} />,
      path: "/deals",
    },
 
    {
      title: "Customers",
      icon: <Building2 size={18} />,
      path: "/customers",
    },
 
    {
      title: "Users",
      icon: <UserCog size={18} />,
      path: "/users",
    },
  ];
 
 
  return (
 
    <div className="w-72 bg-white border-r border-borderclr shadow-sidebar flex flex-col">
 
      {/* =====================================================
          LOGO
      ===================================================== */}
 
      <div className="h-20 flex items-center px-6 border-b border-borderclr">
 
        <div>
 
          <h1 className="text-2xl font-bold text-primary">
            SmartCRM
</h1>
 
          <p className="text-xs text-muted">
            GenIntel Technologies
</p>
 
        </div>
 
      </div>
 
 
      {/* =====================================================
          MENU
      ===================================================== */}
 
      <div className="flex-1 overflow-y-auto py-5 px-4">
 
        <div className="space-y-2">
 
          {menuItems.map((item) => (
 
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
 
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium
 
                ${isActive
                  ? "bg-primary text-white shadow-md"
                  : "text-slate-700 hover:bg-slate-100"}`
              }
>
 
              {item.icon}
 
              {item.title}
 
            </NavLink>
          ))}
 
        </div>
 
      </div>
 
 
      {/* =====================================================
          LOGOUT
      ===================================================== */}
 
      <div className="p-4 border-t border-borderclr">
 
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl transition"
>
 
          <LogOut size={18} />
 
          Logout
 
        </button>
 
      </div>
 
    </div>
  );
}
 
export default Sidebar;