import { Outlet } from "react-router-dom";
 
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
 
 
function MainLayout() {
 
  return (
 
    <div className="flex min-h-screen bg-lightbg">
 
      {/* =====================================================
          SIDEBAR
      ===================================================== */}
 
      <Sidebar />
 
      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}
 
      <div className="flex-1 flex flex-col overflow-hidden">
 
        {/* =================================================
            TOPBAR
        ================================================= */}
 
        <Topbar />
 
        {/* =================================================
            PAGE CONTENT
        ================================================= */}
 
        <main className="flex-1 overflow-y-auto p-6">
 
          <Outlet />
 
        </main>
 
      </div>
 
    </div>
  );
}
 
export default MainLayout;