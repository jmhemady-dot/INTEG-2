import { CampusHeader } from "../CampusLayout";
import hero from "../../assets/campus/hero.png";

function Shell({ mode, children }) {
  return <div className={`cp cp-auth cp-auth-${mode}`}>
    <CampusHeader />
    <main className="cp-auth-layout">
      <section className="cp-auth-hero" style={{ "--cp-hero-image": `url("${hero}")` }}>
        <div>
          <h1>Print smarter,<br />study better.</h1>
          <p>Your campus printing companion.</p>
          <span aria-hidden="true" />
          <p>Upload documents, customize your prints,<br />and track your orders in one convenient place.</p>
        </div>
        <small>Campus Prints / Authentication</small>
      </section>
      <section className="cp-auth-panel">{children}</section>
    </main>
  </div>;
}

function ErrorText({ message }) {
  return message ? <div className="cp-error" role="alert">{message}</div> : null;
}

function GoogleOption() {
  const url = import.meta.env.VITE_GOOGLE_LOGIN_URL;
  const label = <><span aria-hidden="true">G</span>Continue with Google</>;
  return <>
    {url ? <a className="cp-google" href={url}>{label}</a> :
      <button type="button" className="cp-google" disabled title="Google sign-in is not configured">{label}</button>}
    <div className="cp-divider"><span>OR</span></div>
  </>;
}

export { Shell, ErrorText, GoogleOption };
