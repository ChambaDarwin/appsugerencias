import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Feed from "./pages/Feed";
import Login from "./pages/Login";
import Profile from "./pages/Profile";

function Gate() {
  const { user, loading } = useAuth();

  if (loading)
    return (
      <div className="app-loading">
        <div className="app-spinner" />
        <span>Cargando…</span>
      </div>
    );

  if (!user) return <Login />;

  return (
    <Routes>
      <Route path="/" element={<Feed />} />
      <Route path="/perfil" element={<Profile />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      // Opción A: BrowserRouter con basename
<BrowserRouter basename="/appsugerencias">
        <Gate />
      </BrowserRouter>
    </AuthProvider>
  );
}
