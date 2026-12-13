import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { orderNumber } from "../../utils/printOrder";
import { StatusBadge, StudentLayout } from "../../components/CampusLayout";
import { api } from "../../services/api";
import hero from "../../assets/campus/hero.png";

const steps = [
  ["Upload Files", "Choose your document"],
  ["Customize Prints", "Set paper, color and copies"],
  ["Pickup on Campus", "Track your printing request"],
];

export default function Dashboard() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const requiresAccount = pathname === "/dashboard";
  const account = requiresAccount || Boolean(data?.user);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/dashboard/student", { signal: controller.signal })
      .then(({ data: result }) => {
        setData(result);
        setError("");
      })
      .catch(err => {
        if (err.code === "ERR_CANCELED") return;
        setData(null);
        if (err.response?.status === 401) {
          setError("");
          if (requiresAccount) navigate("/login", { replace: true });
          return;
        }
        setError("Unable to load your print summary.");
      });
    return () => controller.abort();
  }, [requiresAccount, navigate]);

  return <StudentLayout landing account={account}>
    <section className="cp-hero" style={{ "--cp-hero-image": `url("${hero}")` }}>
      <div>
        <h1>Print smarter,<br />study better.</h1>
        <p>Campus printing made simple, affordable,<br className="cp-desktop-break" /> and convenient for every student.</p>
        <Link className="cp-button" to="/submit-request">Start Printing</Link>
      </div>
    </section>
    {account && <section className="cp-card cp-work-card cp-student-summary">
      <h2>Your Print Requests</h2>
      {error && <p role="alert">{error}</p>}
      {data && !data.preview && <>
        <p>{data.stats.total} total · {data.stats.pending} pending · {data.stats.completed} completed</p>
        {data.recent.length > 0 && <ul>{data.recent.map(order => <li key={order.id}>
          <strong>{orderNumber(order)}</strong><span>{order.filename}</span><StatusBadge status={order.status} />
        </li>)}</ul>}
      </>}
      <Link to="/history">View Transaction History</Link>
    </section>}
    <section className="cp-how">
      <h2>How Campus Prints Works</h2>
      <ol>{steps.map(([title, description], index) => <li className="cp-card" key={title}>
        <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <div><h3>{title}</h3><p>{description}</p></div>
      </li>)}</ol>
    </section>
  </StudentLayout>;
}
