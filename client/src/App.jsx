import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminRequests from "./pages/admin/AdminRequests";
import { Login, Register } from "./pages/AuthPages";
import Dashboard from "./pages/student/Dashboard";
import QueueMonitor from "./pages/student/QueueMonitor";
import SubmitRequest from "./pages/student/SubmitRequest";
import TransactionHistory from "./pages/student/TransactionHistory";
import "./styles/campus-prints.css";

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Dashboard />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/submit-request" element={<SubmitRequest />} />
    <Route path="/queue" element={<QueueMonitor />} />
    <Route path="/history" element={<TransactionHistory />} />
    <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
    <Route path="/admin/dashboard" element={<AdminDashboard />} />
    <Route path="/admin/requests" element={<AdminRequests key="requests" />} />
    <Route path="/admin/status" element={<AdminRequests key="status" view="status" />} />
    <Route path="/admin/queue" element={<AdminRequests key="queue" view="queue" />} />
    <Route path="/admin/recent" element={<AdminRequests key="recent" view="recent" />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter>;
}
