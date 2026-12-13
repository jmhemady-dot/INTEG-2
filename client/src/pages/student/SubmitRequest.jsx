import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { money } from "../../utils/printOrder";
import { PageHeading, PrintProgress, StudentLayout } from "../../components/CampusLayout";

const stages = [
  ["Upload Your Document", "Start your printing request by selecting a file."],
  ["Customize Your Prints", "Choose how you want your document printed."],
  ["Review Your Price Estimate", "Check your settings and estimated cost before ordering."],
  ["Complete Your Order", "Review your student details and confirm your request."],
];

const initialSettings = {
  paper_size: "A4", color_mode: "Black and White", copies: 1,
  print_type: "Single-sided", orientation: "Portrait", pages: 1,
};
const defaultPaperSizes = [{
  label: "Standard sizes",
  sizes: ["A4", "Letter", "Legal"].map(value => ({ value, label: value })),
}];
const fileTypes = /\.(pdf|doc|docx|jpg|jpeg|png)$/i;
const labels = {
  paper_size: "Paper Size", color_mode: "Print Color", copies: "Number of Copies",
  print_type: "Print Sides", orientation: "Orientation", pages: "Number of Pages",
};

function SelectSetting({ name, settings, onChange, options }) {
  return <label className="cp-field">{labels[name]}
    <select name={name} value={settings[name]} onChange={onChange}>
      {options.map(option => <option value={option} key={option}>
        {option === "Black and White" ? "Black & White" : option}
      </option>)}
    </select>
  </label>;
}

function OrderSummary({ file, settings, total }) {
  return <aside className="cp-card cp-side-card">
    <h2>Order Summary</h2>
    <strong className="cp-filename">{file.name}</strong>
    <p>{settings.paper_size} - {settings.color_mode === "Colored" ? "Color" : "B&W"} - {settings.copies} {Number(settings.copies) === 1 ? "copy" : "copies"}</p>
    <p>{settings.pages} {Number(settings.pages) === 1 ? "page" : "pages"}</p>
    <hr />
    <strong className="cp-total">Total: {money(total)}</strong>
  </aside>;
}

