import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { Shell, ErrorText } from "../../components/auth/AuthShell";
import GoogleOption from "../../components/auth/GoogleOption";
import { errorMessage } from "../../utils/authError";

const fields = [
  ["fullname", "Full Name", "Enter your full name", { autoComplete: "name", minLength: 2, maxLength: 150, required: true }],
  ["student_id", "Student ID", "Enter your student ID", { maxLength: 100, required: true }],
  ["email", "School Email Address", "Enter your school email", { type: "email", autoComplete: "email", required: true }],
  ["contact_number", "Contact Number", "Enter your mobile number", { type: "tel", autoComplete: "tel", maxLength: 25 }],
  ["password", "Password", "Create a password", { type: "password", autoComplete: "new-password", minLength: 8, maxLength: 72, required: true }],
  ["confirm", "Confirm Password", "Re-enter your password", { type: "password", autoComplete: "new-password", required: true }],
];

export function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullname: "", student_id: "", email: "", contact_number: "", role: "student", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function update(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { fullname, student_id, email, contact_number, role, password } = form;
      await api.post("/auth/register", { fullname, student_id, email, contact_number, role, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return <Shell mode="register"><div className="cp-card cp-auth-card">
    <h2>Create an Account</h2><p>Join Campus Prints and make printing easier.</p>
    <GoogleOption /><ErrorText message={error} />
    <form onSubmit={submit}>
      {fields.map(([name, label, placeholder, attrs]) => <label className="cp-field" key={name}>{label}
        <input name={name} placeholder={placeholder} value={form[name]} onChange={update} {...attrs} />
      </label>)}
      <label className="cp-field">Account Type<select name="role" value={form.role} onChange={update}><option value="student">Student</option><option value="faculty">Faculty</option></select></label>
      <button className="cp-button cp-fill" disabled={busy}>{busy ? "Creating account…" : "Create Account"}</button>
    </form>
    <p className="cp-auth-switch">Already have an account? <Link to="/login">Log in here</Link></p>
  </div></Shell>;
}
