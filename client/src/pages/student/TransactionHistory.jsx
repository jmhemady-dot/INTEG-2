import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { money, orderNumber } from "../../utils/printOrder";
import { PageHeading, StatusBadge, StudentLayout } from "../../components/CampusLayout";

export default function TransactionHistory() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api.get("/student/history", { params: { search }, signal: controller.signal })
        .then(({ data: result }) => { setData(result); setError(""); })
        .catch(err => {
          if (err.code === "ERR_CANCELED") return;
          if (err.response?.status === 401) navigate("/login", { replace: true });
          else setError("Unable to load history.");
        });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [search, navigate]);

  const stats = data?.stats;
  return <StudentLayout account>
    <PageHeading title="Transaction History">View all your print requests.</PageHeading>
    {error && <p className="cp-error" role="alert">{error}</p>}
    {stats && <div className="cp-metrics">{[
      ["Total Requests", stats.total], ["Completed", stats.completed],
      ["Total Pages", stats.pages], ["Total Cost", money(stats.cost)],
    ].map(([label, value]) => <div className="cp-card cp-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>}
    <section className="cp-card cp-work-card">
      <label className="cp-field cp-history-search">Search orders<input value={search} placeholder="Search file name…" onChange={event => setSearch(event.target.value)} /></label>
      {!data && !error && <p role="status">Loading history…</p>}
      {data && <div className="cp-table-wrap"><table className="cp-table">
        <thead><tr>{["Order ID", "Document", "Copies", "Pages", "Price", "Status", "Date"].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{data.requests.map(order => <tr key={order._id}>
          <td>{order.status === "Completed" ? orderNumber(order) : <Link to={`/queue?id=${encodeURIComponent(order._id)}`}>{orderNumber(order)}</Link>}</td>
          <td>{order.filename}</td><td>{order.copies}</td><td>{order.pages}</td><td>{money(order.estimated_cost)}</td>
          <td><StatusBadge status={order.status} /></td><td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-PH") : "—"}</td>
        </tr>)}</tbody>
      </table>
      {data.requests.length === 0 && <p>No matching requests.</p>}
      {data.limited && <p>Showing the most recent 500 matches.</p>}
      </div>}
    </section>
  </StudentLayout>;
}
