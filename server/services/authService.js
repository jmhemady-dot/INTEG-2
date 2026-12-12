const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function register({ fullname, student_id, email, password, role, contact_number }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    return null;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  return User.create({
    fullname: fullname.trim(),
    student_id: student_id?.trim() || "",
    ...(contact_number?.trim() && { contact_number: contact_number.trim() }),
    email: normalizedEmail,
    password: hashedPassword,
    role
  });
}

async function login(email, password) {
  const user = await User.findOne({
    email: email.trim().toLowerCase()
  }).select("+password");

  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return null;
  }

  return user;
}

function createSessionToken(user) {
  return jwt.sign(
    { id: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

function verifySessionToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

function findUserById(id) {
  return User.findById(id);
}

module.exports = { register, login, createSessionToken, verifySessionToken, findUserById };
