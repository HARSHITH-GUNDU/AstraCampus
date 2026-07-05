import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import multer from 'multer';
import pdfParse from 'pdf-parse-fork';
import { getDb } from './db.js';
import { CoordinatorAgent } from './agents/agents.js';
import { StudyAssistantAgent } from './agents/agents.js';
import { mcpServer } from './mcp/mcpServer.js';

const app = express();
const PORT = process.env.PORT || 8000;

// Secrets are loaded from the environment ONLY — never hardcoded. In
// development we allow a generated ephemeral secret so the app still boots,
// but this rotates every restart (invalidating tokens), which is intentional:
// it forces real deployments to set JWT_SECRET explicitly.
const SECRET_KEY = process.env.JWT_SECRET || (() => {
  console.warn('[auth] JWT_SECRET not set — using an ephemeral dev secret. Set JWT_SECRET in .env for stable sessions.');
  return `dev-ephemeral-${Date.now()}-${Math.random().toString(36).slice(2)}`;
})();

// In-memory multipart handling for PDF uploads (we parse text, we don't persist raw files).
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const coordinator = new CoordinatorAgent();
const assistant = new StudyAssistantAgent();

// Middleware: Authenticate JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ detail: 'Token missing' });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ detail: 'Token invalid' });
    req.student = user;
    next();
  });
}

