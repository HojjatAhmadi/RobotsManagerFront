import './App.css';
import { Route, Routes, Navigate } from "react-router-dom";
import Home from "./pages/Home";
import ToastContainer from "./components/toast/toast-container.tsx";
import { useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  const { user, error } = useAuth();

  return (
    <>
      <ToastContainer />
      <Routes>
        <Route path="/" element={user ? <Navigate to="/all/robots/" replace /> : <Home />} />
        <Route
          path="/all/robots/"
          element={<ProtectedRoute />}
        />
      </Routes>
      {error && <div className="error-message">{error}</div>}
    </>
  );
}

export default App;