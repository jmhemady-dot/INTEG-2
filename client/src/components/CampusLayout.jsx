import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import seal from "../assets/campus/seal.png";
import { api } from "../services/api";

export function CampusHeader({ admin = false, children }) {
  return (
    <header className={`cp-header ${admin ? "cp-header-admin" : ""}`}>
      <Link className="cp-brand" to={admin ? "/admin/dashboard" : "/"}>
        <img src={seal} width="60" height="60" alt="Ateneo de Naga University seal" />
        <span>Campus Prints</span>
        {admin && <small>Administration</small>}
      </Link>
      {children}
    </header>
  );
}

export function AccountMenu({ label = "Account" }) {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function logout() {
    try {
      await api.post("/auth/logout");
      navigate("/login", { replace: true });
    } catch {
      setError("Could not log out. Try again.");
    }
  }

  return <details className="cp-account">
    <summary>{label}</summary>
    <button type="button" onClick={logout}>Log out</button>
    {error && <p className="cp-account-error" role="alert">{error}</p>}
  </details>;
}

export function StudentLayout({ children, account = false, landing = false }) {
  return <div className="cp">
    <CampusHeader>
      <nav className="cp-top-nav" aria-label="Campus Prints">
        <NavLink to={account ? "/dashboard" : "/"} end>Home</NavLink>
        <NavLink to="/submit-request">Print Document</NavLink>
        <NavLink to="/queue">Track Order</NavLink>
        {account && <><NavLink to="/history">History</NavLink><AccountMenu /></>}
      </nav>
    </CampusHeader>
    <main className={`cp-content ${landing ? "cp-landing-content" : ""}`}>{children}</main>
  </div>;
}

export function PrintProgress({ current }) {
  return <ol className="cp-progress" aria-label="Printing steps">
    {["Upload", "Settings", "Estimate", "Order", "Status"].map((label, index) =>
      <li key={label} data-complete={index <= current} aria-current={index === current ? "step" : undefined}>
        {index + 1}. {label}
      </li>
    )}
  </ol>;
}

export function PageHeading({ title, children }) {
  return <div className="cp-page-heading"><h1>{title}</h1>{children && <p>{children}</p>}</div>;
}

export function StatusBadge({ status }) {
  return <span className="cp-badge" data-status={status}>{status || "Unknown"}</span>;
}
