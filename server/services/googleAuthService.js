const { createHmac, randomBytes, timingSafeEqual } = require("node:crypto");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");

const google = new OAuth2Client();
const noncePattern = /^[a-f0-9]{64}$/;

function signChallenge(challenge) {
  return createHmac("sha256", process.env.JWT_SECRET).update(`campus-google:${challenge}`).digest("hex");
}

function createChallenge(maxAge) {
  const nonce = randomBytes(32).toString("hex");
  const challenge = `${nonce}.${Date.now() + maxAge}`;
  return { nonce, cookieValue: `${challenge}.${signChallenge(challenge)}` };
}

function readChallenge(cookie) {
  if (typeof cookie !== "string") return null;
  const [nonce, expiry, signature, ...extra] = cookie.split(".");
  if (extra.length || !noncePattern.test(nonce) || !noncePattern.test(signature) ||
      !/^\d{13}$/.test(expiry) || Number(expiry) <= Date.now()) return null;

  const expected = signChallenge(`${nonce}.${expiry}`);
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature)) ? nonce : null;
}

async function verifyIdentity(credential, expectedNonce) {
  const ticket = await google.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID
  });
  const { sub, email, email_verified: verified, hd, nonce, name } = ticket.getPayload();
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (
    !noncePattern.test(nonce) ||
    !timingSafeEqual(Buffer.from(nonce), Buffer.from(expectedNonce)) ||
    typeof sub !== "string" || !sub || sub.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    normalizedEmail.length > 254 ||
    verified !== true ||
    (!/@(?:gmail|googlemail)\.com$/.test(normalizedEmail) && !hd)
  ) {
    return null;
  }

  return {
    subject: sub,
    email: normalizedEmail,
    fullname: (typeof name === "string" && name.trim()) || normalizedEmail.split("@")[0]
  };
}

async function signIn(identity, password) {
  const { subject, email, fullname } = identity;
  const linked = await User.findOne({ googleId: subject });
  if (linked) return { user: linked };

  const existing = await User.findOne({ email }).select("+password");
  if (existing?.googleId) return { conflict: true };

  try {
    if (existing) {
      if (!existing.password || !password || !(await bcrypt.compare(password, existing.password))) {
        return { passwordRequired: true };
      }
      const linkedAccount = await User.findOneAndUpdate(
        { _id: existing._id, googleId: null, password: existing.password },
        { $set: { googleId: subject } },
        { new: true }
      );
      return linkedAccount ? { user: linkedAccount } : { conflict: true };
    }

    const user = await User.create({
      googleId: subject, email, fullname: fullname.slice(0, 150),
      student_id: "", role: "student"
    });
    return { user };
  } catch (error) {
    if (error.code !== 11000) throw error;
    const concurrent = await User.findOne({ googleId: subject });
    return concurrent ? { user: concurrent } : { conflict: true };
  }
}

module.exports = { createChallenge, readChallenge, verifyIdentity, signIn };
