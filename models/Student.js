const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, trim: true },
    address: { type: String, trim: true },
    subject: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', StudentSchema);
