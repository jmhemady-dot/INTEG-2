const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  fullname: {
    type: String,
    required: true,
    trim: true
  },
  student_id: {
    type: String,
    trim: true
  },
  contact_number: {
    type: String,
    trim: true,
    maxlength: 25,
    select: false
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required() {
      return !this.googleId;
    },
    select: false
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  role: {
    type: String,
    enum: ["student", "faculty", "admin"],
    default: "student"
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("User", userSchema);
