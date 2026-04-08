// Processing routes - delegate to Python scripts
const express = require('express');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const nodemailer = require('nodemailer');

const router = express.Router();

const UPLOADS = path.join(__dirname, '..', 'uploads');
const OUTPUTS = path.join(__dirname, '..', 'outputs');
const PY_DIR = path.join(__dirname, '..', 'python');
const PY = process.env.PYTHON_BIN || 'python3';

// Run a python script with JSON args; resolves with parsed JSON stdout
function runPython(script, payload) {
  return new Promise((resolve, reject) => {
    const proc = spawn(PY, [path.join(PY_DIR, script)], { cwd: PY_DIR });
    let out = '';
    let err = '';
    proc.stdout.on('data', (d) => (out += d.toString()));
    proc.stderr.on('data', (d) => (err += d.toString()));
    proc.on('close', (code) => {
      if (code !== 0) return reject(new Error(err || `python exited ${code}`));
      try {
        resolve(JSON.parse(out.trim().split('\n').pop()));
      } catch (e) {
        reject(new Error(`Bad python output: ${out}\n${err}`));
      }
    });
    proc.stdin.write(JSON.stringify(payload));
    proc.stdin.end();
  });
}

function fileUrl(req, name) {
  return `${req.protocol}://${req.get('host')}/outputs/${name}`;
}

// Validates SMTP is configured before attempting any email send
function assertSmtp() {
  const pass = process.env.SMTP_PASS || '';
  if (!pass || pass === 'your-16-char-gmail-app-password') {
    throw new Error(
      'SMTP not configured. Open backend/.env and set SMTP_PASS to your Gmail App Password. ' +
      'Generate one at: https://myaccount.google.com/apppasswords (requires 2FA enabled on sis.sanjeev@gmail.com)'
    );
  }
}

// 1. GST Compliance - invoice match
router.post('/gst-match', async (req, res) => {
  try {
    const { sales, gstr2a } = req.body;
    if (!sales || !gstr2a) return res.status(400).json({ error: 'sales and gstr2a required' });
    const result = await runPython('gst_match.py', {
      sales: path.join(UPLOADS, sales),
      gstr2a: path.join(UPLOADS, gstr2a),
      output_dir: OUTPUTS,
    });
    res.json({ ok: true, ...result, download: fileUrl(req, result.file) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2. GST Reconciliation
router.post('/gst-recon', async (req, res) => {
  try {
    const { payments, gstr2b } = req.body;
    if (!payments || !gstr2b) return res.status(400).json({ error: 'payments and gstr2b required' });
    const result = await runPython('gst_recon.py', {
      payments: path.join(UPLOADS, payments),
      gstr2b: path.join(UPLOADS, gstr2b),
      output_dir: OUTPUTS,
    });
    res.json({ ok: true, ...result, download: fileUrl(req, result.file) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 3. Bank Reconciliation
router.post('/bank-recon', async (req, res) => {
  try {
    const { bank, ledger } = req.body;
    if (!bank || !ledger) return res.status(400).json({ error: 'bank and ledger required' });
    const result = await runPython('bank_recon.py', {
      bank: path.join(UPLOADS, bank),
      ledger: path.join(UPLOADS, ledger),
      output_dir: OUTPUTS,
    });
    res.json({ ok: true, ...result, download: fileUrl(req, result.file) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Shared sender email — used by both tax-compare and send-reminders
const SENDER_EMAIL = 'sis.sanjeev@gmail.com';

// Shared transporter factory
function makeTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: false,
    auth: { user: SENDER_EMAIL, pass: process.env.SMTP_PASS },
  });
}

// Shared email sender — fires once per client, no approval needed
// If TEST_EMAIL is set in .env, ALL emails are redirected there (for testing).
const TEST_EMAIL = process.env.TEST_EMAIL || '';

async function sendClientEmails(clients, outputDir, subjectFn, bodyFn) {
  assertSmtp();
  const transporter = makeTransporter();
  const isTest = Boolean(TEST_EMAIL);
  const report = [];

  for (const c of clients) {
    const recipient = isTest ? TEST_EMAIL : c.email;
    const subject   = isTest
      ? `[TEST → ${c.email}] ${subjectFn(c)}`
      : subjectFn(c);
    try {
      await transporter.sendMail({
        from:        `"S.K. Sharma & Associates" <${SENDER_EMAIL}>`,
        to:          recipient,
        subject,
        text:        bodyFn(c),
        attachments: [{ filename: c.file, path: path.join(outputDir, c.file) }],
      });
      report.push({ name: c.name, email: c.email, deliveredTo: recipient, sent: true });
    } catch (err) {
      report.push({ name: c.name, email: c.email, deliveredTo: recipient, sent: false, error: err.message });
    }
  }
  return report;
}

// 4. Tax Computation — per-client PDFs with CA letterhead, auto-emailed
router.post('/tax-compare', async (req, res) => {
  try {
    const { invest } = req.body || {};
    const SAMPLE_INVEST = path.join(__dirname, '..', '..', 'sample_data', 'client_investments.xlsx');
    const investFile = invest ? path.join(UPLOADS, invest) : SAMPLE_INVEST;

    const result = await runPython('tax_compare.py', {
      output_dir: OUTPUTS,
      invest_file: investFile,
    });

    const downloads = result.files.map((f) => fileUrl(req, f));

    // Auto-email each client their personalised tax report
    const emailReport = await sendClientEmails(
      result.clients,
      OUTPUTS,
      (c) => `Your Tax Computation Statement – AY 2026-27 | S.K. Sharma & Associates`,
      (c) => `Dear ${c.name},\n\nPlease find attached your personalised Tax Computation Statement for Assessment Year 2026-27 (Financial Year 2025-26), prepared by S.K. Sharma & Associates.\n\n` +
              `Summary:\n` +
              `  • Tax under Old Regime : ₹ ${Number(c.old_tax).toLocaleString('en-IN')}\n` +
              `  • Tax under New Regime : ₹ ${Number(c.new_tax).toLocaleString('en-IN')}\n` +
              `  • Recommended Regime  : ${c.regime}\n\n` +
              `Kindly review the attached statement. For any queries, please feel free to reach out to us.\n\n` +
              `Warm Regards,\nS.K. Sharma & Associates\nChartered Accountants\nMumbai – 400 021\nTel: +91 22 4012 3456`,
    );

    res.json({
      ok: true,
      count: result.files.length,
      downloads,
      emailReport,
      clients: result.clients,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 5. GST Reminders — auto-send emails from sis.sanjeev@gmail.com

router.post('/send-reminders', async (req, res) => {
  try {
    const result = await runPython('reminders.py', { output_dir: OUTPUTS });
    const downloads = result.files.map((f) => fileUrl(req, f));

    const emailReport = await sendClientEmails(
      result.clients,
      OUTPUTS,
      (c) => `GST Filing Reminder – ${c.month} | S.K. Sharma & Associates`,
      (c) => `Dear ${c.name},\n\nThis is a reminder that your GST return for ${c.month} is pending.\n\n` +
             `Please share the required documents at the earliest to avoid late fees or penalties under the GST Act.\n\n` +
             `Warm Regards,\nS.K. Sharma & Associates\nChartered Accountants`,
    );

    res.json({ ok: true, count: result.files.length, downloads, emailReport });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 6. Year-End Tax Computation
router.post('/year-end', async (_req, res) => {
  try {
    const result = await runPython('year_end.py', { output_dir: OUTPUTS });
    res.json({ ok: true, ...result, download: `/outputs/${result.file}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
