/* Kiln & Code — Client Leads API (Vercel Serverless Function)
   Vercel Postgres as the database.
   Connection: Vercel Storage adds POSTGRES_URL automatically when you
   create a Postgres database in Vercel — no keys to copy by hand.
   No credentials are stored in this repo. */
'use strict';

const { sql } = require('@vercel/postgres');

function isConfigured() {
  return Boolean(
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL
  );
}

function sendError(res, status, message, code) {
  return res.status(status).json({ error: message, code: code || 'ERROR' });
}

async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS leads (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      company TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      service TEXT,
      lead_type TEXT,
      status TEXT,
      date_pitched TEXT,
      followup_date TEXT,
      notes TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
}

function rowToLead(row) {
  return {
    id: String(row.id),
    name: row.name || '',
    company: row.company || '',
    email: row.email || '',
    phone: row.phone || '',
    service: row.service || '',
    type: row.lead_type || 'Warm',
    status: row.status || 'New Lead',
    date: row.date_pitched || '',
    followup: row.followup_date || '',
    notes: row.notes || '',
    isSample: false,
  };
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch (e) { return {}; }
  }
  return req.body;
}

function parseId(value) {
  const n = parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (!isConfigured()) {
    return sendError(
      res,
      500,
      'Database not configured yet. Create a Postgres database in Vercel ' +
        '(Storage > Create Database > Postgres), then redeploy. ' +
        'Vercel adds the connection automatically — no keys to copy. ' +
        'See POSTGRES_SETUP.md. The app will use local mode until then.',
      'NOT_CONFIGURED'
    );
  }

  try {
    await ensureTable();

    // ---------- GET: read all leads ----------
    if (req.method === 'GET') {
      const result = await sql`
        SELECT id, name, company, email, phone, service, lead_type, status,
               date_pitched, followup_date, notes
        FROM leads
        ORDER BY created_at DESC, id DESC
      `;
      return res.status(200).json({
        leads: result.rows.map(rowToLead),
        source: 'postgres',
      });
    }

    // ---------- POST: add a lead ----------
    if (req.method === 'POST') {
      const body = parseBody(req);
      const lead = body.lead || body;
      if (!lead.name || !lead.company || !lead.status) {
        return sendError(res, 400, 'Client Name, Company and Status are required.', 'VALIDATION_ERROR');
      }
      const result = await sql`
        INSERT INTO leads (name, company, email, phone, service, lead_type, status, date_pitched, followup_date, notes)
        VALUES (${lead.name}, ${lead.company}, ${lead.email || ''}, ${lead.phone || ''},
                ${lead.service || ''}, ${lead.type || 'Warm'}, ${lead.status},
                ${lead.date || ''}, ${lead.followup || ''}, ${lead.notes || ''})
        RETURNING id, name, company, email, phone, service, lead_type, status,
                  date_pitched, followup_date, notes
      `;
      return res.status(201).json({ lead: rowToLead(result.rows[0]), source: 'postgres' });
    }

    // ---------- PUT: update a lead by id ----------
    if (req.method === 'PUT') {
      const body = parseBody(req);
      const lead = body.lead || body;
      const id = parseId(lead.id || body.id);
      if (!id) {
        return sendError(res, 400, 'A valid lead id is required to update a lead.', 'VALIDATION_ERROR');
      }
      // Merge with the existing row so a partial update does not blank fields.
      const existing = await sql`SELECT * FROM leads WHERE id = ${id}`;
      if (existing.rows.length === 0) {
        return sendError(res, 404, 'Lead not found.', 'NOT_FOUND');
      }
      const prev = existing.rows[0];
      const merged = {
        name: lead.name != null && lead.name !== '' ? lead.name : prev.name,
        company: lead.company != null && lead.company !== '' ? lead.company : prev.company,
        email: lead.email != null ? lead.email : (prev.email || ''),
        phone: lead.phone != null ? lead.phone : (prev.phone || ''),
        service: lead.service != null ? lead.service : (prev.service || ''),
        type: lead.type != null ? lead.type : (prev.lead_type || 'Warm'),
        status: lead.status != null && lead.status !== '' ? lead.status : prev.status,
        date: lead.date != null ? lead.date : (prev.date_pitched || ''),
        followup: lead.followup != null ? lead.followup : (prev.followup_date || ''),
        notes: lead.notes != null ? lead.notes : (prev.notes || ''),
      };
      if (!merged.name || !merged.company || !merged.status) {
        return sendError(res, 400, 'Client Name, Company and Status are required.', 'VALIDATION_ERROR');
      }
      const result = await sql`
        UPDATE leads
        SET name = ${merged.name}, company = ${merged.company}, email = ${merged.email},
            phone = ${merged.phone}, service = ${merged.service}, lead_type = ${merged.type},
            status = ${merged.status}, date_pitched = ${merged.date},
            followup_date = ${merged.followup}, notes = ${merged.notes}
        WHERE id = ${id}
        RETURNING id, name, company, email, phone, service, lead_type, status,
                  date_pitched, followup_date, notes
      `;
      return res.status(200).json({ lead: rowToLead(result.rows[0]), source: 'postgres' });
    }

    // ---------- DELETE: delete a lead by id ----------
    if (req.method === 'DELETE') {
      const body = parseBody(req);
      const id = parseId(body.id || (req.query && req.query.id));
      if (!id) {
        return sendError(res, 400, 'A valid lead id is required to delete a lead.', 'VALIDATION_ERROR');
      }
      await sql`DELETE FROM leads WHERE id = ${id}`;
      return res.status(200).json({ ok: true, id: String(id), source: 'postgres' });
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE, OPTIONS');
    return sendError(res, 405, 'Method not allowed. Use GET, POST, PUT or DELETE.', 'METHOD_NOT_ALLOWED');
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    return sendError(res, 500, 'Database error: ' + msg, 'DB_ERROR');
  }
};
