import { Navigate } from "react-router-dom";
import { Route } from "react-router-dom";
import { Routes } from "react-router-dom";
 
import { useAuth } from "../context/AuthContext";
 
import MainLayout from "../components/layout/MainLayout";
 
import LoginPage from "../pages/LoginPage";
import DashboardPage from "../pages/DashboardPage";
import LeadsPage from "../pages/LeadsPage";
import LeadKanbanPage from "../pages/LeadKanbanPage";
import TasksPage from "../pages/TasksPage";
import DemosPage from "../pages/DemosPage";
import ProposalsPage from "../pages/ProposalsPage";
import DealsPage from "../pages/DealsPage";
import CustomersPage from "../pages/CustomersPage";
import UsersPage from "../pages/UsersPage";
 
 
const ProtectedRoute = ({ children }) => {
 
  const { isAuthenticated, loading } = useAuth();
 
  if (loading) {
 
    return (
<div className="min-h-screen flex items-center justify-center bg-lightbg">
<div className="text-slate-600 font-medium">
          Loading SmartCRM...
</div>
</div>
    );
  }
 
  if (!isAuthenticated) {
 
    return <Navigate to="/login" replace />;
  }
 
  return children;
};
 
 
const PublicRoute = ({ children }) => {
 
  const { isAuthenticated, loading } = useAuth();
 
  if (loading) {
 
    return (
<div className="min-h-screen flex items-center justify-center bg-lightbg">
<div className="text-slate-600 font-medium">
          Loading SmartCRM...
</div>
</div>
    );
  }
 
  if (isAuthenticated) {
 
    return <Navigate to="/dashboard" replace />;
  }
 
  return children;
};
 
 
function AppRoutes() {
 
  return (
 
    <Routes>
 
      <Route
        path="/login"
        element={
<PublicRoute>
<LoginPage />
</PublicRoute>
        }
      />
 
      <Route
        path="/"
        element={
<ProtectedRoute>
<MainLayout />
</ProtectedRoute>
        }
>
 
        <Route
          index
          element={<Navigate to="/dashboard" replace />}
        />
 
        <Route
          path="dashboard"
          element={<DashboardPage />}
        />
 
        <Route
          path="leads"
          element={<LeadsPage />}
        />
 
        <Route
          path="lead-kanban"
          element={<LeadKanbanPage />}
        />
 
        <Route
          path="tasks"
          element={<TasksPage />}
        />
 
        <Route
          path="demos"
          element={<DemosPage />}
        />
 
        <Route
          path="proposals"
          element={<ProposalsPage />}
        />
 
        <Route
          path="deals"
          element={<DealsPage />}
        />
 
        <Route
          path="customers"
          element={<CustomersPage />}
        />
 
        <Route
          path="users"
          element={<UsersPage />}
        />
 
      </Route>
 
      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
 
    </Routes>
  );
}
 
export default AppRoutes;