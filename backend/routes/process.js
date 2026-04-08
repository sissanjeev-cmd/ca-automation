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

// 4. Tax Comparison (auto sample)
router.post('/tax-compare', async (req, res) => {
  try {
    const result = await runPython('tax_compare.py', { output_dir: OUTPUTS });
    res.json({ ok: true, ...result, download: fileUrl(req, result.file) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 5. GST Reminders - generate PDFs and auto-send emails from sis.sanjeev@gmail.com
const SENDER_EMAIL = 'sis.sanjeev@gmail.com';

router.post('/send-reminders', async (req, res) => {
  try {
    const result = await runPython('reminders.py', { output_dir: OUTPUTS });
    const downloads = result.files.map((f) => fileUrl(req, f));

    // Auto-send emails — no user approval required
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: false,
      auth: {
        user: SENDER_EMAIL,
        pass: process.env.SMTP_PASS,
      },
    });

    const emailReport = [];
    for (const c of result.clients) {
      try {
        await transporter.sendMail({
          from: `"CA Office" <${SENDER_EMAIL}>`,
          to: c.email,
          subject: `GST Filing Reminder - ${c.month}`,
          text: `Dear ${c.name},\n\nThis is a reminder that your GST filing for ${c.month} is pending. Please find the attached reminder letter.\n\nKindly share the required documents at the earliest to avoid late fees or penalties.\n\nRegards,\nCA Office`,
          attachments: [{ filename: c.file, path: path.join(OUTPUTS, c.file) }],
        });
        emailReport.push({ name: c.name, email: c.email, sent: true });
      } catch (err) {
        emailReport.push({ name: c.name, email: c.email, sent: false, error: err.message });
      }
    }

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
