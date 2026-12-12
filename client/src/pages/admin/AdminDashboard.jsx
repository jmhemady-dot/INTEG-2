import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { orderNumber } from "../../utils/printOrder";
import AdminLayout, { Metrics } from "./AdminLayout";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get("/admin/dashboard", { signal: controller.signal })
      .then(({ data }) => setDashboard(data))
      .catch(err => {
        if (err.code === "ERR_CANCELED") return;
        if (err.response?.status === 401) navigate("/login", { replace: true });
        else if (err.response?.status === 403) navigate("/dashboard", { replace: true });
        else setError("Unable to load the overview.");
      });
    return () => controller.abort();
  }, [navigate]);

  const counts = dashboard?.counts ?? {};
  const activity = dashboard?.activity ?? [];
  const peak = Math.max(1, ...activity.map(day => day.count));
  const attention = (dashboard?.recent ?? []).filter(order => order.status !== "Completed").slice(0, 3);
  return <AdminLayout title="Overview">
    {error && <p className="cp-error" role="alert">{error}</p>}
    {!dashboard && !error && <p role="status">Loading overview…</p>}
    {dashboard && <>
      <Metrics entries={[
        ["Total Orders", dashboard.total, `+${activity.reduce((total, day) => total + day.count, 0)} this week`, "blue"],
        ["Pending Orders", counts.Pending, "Need review", "orange"],
        ["Currently Printing", counts.Printing + counts["In Progress"], "In progress", "purple"],
        ["Ready for Pickup", counts["Ready for Pickup"], "Awaiting collection", "green"],
      ]} />
      <div className="cp-admin-overview-grid">
        <section className="cp-card cp-admin-card"><h2>Order Activity</h2><p>Order volume by day</p>
          <ul className="cp-chart" aria-label="Order volume over the past seven days">
            {activity.map(({ date, label, count }) => <li key={date} title={`${label}: ${count}`}><div><span data-peak={count > 0 && count === peak} style={{ height: `${Math.max(3, count / peak * 100)}%` }} /></div><span>{label}</span><span className="visually-hidden">{count} orders</span></li>)}
          </ul>
        </section>
        <section className="cp-card cp-admin-card"><h2>Order Status Summary</h2>
          <div className="cp-status-summary">{["Pending", "Printing", "Ready for Pickup"].map(status => <div key={status} className="cp-badge" data-status={status}><span>{status}</span><strong>{counts[status] || 0}</strong></div>)}</div>
        </section>
      </div>
      <section className="cp-card cp-admin-card"><h2>Needs Attention</h2><p>Orders waiting for staff action</p>
        {attention.length ? <ul className="cp-attention">{attention.map(order => <li key={order.id}>
          <strong>{orderNumber(order)}</strong><span>{order.filename}</span><span>{order.status}</span>
          <Link className="cp-button" to={`/admin/status?id=${encodeURIComponent(order.id)}`}>Review</Link>
        </li>)}</ul> : <p>No recent orders need attention.</p>}
      </section>
    </>}
  </AdminLayout>;
}
