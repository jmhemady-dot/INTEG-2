const authService = require("../services/authService");
const googleAuth = require("../services/googleAuthService");

const googleNonceCookie = "campus_google_nonce";
const googleNonceAge = 15 * 60 * 1000;

function googleCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google"
  };
}

function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.JWT_SECRET);
}

function publicUser(user) {
  return {
    id: user._id,
    fullname: user.fullname,
    student_id: user.student_id,
    email: user.email,
    role: user.role
  };
}

function setSession(res, user) {
  const token = authService.createSessionToken(user);

  res.cookie("campus_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 86400000
  });
}

async function register(req, res) {
  try {
    const { fullname, student_id, email, password, role, contact_number } = req.body;

    if (
      typeof fullname !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      fullname.trim().length < 2 ||
      fullname.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      password.length < 8 ||
      password.length > 72 ||
      !["student", "faculty"].includes(role)
    ) {
      return res.status(400).json({ error: "Invalid registration details" });
    }

    if (student_id != null &&
        (typeof student_id !== "string" || student_id.length > 100)) {
      return res.status(400).json({ error: "Invalid student ID" });
    }

    if (contact_number != null && (typeof contact_number !== "string" ||
        !/^[0-9+() .-]{0,25}$/.test(contact_number))) {
      return res.status(400).json({ error: "Invalid contact number" });
    }

    const user = await authService.register({ fullname, student_id, email, password, role, contact_number });
    if (!user) {
      return res.status(409).json({ error: "Email already registered" });
    }

    setSession(res, user);

    res.status(201).json({
      message: "Registration successful",
      user: publicUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Account already exists" });
    }

    console.error("Registration error:", error.message);
    res.status(500).json({ error: "Registration failed" });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const user = await authService.login(email, password);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    setSession(res, user);

    res.json({
      message: "Login successful",
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ error: "Login failed" });
  }
}

function startGoogleLogin(req, res) {
  if (!googleConfigured()) {
    return res.status(503).json({ error: "Google sign-in is not configured." });
  }

  const { nonce, cookieValue } = googleAuth.createChallenge(googleNonceAge);
  res.set("Cache-Control", "no-store");
  res.cookie(googleNonceCookie, cookieValue, { ...googleCookieOptions(), maxAge: googleNonceAge });
  res.json({ nonce });
}

async function googleLogin(req, res) {
  if (!googleConfigured()) {
    return res.status(503).json({ error: "Google sign-in is not configured." });
  }

  const { credential, password } = req.body ?? {};
  const nonce = googleAuth.readChallenge(req.cookies?.[googleNonceCookie]);
  res.set("Cache-Control", "no-store");

  if (!nonce) {
    return res.status(401).json({ error: "Google sign-in expired. Please try again." });
  }
  if (
    typeof credential !== "string" || !credential || credential.length > 8192 ||
    (password != null && (typeof password !== "string" || password.length > 72))
  ) {
    return res.status(400).json({ error: "Invalid Google sign-in details." });
  }

  let identity;
  try {
    identity = await googleAuth.verifyIdentity(credential, nonce);
  } catch {
    return res.status(401).json({ error: "Could not verify your Google sign-in. Please try again." });
  }
  if (!identity) {
    return res.status(401).json({ error: "Use a verified Gmail or Google Workspace account and try again." });
  }

  try {
    const result = await googleAuth.signIn(identity, password);
    if (result.passwordRequired) {
      return res.status(409).json({
        code: "GOOGLE_PASSWORD_REQUIRED",
        error: "Enter your existing ADNU Prints password to connect this Google account."
      });
    }
    if (result.conflict) {
      return res.status(409).json({ error: "This Google account could not be linked. Sign in with your existing account or try again." });
    }

    res.clearCookie(googleNonceCookie, googleCookieOptions());
    setSession(res, result.user);
    res.json({ message: "Google sign-in successful", user: publicUser(result.user) });
  } catch (error) {
    console.error("Google sign-in error:", error.name);
    res.status(500).json({ error: "Google sign-in failed. Please try again." });
  }
}

function getCurrentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}

function logout(req, res) {
  res.clearCookie("campus_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  });

  res.json({ message: "Logged out successfully" });
}

module.exports = { register, login, startGoogleLogin, googleLogin, getCurrentUser, logout };
