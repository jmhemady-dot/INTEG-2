import { NavLink } from "react-router-dom";
import { AccountMenu, CampusHeader, PageHeading } from "../../components/CampusLayout";

const menu = [
  ["/admin/dashboard", "Overview"],
  ["/admin/requests", "Order Management"],
  ["/admin/status", "Status Updates"],
  ["/admin/queue", "Order Queue"],
  ["/admin/recent", "Recent Orders"],
];

export default function AdminLayout({ title, description, children }) {
  return <div className="cp cp-admin">
    <CampusHeader admin><AccountMenu label="Admin Staff" /></CampusHeader>
    <div className="cp-admin-grid">
      <aside className="cp-admin-sidebar">
        <h2>Admin Menu</h2>
        <nav aria-label="Admin menu">{menu.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}</nav>
        <small>Campus Printing System</small>
      </aside>
      <main className="cp-admin-content">
        <PageHeading title={title}>Manage campus printing requests from one place.</PageHeading>
        {description && <p className="cp-admin-description">{description}</p>}
        {children}
      </main>
    </div>
  </div>;
}

export function Metrics({ entries }) {
  return <div className="cp-metrics">{entries.map(([label, value, detail, tone]) =>
    <div className="cp-card cp-metric" key={label} data-tone={tone}>
      <span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}
    </div>
  )}</div>;
}
