#!/usr/bin/env node
/**
 * scripts/import-programs.js
 *
 * Reads programs-converted.json, clears the programs table, and imports all records.
 * Processes in batches of 500 to handle the large dataset (~8000+ programs).
 *
 * Usage:
 *   node scripts/import-programs.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------------------
// Load .env.local
// ---------------------------------------------------------------------------
function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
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

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ---------------------------------------------------------------------------
// Read JSON
// ---------------------------------------------------------------------------
const jsonPath = path.join(__dirname, '..', 'programs-converted.json');

if (!fs.existsSync(jsonPath)) {
  console.error('❌ programs-converted.json not found at project root');
  process.exit(1);
}

console.log('📖 Reading programs-converted.json (large file, please wait)...');
const programs = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
console.log(`   Found ${programs.length} programs.\n`);

// ---------------------------------------------------------------------------
// Map JSON fields to table columns
// ---------------------------------------------------------------------------
function mapProgram(p) {
  return {
    program_id: p.programId,
    title: p.title || null,
    qualification: p.qualification || null,
    academic_unit: p.academicUnit || null,
    instruction_language: p.instructionLanguage || null,
    study_period: p.studyPeriod || null,
    institution_id: p.institutionId || null,
    institution: p.institution || null,
    official_website: p.officialWebsite || null,
    country: p.country || null,
    city: p.city || null,
    campus_name: p.campusName || null,
    location: p.location || null,
    currency_code: p.currencyCode || null,
    deposit_amount: p.depositAmount || null,
    deposit_info: p.depositInfo || null,
    foundation_fee: p.foundationFee || null,
    foundation_info: p.foundationInfo || null,
    remarks: p.remarks || null,
    pricing: Array.isArray(p.pricing) ? p.pricing : [],
  };
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------
const BATCH_SIZE = 500;

async function importPrograms() {
  // Clear existing data
  console.log('🗑️  Clearing programs table...');
  const { error: delError } = await supabase.from('programs').delete().neq('id', 0);
  if (delError) {
    console.error('❌ Failed to clear programs table:', delError.message);
    console.error('   Make sure the migration has been run first.');
    process.exit(1);
  }
  console.log('   Cleared.\n');

  const rows = programs.map(mapProgram);
  const total = rows.length;
  let imported = 0;
  const totalBatches = Math.ceil(rows.length / BATCH_SIZE);

  console.log(`📦 Importing ${total} programs in ${totalBatches} batches of ${BATCH_SIZE}...\n`);

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;

    process.stdout.write(`  Batch ${batchNum}/${totalBatches} (rows ${i + 1}–${i + batch.length})... `);

    const { error } = await supabase.from('programs').insert(batch);
    if (error) {
      console.log('❌');
      console.error('  Error:', error.message);
      process.exit(1);
    }

    imported += batch.length;
    const pct = Math.round((imported / total) * 100);
    console.log(`✅ ${pct}% (${imported}/${total})`);
  }

  console.log(`\n✅ Import complete! ${imported} programs imported.\n`);
}

importPrograms().catch((err) => {
  console.error('❌ Unexpected error:', err.message);
  process.exit(1);
});