// Auth Routes
app.post('/api/v1/auth/register', async (req, res) => {
  const { email, password, full_name, major, gpa } = req.body;
  const db = await getDb();
  try {
    const existing = await db.get('SELECT id FROM students WHERE email = ?', [email]);
    if (existing) return res.status(400).json({ detail: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const result = await db.run(
      'INSERT INTO students (email, hashed_password, full_name, major, gpa) VALUES (?, ?, ?, ?, ?)',
      [email, hashed, full_name, major, gpa || 'N/A']
    );
    res.json({ id: result.lastID, email, full_name, major, gpa });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

app.post('/api/v1/auth/login', async (req, res) => {
  const { username, password } = req.body; // OAuth2 password form sent via URLSearchParams
  const db = await getDb();
  try {
    const student = await db.get('SELECT * FROM students WHERE email = ?', [username]);
    if (!student || !(await bcrypt.compare(password, student.hashed_password))) {
      return res.status(401).json({ detail: 'Incorrect email or password' });
    }

    const token = jwt.sign({ id: student.id, email: student.email }, SECRET_KEY, { expiresIn: '7d' });
    res.json({ access_token: token, token_type: 'bearer' });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

app.get('/api/v1/auth/me', authenticateToken, async (req, res) => {
  const db = await getDb();
  const student = await db.get('SELECT id, email, full_name, major, gpa FROM students WHERE id = ?', [req.student.id]);
  res.json(student);
});

// Dashboard Metrics & Tasks
app.get('/api/v1/dashboard/metrics', authenticateToken, async (req, res) => {
  const db = await getDb();
  const tasks = await db.all('SELECT * FROM academic_tasks WHERE student_id = ?', [req.student.id]);
  const student = await db.get('SELECT gpa, major FROM students WHERE id = ?', [req.student.id]);

  const completed = tasks.filter(t => t.status === 'Completed');
  const rate = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 100;
  const totalHours = tasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);

  res.json({
    total_tasks: tasks.length,
    completed_tasks: completed.length,
    pending_tasks: tasks.length - completed.length,
    completion_rate: rate,
    total_study_hours: totalHours,
    gpa: student?.gpa || 'N/A',
    major: student?.major || ''
  });
});

app.get('/api/v1/dashboard/tasks', authenticateToken, async (req, res) => {
  const db = await getDb();
  const tasks = await db.all('SELECT * FROM academic_tasks WHERE student_id = ?', [req.student.id]);
  res.json(tasks);
});

app.post('/api/v1/dashboard/tasks', authenticateToken, async (req, res) => {
  const { title, course, due_date, priority, status, description, estimated_hours } = req.body;
  const db = await getDb();
  const result = await db.run(
    'INSERT INTO academic_tasks (student_id, title, course, due_date, priority, status, description, estimated_hours) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [req.student.id, title, course, due_date, priority, status, description, estimated_hours]
  );
  res.json({ id: result.lastID, student_id: req.student.id, title, course, due_date, priority, status, description, estimated_hours });
});

app.put('/api/v1/dashboard/tasks/:task_id', authenticateToken, async (req, res) => {
  const { title, course, due_date, priority, status, description, estimated_hours } = req.body;
  const db = await getDb();
  await db.run(
    'UPDATE academic_tasks SET title = ?, course = ?, due_date = ?, priority = ?, status = ?, description = ?, estimated_hours = ? WHERE id = ? AND student_id = ?',
    [title, course, due_date, priority, status, description, estimated_hours, req.params.task_id, req.student.id]
  );
  res.json({ id: Number(req.params.task_id), student_id: req.student.id, title, course, due_date, priority, status, description, estimated_hours });
});

app.get('/api/v1/dashboard/activities', authenticateToken, async (req, res) => {
  const db = await getDb();
  const activities = await db.all('SELECT * FROM agent_activities WHERE student_id = ? ORDER BY timestamp DESC LIMIT 15', [req.student.id]);
  res.json(activities);
});

app.post('/api/v1/dashboard/chat', authenticateToken, async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ detail: 'Message cannot be empty' });
  const response = await coordinator.routeRequest(req.student.id, message);
  res.json(response);
});

// PDF Study Resources
app.post('/api/v1/study/upload-pdf', authenticateToken, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ detail: 'No PDF file provided.' });

  const db = await getDb();
  const filename = req.file.originalname || 'document.pdf';

  // Extract real text from the uploaded PDF buffer so the Study Assistant
  // agent has genuine content to summarize.
  let parsed_text = '';
  try {
    const parsed = await pdfParse(req.file.buffer);
    parsed_text = (parsed.text || '').trim();
  } catch (err) {
    return res.status(422).json({ detail: `Could not read PDF: ${err.message}` });
  }
  if (!parsed_text) parsed_text = 'No extractable text found in the document.';

  const result = await db.run(
    'INSERT INTO pdf_resources (student_id, filename, file_path, parsed_text, summary) VALUES (?, ?, ?, ?, ?)',
    [req.student.id, filename, `memory://${filename}`, parsed_text, '']
  );
  const pdfId = result.lastID;

  // The agent reads the parsed text back through the MCP tool layer and summarizes it.
  const summary = await assistant.summarizePdf(req.student.id, pdfId);
  await db.run('UPDATE pdf_resources SET summary = ? WHERE id = ?', [summary, pdfId]);

  res.json({ success: true, pdf_id: pdfId, filename, summary });
});

app.get('/api/v1/study/pdfs', authenticateToken, async (req, res) => {
  const db = await getDb();
  const pdfs = await db.all('SELECT id, filename, summary, uploaded_at FROM pdf_resources WHERE student_id = ?', [req.student.id]);
  res.json(pdfs);
});

app.get('/api/v1/study/quizzes', authenticateToken, async (req, res) => {
  const db = await getDb();
  const quizzes = await db.all('SELECT * FROM quiz_cards WHERE student_id = ?', [req.student.id]);
  res.json(quizzes);
});

app.post('/api/v1/study/generate-quiz', authenticateToken, async (req, res) => {
  const { course, topic } = req.body;
  const cards = await assistant.generateQuiz(req.student.id, course || 'General', topic || 'Preparation');
  res.json({ success: true, cards });
});

// MCP Proxy Endpoint — exposes the JSON-RPC MCP server over authenticated HTTP.
// The student_id is injected server-side from the verified JWT so a client can
// never call a tool on behalf of another student (tenant isolation).
app.post('/api/v1/mcp/proxy', authenticateToken, async (req, res) => {
  const payload = req.body || {};
  if (payload.params && payload.params.arguments) {
    payload.params.arguments.student_id = req.student.id;
  }
  const result = await mcpServer.handleRequest(payload);
  res.json(result);
});

app.get('/', (req, res) => {
  res.json({ status: 'AstraCampus AI Node.js Backend is fully online & operational.' });
});

app.listen(PORT, () => {
  console.log(`Backend server listening at http://localhost:${PORT}`);
});
