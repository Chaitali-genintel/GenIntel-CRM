import { Bell } from "lucide-react";
 
import { Search } from "lucide-react";
 
import { useAuth } from "../../context/AuthContext";
 
 
function Topbar() {
 
  const { user } = useAuth();
 
 
  return (
 
    <div className="h-20 bg-white border-b border-borderclr px-6 flex items-center justify-between">
 
      {/* =====================================================
          SEARCH
      ===================================================== */}
 
      <div className="relative w-[350px]">
 
        <Search
          size={18}
          className="absolute left-4 top-3 text-slate-400"
        />
 
        <input
          type="text"
          placeholder="Search leads, customers, deals..."
          className="w-full bg-slate-100 rounded-xl pl-11 pr-4 py-3 outline-none focus:ring-2 focus:ring-primary"
        />
 
      </div>
 
 
      {/* =====================================================
          RIGHT SECTION
      ===================================================== */}
 
      <div className="flex items-center gap-5">
 
        {/* =================================================
            NOTIFICATION
        ================================================= */}
 
        <button className="relative">
 
          <Bell
            size={22}
            className="text-slate-600"
          />
 
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full"></span>
 
        </button>
 
 
        {/* =================================================
            USER PROFILE
        ================================================= */}
 
        <div className="flex items-center gap-3">
 
          <div className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center font-semibold">
 
            {user?.full_name?.charAt(0)}
 
          </div>
 
          <div>
 
            <div className="font-semibold text-secondary text-sm">
              {user?.full_name}
</div>
 
            <div className="text-xs text-muted">
              {user?.role}
</div>
 
          </div>
 
        </div>
 
      </div>
 
    </div>
  );
}
 
export default Topbar;