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

export { Shell, ErrorText };
