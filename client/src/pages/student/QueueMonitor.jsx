import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../services/api";
import { orderNumber } from "../../utils/printOrder";
import { PageHeading, PrintProgress, StatusBadge, StudentLayout } from "../../components/CampusLayout";

const milestones = [
  ["Order Received", "Your request has been submitted."],
  ["Printing", "Your document is being printed."],
  ["Ready for Pickup", "Collect your document on campus."],
];

export default function QueueMonitor() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get("id") || params.get("request_id");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const { data: queue } = await api.get("/student/queue", { params: { request_id: id }, signal: controller.signal });
        setData(queue);
        setError("");
      } catch (err) {
        if (err.code === "ERR_CANCELED") return;
        if (err.response?.status === 401) navigate("/login", { replace: true });
        else setError("Unable to load your order status. Retrying shortly.");
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [id, navigate]);

  const request = data?.selected;
  const milestone = ["Ready for Pickup", "Completed"].includes(request?.status) ? 2 : ["In Progress", "Printing"].includes(request?.status) ? 1 : 0;

  return <StudentLayout account={Boolean(data)}>
    <PageHeading title="Track Your Printing Order">Check the progress of your campus printing request.</PageHeading>
    <PrintProgress current={4} />
    {error && <p className="cp-error" role="alert">{error}</p>}
    {!data && !error && <p role="status">Loading order status…</p>}
    {data && <div className="cp-two-columns">
      <section className="cp-card cp-work-card">
        {!request ? <>
          <h2>No Active Print Requests</h2><p>Submit a printing order to see its progress here.</p>
          <Link className="cp-button" to="/history">View Order History</Link>
        </> : <>
          <h2 className="cp-order-title">Order #{orderNumber(request)}</h2>
          {data.requests.length > 1 && <label className="cp-field cp-select-order">Select order
            <select value={request._id} onChange={event => setParams({ id: event.target.value })}>
              {data.requests.map(order => <option value={order._id} key={order._id}>{orderNumber(order)} · {order.filename}</option>)}
            </select>
          </label>}
          <StatusBadge status={request.status} />
          <ol className="cp-milestones">{milestones.map(([title, text], index) => <li key={title} data-complete={index <= milestone}>
            <span aria-hidden="true">{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div>
          </li>)}</ol>
        </>}
      </section>
      <aside className="cp-card cp-side-card">
        <h2>Pickup Information</h2><strong>Campus Printing Station</strong>
        {request && <p>Status: {request.status}{request.status === "Pending" && data.ahead > 0 ? ` · ${data.ahead} ahead` : ""}</p>}
        <p>Payment: Pay at pickup</p>
        <Link className="cp-button cp-fill" to="/submit-request">Print Another File</Link>
        {request && <Link className="cp-history-link" to="/history">View Order History</Link>}
      </aside>
    </div>}
  </StudentLayout>;
}
