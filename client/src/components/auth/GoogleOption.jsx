import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let scriptPromise;

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => {
        const google = window.google?.accounts?.id;
        if (google) resolve(google);
        else reject(new Error("Google Identity Services did not initialize."));
      };
      script.onerror = () => { script.remove(); reject(new Error("Unable to load Google Identity Services.")); };
      document.head.appendChild(script);
    }).catch(error => {
      scriptPromise = undefined;
      throw error;
    });
  }
  return scriptPromise;
}

export default function GoogleOption() {
  const navigate = useNavigate();
  const container = useRef(null);
  const setup = useRef(null);
  const token = useRef(null);
  const pending = useRef(false);
  const request = useRef(null);
  const [attempt, setAttempt] = useState(0);
  const [linkRequired, setLinkRequired] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(false);

  const finish = useCallback(async (credential, existingPassword) => {
    if (!credential || pending.current) return;
    const controller = new AbortController();
    request.current = controller;
    pending.current = true;
    setBusy(true);
    setError("");
    setRetry(false);

    try {
      const body = existingPassword ? { credential, password: existingPassword } : { credential };
      const { data } = await api.post("/auth/google", body, { signal: controller.signal });
      token.current = null;
      navigate(data.user.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err.response?.data?.code === "GOOGLE_PASSWORD_REQUIRED") {
        token.current = credential;
        setLinkRequired(true);
        setError(existingPassword ? "That ADNU Prints password did not match. Try again." : "");
      } else {
        token.current = null;
        setLinkRequired(false);
        setError(err.response?.data?.error || "Google sign-in is unavailable. Please try again.");
        setRetry(true);
      }
    } finally {
      pending.current = false;
      if (!controller.signal.aborted) {
        setBusy(false);
        setPassword("");
      }
    }
  }, [navigate]);

  useEffect(() => {
    if (!clientId) return undefined;
    const host = container.current;
    let active = true;
    let observer;
    if (setup.current?.attempt !== attempt) {
      const promise = loadGoogle().then(async google => {
        const { data } = await api.post("/auth/google/challenge");
        return { google, nonce: data.nonce };
      });
      setup.current = { attempt, promise };
    }

    setup.current.promise.then(({ google, nonce }) => {
      if (!active) return;
      google.initialize({
        client_id: clientId,
        nonce,
        callback: response => { if (active) finish(response.credential); }
      });

      let lastWidth;
      function render() {
        const width = Math.min(400, Math.floor(host.clientWidth));
        if (!width || width === lastWidth) return;
        lastWidth = width;
        host.replaceChildren();
        google.renderButton(host, {
          type: "standard",
          theme: "outline",
          shape: "rectangular",
          size: "large",
          text: "continue_with",
          logo_alignment: "center",
          width
        });
      }

      render();
      observer = new ResizeObserver(render);
      observer.observe(host);
    }).catch(error => {
      if (!active) return;
      setError(error.response?.data?.error || "Google sign-in could not be loaded.");
      setRetry(true);
    });

    return () => {
      active = false;
      observer?.disconnect();
      host.replaceChildren();
      request.current?.abort();
      token.current = null;
    };
  }, [attempt, finish]);

  function restart() {
    token.current = null;
    setLinkRequired(false);
    setPassword("");
    setError("");
    setRetry(false);
    setAttempt(previous => previous + 1);
  }

  return <>
    {clientId && <div className="cp-google-flow" aria-busy={busy}>
      <div className="cp-google-host" ref={container} hidden={linkRequired || retry} />
      {busy && <p role="status">Signing in with Google…</p>}
      {error && <p className="cp-error" role="alert">{error}</p>}
      {retry && <button type="button" className="cp-back" onClick={restart}>Try Google again</button>}
      {linkRequired && <form className="cp-google-link" onSubmit={event => {
        event.preventDefault();
        finish(token.current, password);
      }}>
        <p>Connect Google to your existing ADNU Prints account to keep your current role and print history.</p>
        <label className="cp-field">Existing ADNU Prints password
          <input type="password" value={password} onChange={event => setPassword(event.target.value)}
            required maxLength={72} autoComplete="current-password" />
        </label>
        <button className="cp-button cp-fill" disabled={busy}>Connect Google account</button>
        <button type="button" className="cp-back" disabled={busy} onClick={restart}>Cancel</button>
      </form>}
    </div>}
    {clientId && <div className="cp-divider"><span>OR</span></div>}
  </>;
}
