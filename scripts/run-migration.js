#!/usr/bin/env node
/**
 * scripts/run-migration.js
 *
 * Executes database migrations programmatically via the Supabase Management API.
 *
 * SETUP (one-time):
 *   1. Go to https://supabase.com/dashboard/account/tokens
 *   2. Click "Generate new token", give it a name
 *   3. Add to .env.local:
 *        SUPABASE_ACCESS_TOKEN=sbp_xxxxxxxxxxxxxxxxxxxx
 *   4. Run: node scripts/run-migration.js
 *
 * ALTERNATIVE (if you have the DB password):
 *   Add to .env.local:
 *     SUPABASE_DB_PASSWORD=<your-database-password>
 *   OR:
 *     SUPABASE_DB_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
 *
 * PRINT SQL ONLY:
 *   node scripts/run-migration.js --print
 */

'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

// ---------------------------------------------------------------------------
// Load .env and .env.local
// ---------------------------------------------------------------------------
function loadEnv() {
  for (const filename of ['.env', '.env.local']) {
    const envPath = path.join(__dirname, '..', filename);
    if (!fs.existsSync(envPath)) continue;
    for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const i = t.indexOf('=');
      if (i === -1) continue;
      const k = t.slice(0, i).trim();
      const v = t.slice(i + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}
loadEnv();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD;
let DB_URL = process.env.SUPABASE_DB_URL;

const sqlFile = path.join(__dirname, '..', 'supabase', 'migrations', '001_initial_schema.sql');
const sql = fs.readFileSync(sqlFile, 'utf8');

// Extract project ref from URL
const projectRef = SUPABASE_URL?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

// Build DB URL from password
if (!DB_URL && DB_PASSWORD && projectRef) {
  DB_URL = `postgresql://postgres.${projectRef}:${encodeURIComponent(DB_PASSWORD)}@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`;
}

// Handle --print flag
if (process.argv.includes('--print')) {
  console.log('\n📋 Migration SQL for manual execution:\n');
  console.log('Paste the following into: Supabase Dashboard → SQL Editor → New Query → Run\n');
  console.log('─'.repeat(70));
  console.log(sql);
  console.log('─'.repeat(70));
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Method 1: Supabase Management API (requires personal access token)
// ---------------------------------------------------------------------------
async function runViaManagementApi() {
  console.log('🔌 Using Supabase Management API...');

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query: sql });
    const req = https.request(
      {
        hostname: 'api.supabase.com',
        path: `/v1/projects/${projectRef}/database/query`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          if (res.statusCode === 200 || res.statusCode === 201) {
            resolve();
          } else {
            reject(new Error(`Management API returned ${res.statusCode}: ${data}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Method 2: pg direct connection (requires DB password)
// ---------------------------------------------------------------------------
async function runViaPg() {
  console.log('🔌 Connecting via node-postgres...');
  const { Client } = require('pg');
  const client = new Client({
    connectionString: DB_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  console.log('✅ Connected.\n');
  await client.query(sql);
  await client.end();
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  console.log('🚀 Hamrah — Database Migration\n');

  // Method 1: Management API
  if (ACCESS_TOKEN && projectRef) {
    try {
      await runViaManagementApi();
      console.log('✅ Migration complete! Tables created:\n');
      console.log('   • programs');
      console.log('   • universities');
      console.log('   • heartbeat\n');
      console.log('Next steps:');
      console.log('  npm run db:import-universities');
      console.log('  npm run db:import-programs\n');
      return;
    } catch (err) {
      console.error('❌ Management API failed:', err.message, '\n');
      // Fall through to next method
    }
  }

  // Method 2: pg direct connection
  if (DB_URL) {
    try {
      await runViaPg();
      console.log('✅ Migration complete! Tables created:\n');
      console.log('   • programs');
      console.log('   • universities');
      console.log('   • heartbeat\n');
      console.log('Next steps:');
      console.log('  npm run db:import-universities');
      console.log('  npm run db:import-programs\n');
      return;
    } catch (err) {
      console.error('❌ pg connection failed:', err.message);
      console.error('   Check your DB URL / password and try again.\n');
      process.exit(1);
    }
  }

  // No credentials available — guide the user
  console.log('⚠️  No migration credentials found.\n');
  console.log('━'.repeat(60));
  console.log('  OPTION A — Supabase Personal Access Token (recommended)\n');
  console.log('  1. Visit: https://supabase.com/dashboard/account/tokens');
  console.log('  2. Click "Generate new token"');
  console.log('  3. Add to .env.local:');
  console.log('       SUPABASE_ACCESS_TOKEN=sbp_xxxxxxxxxxxxxxxxxxxxxxxx');
  console.log('  4. Run: node scripts/run-migration.js\n');
  console.log('━'.repeat(60));
  console.log('  OPTION B — Database Password\n');
  console.log('  1. Visit: Supabase Dashboard → Project Settings → Database');
  console.log('  2. Copy your "Database Password"');
  console.log('  3. Add to .env.local:');
  console.log('       SUPABASE_DB_PASSWORD=your-password');
  console.log('  4. Run: node scripts/run-migration.js\n');
  console.log('━'.repeat(60));
  console.log('  OPTION C — Print SQL for one-time manual paste\n');
  console.log('  node scripts/run-migration.js --print\n');
  console.log('━'.repeat(60));
  console.log('\nAfter the migration runs once, all data operations are fully automated.\n');
}

main().catch((err) => {
  console.error('❌', err.message);
  process.exit(1);
});
