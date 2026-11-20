/**
 * apply-schema.js
 * Applies database/schema.sql to Supabase via the Management API (pg_query)
 * Requires: SUPABASE_PROJECT_ID, SUPABASE_ACCESS_TOKEN env vars OR uses hardcoded creds below
 */
const fs = require('fs');
const path = require('path');

require('dotenv').config();
const PROJECT_ID = process.env.SUPABASE_PROJECT_ID || 'sjixrcplargywolkldwe';
// Use service role key for schema operations via REST
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const SUPABASE_URL = `https://${PROJECT_ID}.supabase.co`;

const schemaFile = path.join(__dirname, '..', 'database', 'schema.sql');
const sql = fs.readFileSync(schemaFile, 'utf8');

async function runSql(query) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });
  return res;
}

// Split SQL into individual statements and run them
// Using pg direct query endpoint via service role
async function applySchema() {
  console.log('Applying schema via Supabase Management API...');

  // The Management API endpoint for SQL
  // POST /pg/query  (Management API, needs access token not anon key)
  // Alternative: Use the REST query endpoint

  // Try direct SQL execution via the service role and sql endpoint
  const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
    method: 'GET',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  console.log('API reachable:', res.status);

  // Supabase doesn't expose a raw SQL endpoint on /rest/v1/
  // We need to use the Management API or execute via pg_dump / psql
  // Let's try the Supabase Management REST API
  // POST https://api.supabase.com/v1/projects/{ref}/database/query
  // This requires a personal access token (not the service role key)

  console.log('\n⚠️  The Management API requires a personal access token.');
  console.log('Since we don\'t have one, we\'ll chunk the SQL and run it via the');
  console.log('direct PostgreSQL connection string approach using node-postgres.\n');

  // Try another approach: Run each CREATE statement separately via RPC
  // since we can create the functions via RPC after tables exist
  // But we need tables first...

  // Best approach without access token: use the postgres direct connection
  // The connection string format: postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
  // But we don't have the DB password

  console.log('=== MANUAL STEPS REQUIRED ===');
  console.log('Go to: https://app.supabase.com/project/sjixrcplargywolkldwe/sql/new');
  console.log('Copy and paste the contents of database/schema.sql');
  console.log('Click Run');
  console.log('');
  console.log('The schema file is at:', schemaFile);
  console.log('File size:', Math.round(fs.statSync(schemaFile).size / 1024), 'KB,', sql.split('\n').length, 'lines');
}

applySchema().catch(console.error);
