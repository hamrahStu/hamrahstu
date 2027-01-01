#!/usr/bin/env node
/**
 * scripts/import-universities.js
 *
 * Reads universities-converted.json, clears the universities table, and imports all records.
 *
 * Usage:
 *   node scripts/import-universities.js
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
const jsonPath = path.join(__dirname, '..', 'universities-converted.json');

if (!fs.existsSync(jsonPath)) {
  console.error('❌ universities-converted.json not found at project root');
  process.exit(1);
}

console.log('📖 Reading universities-converted.json...');
const universities = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
console.log(`   Found ${universities.length} universities.\n`);

// ---------------------------------------------------------------------------
// Map JSON fields to table columns
// ---------------------------------------------------------------------------
function mapUniversity(u) {
  return {
    university_id: u.univKey,
    name: u.institutionName || null,
    website: u.officialSite || null,
    important_dates: u.admissionCalendar || null,
    exam_dates: u.languageExamSchedule || null,
    exam_score: u.languageRequirements || null,
    required_documents: u.applicationDocuments || null,
    deposit: u.depositPolicy || null,
    brothers_discount: u.siblingBenefit || null,
    cash_discount: u.advancePaymentBenefit || null,
    installment_payment: u.paymentPlan || null,
    preparatory_year: u.foundationProgram || null,
    country_id: u.nationKey || null,
    country: u.nationName || null,
    city_id: u.municipalityKey || null,
    city: u.municipalityName || null,
    // The UI reads { fieldId, name, content }
    additional_fields: (u.informationSections || []).map((s) => ({
      fieldId: s.sectionKey,
      name: s.heading,
      content: s.details,
    })),
  };
}

// ---------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------
const BATCH_SIZE = 100;

async function importUniversities() {
  // Clear existing data
  console.log('🗑️  Clearing universities table...');
  const { error: delError } = await supabase.from('universities').delete().neq('id', 0);
  if (delError) {
    console.error('❌ Failed to clear universities table:', delError.message);
    console.error('   Make sure the migration has been run first.');
    process.exit(1);
  }
  console.log('   Cleared.\n');

  const rows = universities.map(mapUniversity);
  const total = rows.length;
  let imported = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(rows.length / BATCH_SIZE);

    process.stdout.write(`  Batch ${batchNum}/${totalBatches} (${batch.length} rows)... `);

    const { error } = await supabase.from('universities').insert(batch);
    if (error) {
      console.log('❌');
      console.error('  Error:', error.message);
      process.exit(1);
    }

    imported += batch.length;
    console.log(`✅ (${imported}/${total})`);
  }

  console.log(`\n✅ Import complete! ${imported} universities imported.\n`);
}

importUniversities().catch((err) => {
  console.error('❌ Unexpected error:', err.message);
  process.exit(1);
});