export default function SubmitRequest() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [settings, setSettings] = useState(initialSettings);
  const [paperSizes, setPaperSizes] = useState(defaultPaperSizes);
  const [paperSizesUnavailable, setPaperSizesUnavailable] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileState, setProfileState] = useState("loading");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const unitPrice = settings.color_mode === "Colored" ? 5 : 1;
  const total = settings.pages * settings.copies * unitPrice;
  const fileSize = file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : "";

  useEffect(() => {
    const controller = new AbortController();
    api.get("/auth/me", { signal: controller.signal }).then(({ data }) => {
      setProfile(data.user);
      setProfileState("ready");
    })
      .catch(err => {
        if (err.code === "ERR_CANCELED") return;
        setProfileState(err.response?.status === 401 ? "signed-out" : "failed");
      });
    api.get("/printing/options", { signal: controller.signal })
      .then(({ data }) => setPaperSizes(data.paperSizes))
      .catch(err => {
        if (err.code !== "ERR_CANCELED") setPaperSizesUnavailable(true);
      });

    return () => controller.abort();
  }, []);

  function selectFile(selected) {
    if (!selected) return;
    if (!fileTypes.test(selected.name) || selected.size === 0 || selected.size > 10 * 1024 * 1024) {
      setError("Choose a PDF, DOC, DOCX, JPG, JPEG or PNG file up to 10 MB.");
      return;
    }
    setFile(selected);
    setError("");
  }

  function changeStep(next) {
    setStep(next);
    setError("");
    window.scrollTo(0, 0);
  }

  function updateSetting(event) {
    const { name, value } = event.target;
    setSettings(previous => ({ ...previous, [name]: value }));
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (busy || !file || !profile) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("document", file);
      Object.entries(settings).forEach(([key, value]) => body.append(key, value));
      const { data } = await api.post("/printing", body);
      navigate(`/queue?id=${encodeURIComponent(data.id)}`);
    } catch (err) {
      if (err.response?.status === 401) navigate("/login", { replace: true });
      else setError(err.response?.data?.error || "Could not submit the order. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <StudentLayout account={Boolean(profile)}>
    <PageHeading title={stages[step][0]}>{stages[step][1]}</PageHeading>
    <PrintProgress current={step} />
    {error && <p className="cp-error" role="alert">{error}</p>}
    <div className="cp-two-columns">
      {step === 0 && <>
        <section className="cp-card cp-work-card">
          <div className="cp-drop" data-dragging={dragging}
            onDragOver={event => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); selectFile(event.dataTransfer.files[0]); }}>
            <h2>Upload</h2>
            <strong>Drag and drop your file here</strong>
            <p>PDF, DOC, DOCX, JPG or PNG · Maximum 10 MB</p>
            <input aria-label="Document file" ref={fileInput} type="file" hidden accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={event => { selectFile(event.target.files[0]); event.target.value = ""; }} />
            <button type="button" className="cp-button" onClick={() => fileInput.current.click()}>Browse Files</button>
          </div>
          <div className="cp-upload-footer">
            <div aria-live="polite">{file && <><strong className="cp-filename">Selected file: {file.name}</strong><p>{fileSize}</p></>}</div>
            <button className="cp-button" disabled={!file} onClick={() => changeStep(1)}>Continue</button>
          </div>
        </section>
        <aside className="cp-card cp-side-card">
          <h2>Printing Tips</h2><ul className="cp-tips"><li>Check document formatting</li><li>Use readable font sizes</li><li>Review pages before ordering</li></ul>
        </aside>
      </>}
      {step === 1 && <>
        <form className="cp-card cp-work-card" onSubmit={event => { event.preventDefault(); changeStep(2); }}>
          <div className="cp-form-grid">
            <label className="cp-field">{labels.paper_size}
              <select name="paper_size" value={settings.paper_size} onChange={updateSetting}>
                {paperSizes.map(group => <optgroup key={group.label} label={group.label}>
                  {group.sizes.map(size => <option key={size.value} value={size.value}>{size.label}</option>)}
                </optgroup>)}
              </select>
              {paperSizesUnavailable && <span role="status">Showing standard sizes. Reload to try loading the full list.</span>}
            </label>
            <SelectSetting name="color_mode" options={["Black and White", "Colored"]} settings={settings} onChange={updateSetting} />
            <label className="cp-field">{labels.copies}<input type="number" required min="1" max="100" name="copies" value={settings.copies} onChange={updateSetting} /></label>
            <SelectSetting name="print_type" options={["Single-sided", "Double-sided"]} settings={settings} onChange={updateSetting} />
            <SelectSetting name="orientation" options={["Portrait", "Landscape"]} settings={settings} onChange={updateSetting} />
            <label className="cp-field">{labels.pages}<input type="number" required min="1" max="1000" name="pages" value={settings.pages} onChange={updateSetting} /></label>
          </div>
          <div className="cp-actions"><button type="button" className="cp-back" onClick={() => changeStep(0)}>Back</button><button className="cp-button">Continue</button></div>
        </form>
        <aside className="cp-card cp-side-card"><h2>Document Summary</h2><strong className="cp-filename">{file.name}</strong><p>Pages: {settings.pages}</p><p>File size: {fileSize}</p><div className="cp-note">Ready for printing setup</div></aside>
      </>}
      {step === 2 && <>
        <section className="cp-card cp-work-card">
          <h2>Estimated Printing Cost</h2>
          <dl className="cp-estimate">
            <div><dt>Number of pages</dt><dd>{settings.pages}</dd></div>
            <div><dt>Number of copies</dt><dd>{settings.copies}</dd></div>
            <div><dt>Price per page</dt><dd>{money(unitPrice)}</dd></div>
          </dl>
          <strong className="cp-total">{money(total)}</strong>
          <div className="cp-actions"><button className="cp-back" onClick={() => changeStep(1)}>Back</button><button className="cp-button" onClick={() => changeStep(3)}>Continue</button></div>
        </section>
        <OrderSummary file={file} settings={settings} total={total} />
      </>}
      {step === 3 && <>
        <form className="cp-card cp-work-card" onSubmit={submitOrder}>
          {profileState === "signed-out" && <p className="cp-order-auth">Have an account? <Link to="/login">Sign in</Link> to submit the order.</p>}
          {profileState === "failed" && <p className="cp-error" role="alert">Unable to load your account. Reload the page to try again.</p>}
          <div className="cp-form-grid">
            <label className="cp-field">Full Name<input readOnly value={profile?.fullname || ""} /></label>
            <label className="cp-field">Student ID<input readOnly value={profile?.student_id || ""} /></label>
            <label className="cp-field">Email Address<input readOnly value={profile?.email || ""} /></label>
            <label className="cp-field cp-full-field">Pickup Location<input readOnly value="Campus Printing Station" /></label>
          </div>
          <div className="cp-actions"><button type="button" className="cp-back" disabled={busy} onClick={() => changeStep(2)}>Back</button><button className="cp-button" disabled={busy || !profile}>{busy ? "Submitting…" : "Submit Printing Order"}</button></div>
        </form>
        <OrderSummary file={file} settings={settings} total={total} />
      </>}
    </div>
  </StudentLayout>;
}
