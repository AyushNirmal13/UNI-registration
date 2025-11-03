require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const Student = require('./models/Student');

const app = express();

// --- Database ---
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/university_registration';

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

// --- App config ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

// --- Sessions (MemoryStore for demo) ---
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 } // 1 hour
  })
);

// Make studentId and flash-like messages available in views
app.use((req, res, next) => {
  res.locals.studentId = req.session.studentId || null;
  res.locals.notice = req.session.notice || null;
  res.locals.error = req.session.error || null;
  delete req.session.notice;
  delete req.session.error;
  next();
});

function requireLogin(req, res, next) {
  if (!req.session.studentId) return res.redirect('/login');
  next();
}

// --- Routes ---
app.get('/', (req, res) => {
  if (req.session.studentId) return res.redirect('/dashboard');
  res.redirect('/login');
});

app.get('/login', (req, res) => {
  if (req.session.studentId) return res.redirect('/dashboard');
  res.render('login');
});

app.post('/login', async (req, res) => {
  const { studentId, password } = req.body;
  const id = (studentId || '').trim();
  const pwd = (password || '').trim();

  if (!id || !pwd) {
    req.session.error = 'Please enter Student ID and Password.';
    return res.redirect('/login');
  }

  // Requirement: login succeeds only if studentId === password
  if (id !== pwd) {
    req.session.error = 'Login failed. Student ID and Password must match.';
    return res.redirect('/login');
  }

  // Set session; we don't create a Student document here.
  req.session.studentId = id;
  req.session.notice = 'Logged in successfully.';
  res.redirect('/dashboard');
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login'));
});

app.get('/dashboard', requireLogin, async (req, res) => {
  const record = await Student.findOne({ studentId: req.session.studentId });
  res.render('dashboard', { record });
});

app.get('/form', requireLogin, async (req, res) => {
  const record = await Student.findOne({ studentId: req.session.studentId });
  res.render('form', { record });
});

app.post('/form/save', requireLogin, async (req, res) => {
  const { name, address, subject, phone, email } = req.body;

  await Student.findOneAndUpdate(
    { studentId: req.session.studentId },
    {
      studentId: req.session.studentId, // ensures the doc is keyed by studentId
      name,
      address,
      subject,
      phone,
      email
    },
    { upsert: true, new: true, runValidators: true }
  );

  req.session.notice = 'Form saved successfully.';
  res.redirect('/dashboard');
});

app.get('/print', requireLogin, async (req, res) => {
  const record = await Student.findOne({ studentId: req.session.studentId });
  if (!record) {
    req.session.error = 'No registration found to print. Please fill the form.';
    return res.redirect('/form');
  }
  res.render('print', { record });
});

app.post('/delete', requireLogin, async (req, res) => {
  await Student.deleteOne({ studentId: req.session.studentId });
  req.session.notice = 'Your registration was deleted.';
  res.redirect('/dashboard');
});

// 404
app.use((req, res) => {
  res.status(404).send('Not Found');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
