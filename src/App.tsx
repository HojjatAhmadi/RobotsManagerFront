import './App.css';
import { Route, Routes, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import Robots from "./pages/Robots";
import ToastContainer from "./components/toast/toast-container.tsx";
import { AuthProvider } from "./contexts/AuthContext";
import { useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const { user, isLoading, error, logout } = useAuth();

  return (
    <>
      <ToastContainer />
      <AuthProvider>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/all/robots/" replace /> : <Home />} />
          <Route
            path="/all/robots/"
            element={<ProtectedRoute />}
          />
        </Routes>
        {error && <div className="error-message">{error}</div>}
      </AuthProvider>
    </>
  );
}

export default App;