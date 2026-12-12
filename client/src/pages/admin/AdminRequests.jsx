import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../services/api";
import { money, orderNumber } from "../../utils/printOrder";
import { StatusBadge } from "../../components/CampusLayout";
import AdminLayout, { Metrics } from "./AdminLayout";

const statuses = ["Pending", "In Progress", "Printing", "Ready for Pickup", "Completed"];
const guidance = {
  Pending: "Order received and waiting to be printed",
  "In Progress": "Staff is preparing the document",
  Printing: "Staff is currently printing the document",
  "Ready for Pickup": "Order is complete and ready for collection",
  Completed: "The document has been collected",
};
const views = {
  requests: "Order Management",
  status: "Status Updates",
  queue: "Order Queue",
  recent: "Recent Orders",
};
const descriptions = {
  status: "Select an order to review its details and choose the latest status.",
  queue: "Prioritize pending orders and work through the queue in order.",
  recent: "Review recently submitted orders, their dates, and their current statuses.",
};
const day = 86400000;
const dateFormat = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" });

function dateLabel(date) {
  return date ? dateFormat.format(new Date(date)) : "—";
}

function waiting(order, now) {
  const created = Date.parse(order?.createdAt);
  if (Number.isNaN(created)) return "—";
  const minutes = Math.max(0, Math.floor((now - created) / 60000));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function saveFile(file, name) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportOrders(orders) {
  const cells = [["Order ID", "Student", "Document", "Date", "Price", "Status"],
    ...orders.map(order => [orderNumber(order), order.fullname, order.filename, order.createdAt, order.estimated_cost, order.status])];
  const csv = cells.map(row => row.map(cell => {
    const value = String(cell ?? "");
    const safe = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
  saveFile(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }), "campus-prints-orders.csv");
}

function OrderDetails({ order }) {
  const values = [
    ["Order ID", orderNumber(order)], ["Student", order.fullname], ["Student ID", order.student_id],
    ["Email Address", order.email], ["Uploaded File", order.filename],
    ["Print Settings", [order.paper_size, order.color_mode, order.copies != null ? `${order.copies} copies` : ""].filter(Boolean).join(" • ")],
    ["Pages", order.pages], ["Print Sides", order.print_type], ["Orientation", order.orientation],
  ];
  return <>
    <dl className="cp-details-list">{values.filter(([, value]) => value).map(([label, value]) => <div key={label}>
      <dt>{label}</dt><dd>{value}</dd>
    </div>)}</dl>
    <p>Total Price</p><strong className="cp-total">{money(order.estimated_cost)}</strong>
    <p className="cp-current-status"><StatusBadge status={order.status} /></p>
  </>;
}

function RequestTable({ orders, view, selectedId, onSelect, onView, now }) {
  const queue = view === "queue";
  const recent = view === "recent";
  const columns = queue
    ? ["Priority", "Order ID", "Student", "File", "Wait Time", "Status"]
    : ["Order ID", "Student", recent ? "Document" : "Uploaded File", ...(recent ? ["Date"] : []), "Price", "Status", recent ? "Details" : "Actions"];

  return <div className="cp-table-wrap"><table className="cp-table">
    <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
    <tbody>{orders.map((order, index) => <tr key={order._id}>
      {queue && <td><label className="cp-queue-pick">
        <input type="radio" name="queue-order" aria-label={`Select ${orderNumber(order)}`} checked={selectedId === order._id} onChange={() => onSelect(order._id)} />
        {index + 1}
      </label></td>}
      <td><strong>{orderNumber(order)}</strong></td><td>{order.fullname || "—"}</td><td>{order.filename}</td>
      {queue ? <td>{order.status === "Pending" ? waiting(order, now) : order.status}</td> : <>
        {recent && <td>{dateLabel(order.createdAt)}</td>}
        <td><strong>{money(order.estimated_cost)}</strong></td>
      </>}
      <td><StatusBadge status={order.status} /></td>
      {!queue && <td><div className="cp-inline-actions">
        <button className={recent ? "cp-back" : "cp-button"} onClick={() => onView(order)}>{recent ? "View" : "View Details"}</button>
        {!recent && <Link className="cp-button cp-secondary" to={`/admin/status?id=${encodeURIComponent(order._id)}`}>Manage</Link>}
      </div></td>}
    </tr>)}</tbody>
  </table></div>;
}

export default function AdminRequests({ view = "requests" }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const dialog = useRef(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [dateRange, setDateRange] = useState("7");
  const [filters, setFilters] = useState({ search: "", status: "", days: "7" });
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [selectedId, setSelectedId] = useState("");
  const [chosenStatus, setChosenStatus] = useState("");
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const searchable = view === "requests" || view === "recent";
    const rawSearch = searchable ? filters.search.trim() : "";
    const idSearch = /^CP-\d{4}-(\d+)$/i.exec(rawSearch);
    api.get("/admin/requests", {
      signal: controller.signal,
      params: { search: idSearch ? idSearch[1] : rawSearch, order: view === "recent" ? "recent" : undefined },
    }).then(({ data: result }) => { setData(result); setNow(Date.now()); setError(""); })
      .catch(err => {
        if (err.code === "ERR_CANCELED") return;
        if (err.response?.status === 401) navigate("/login", { replace: true });
        else if (err.response?.status === 403) navigate("/dashboard", { replace: true });
        else setError("Unable to load printing orders.");
      });
    return () => controller.abort();
  }, [filters, navigate, reload, view]);

  useEffect(() => {
    if (detail && !dialog.current.open) dialog.current.showModal();
  }, [detail]);

  const orders = data?.requests || [];
  const queue = orders.filter(order => ["Pending", "In Progress", "Printing"].includes(order.status))
    .sort((first, second) => Number(first.status !== "Pending") - Number(second.status !== "Pending") || first.queue_number - second.queue_number);
  const recent = view === "recent";
  const filtering = view === "requests" || recent;
  const searchId = /^CP-\d{4}-\d+$/i.test(filters.search.trim()) ? filters.search.trim().toUpperCase() : "";
  const rows = view === "queue" ? queue : orders.filter(order =>
    (!filtering || !filters.status || order.status === filters.status) &&
    (!filtering || !searchId || orderNumber(order) === searchId) &&
    (!recent || !filters.days || Date.parse(order.createdAt) >= now - Number(filters.days) * day));
  const selected = orders.find(order => order._id === params.get("id"));
  const firstPending = queue.find(order => order.status === "Pending");
  const inProgress = queue.filter(order => order.status !== "Pending").length;
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" });
  const today = localDate.format(now);
  const completedToday = orders.filter(order => order.status === "Completed" && order.updatedAt && localDate.format(new Date(order.updatedAt)) === today).length;

  function applyFilters(event) {
    event.preventDefault();
    setFilters({ search, status, days: dateRange });
  }

  async function updateStatus(id, value) {
    if (!id || !value || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data: result } = await api.patch(`/admin/requests/${encodeURIComponent(id)}/status`, { status: value });
      setData(current => ({ ...current, requests: current.requests.map(order =>
        order._id === id ? { ...order, status: result.status, updatedAt: new Date().toISOString() } : order) }));
      setChosenStatus("");
      setMessage("Order status updated.");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update the order.");
    } finally {
      setBusy(false);
    }
  }

  async function download(order) {
    setError("");
    try {
      const { data: document } = await api.get(`/admin/requests/${encodeURIComponent(order._id)}/download`, { responseType: "blob" });
      saveFile(document, order.filename);
    } catch {
      setError("Unable to download the document.");
    }
  }

  return <AdminLayout title={views[view]} description={descriptions[view]}>
    {error && <p className="cp-error" role="alert">{error}</p>}
    {message && <p className="cp-note" role="status">{message}</p>}
    {!data && !error && <p role="status">Loading orders…</p>}
    {filtering && <form className="cp-card cp-admin-card cp-filters" onSubmit={applyFilters}>
      {recent && <label className="cp-field">Date Range<select value={dateRange} onChange={event => setDateRange(event.target.value)}>
        <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="">All dates</option>
      </select></label>}
      <label className="cp-field">{recent ? "Search" : "Search Orders"}<input placeholder="Search order ID or student name…" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <label className="cp-field">{recent ? "Status" : "Filter by status"}<select value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">All statuses</option>{statuses.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <button className="cp-button">{recent ? "Apply Filters" : "Search"}</button>
      {recent ? <button type="button" className="cp-button cp-secondary cp-filter-end" disabled={!rows.length} onClick={() => exportOrders(rows)}>Export Report</button> :
        <button type="button" className="cp-button cp-secondary cp-filter-end" disabled title="Manual orders are not configured">+ New Manual Order</button>}
    </form>}
    {view === "queue" && data && <Metrics entries={[
      ["Waiting in Queue", queue.length - inProgress, "Pending orders", "orange"],
      ["In Progress", inProgress, "Being printed", "blue"],
      ["Oldest Request", waiting(firstPending, now), "Needs attention", "red"],
      ["Completed Today", completedToday, "Collected", "green"],
    ]} />}
    {(filtering || view === "queue") && <section className="cp-card cp-admin-card">
      <h2>{recent ? "Order History" : view === "queue" ? "Priority Queue" : "All Printing Orders"}</h2>
      {view === "queue" && <p>Recommended order: oldest pending request first</p>}
      {data && <><RequestTable orders={rows} view={view} selectedId={selectedId} onSelect={setSelectedId} onView={setDetail} now={now} />
        {rows.length === 0 && <p>No matching orders.</p>}
        {view === "queue" ? <div className="cp-inline-actions cp-queue-actions">
          <button className="cp-button" disabled={!selectedId || busy || !queue.some(order => order._id === selectedId && order.status !== "Printing")} onClick={() => updateStatus(selectedId, "Printing")}>Mark Selected as Printing</button>
          <button className="cp-button cp-secondary" onClick={() => setReload(current => current + 1)}>Refresh Queue</button>
        </div> : <p className="cp-count">Showing {rows.length} {rows.length === 1 ? "order" : "orders"}.</p>}
        {data.limited && <p>The report and counts use the first {orders.length} orders returned by the API. Narrow your search for other orders.</p>}
      </>}
    </section>}
    {view === "status" && <div className="cp-admin-status-grid">
      <section className="cp-card cp-admin-card"><h2>Selected Order</h2>
        <label className="cp-field cp-select-order">Order ID
          <select value={selected?._id || ""} onChange={event => { setChosenStatus(""); setParams(event.target.value ? { id: event.target.value } : {}); }}>
            <option value="">Choose an order</option>
            {orders.map(order => <option key={order._id} value={order._id}>{orderNumber(order)} · {order.filename}</option>)}
          </select>
        </label>
        {selected && <OrderDetails order={selected} />}
      </section>
      <section className="cp-card cp-admin-card"><h2>Update Order Status</h2><p>Choose the current stage of this printing request.</p>
        <div className="cp-status-options">{statuses.map(value => <div key={value}>
          <div><strong className="cp-status-text" data-status={value}>{value}</strong><p>{guidance[value]}</p></div>
          <button type="button" className="cp-button" data-status={value} disabled={!selected || busy} aria-pressed={chosenStatus === value} onClick={() => setChosenStatus(value)}>{chosenStatus === value ? "Selected" : "Select"}</button>
        </div>)}</div>
        <button className="cp-button" disabled={!selected || !chosenStatus || chosenStatus === selected.status || busy} onClick={() => updateStatus(selected._id, chosenStatus)}>{busy ? "Saving…" : "Save Status Update"}</button>
      </section>
    </div>}
    <dialog ref={dialog} className="cp-dialog cp-card" aria-labelledby="cp-details-heading" onClose={() => setDetail(null)}>
      {detail && <>
        <div className="cp-dialog-heading"><h2 id="cp-details-heading">Order Details</h2><button className="cp-back" onClick={() => dialog.current.close()}>Close</button></div>
        <OrderDetails order={detail} />
        {error && <p className="cp-error" role="alert">{error}</p>}
        <button className="cp-button" onClick={() => download(detail)}>Download File</button>
      </>}
    </dialog>
  </AdminLayout>;
}
