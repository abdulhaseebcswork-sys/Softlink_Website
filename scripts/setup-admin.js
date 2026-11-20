require('dotenv').config();
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://sjixrcplargywolkldwe.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@softlink.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'SoftlinkAdmin@2026!';

async function setupAdmin() {
  console.log(`Setting up super admin in Supabase Auth: ${ADMIN_EMAIL}...`);

  // 1. Check if user already exists
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
    }
  });

  if (!listRes.ok) {
    throw new Error(`Failed to list users: ${listRes.status} ${await listRes.text()}`);
  }

  const { users } = await listRes.json();
  let existingUser = users?.find(u => u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());

  let userId;
  if (existingUser) {
    console.log(`User ${ADMIN_EMAIL} already exists in auth.users (ID: ${existingUser.id}). Updating password...`);
    userId = existingUser.id;
    const updateRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
      method: 'PUT',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        password: ADMIN_PASSWORD,
        email_confirm: true
      })
    });
    if (!updateRes.ok) {
      throw new Error(`Failed to update user password: ${await updateRes.text()}`);
    }
  } else {
    console.log(`Creating user ${ADMIN_EMAIL}...`);
    const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        email_confirm: true
      })
    });
    if (!createRes.ok) {
      throw new Error(`Failed to create admin user: ${await createRes.text()}`);
    }
    const created = await createRes.json();
    userId = created.id;
    console.log(`Admin user created with ID: ${userId}`);
  }

  console.log('\n=============================================');
  console.log('ADMIN CREDENTIALS:');
  console.log(`Email / Username: ${ADMIN_EMAIL}`);
  console.log(`Password:         ${ADMIN_PASSWORD}`);
  console.log(`User ID:          ${userId}`);
  console.log('=============================================');
  console.log('\nSQL to link this user into public.admins table:');
  console.log(`INSERT INTO public.admins (user_id) VALUES ('${userId}') ON CONFLICT (user_id) DO NOTHING;`);
  console.log('=============================================\n');

  // Try inserting into public.admins table via REST if table already exists
  try {
    const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/admins`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates'
      },
      body: JSON.stringify({ user_id: userId })
    });
    if (insertRes.ok) {
      console.log('Successfully inserted into public.admins table via API!');
    } else {
      console.log(`Note: public.admins table insert returned ${insertRes.status} (run database/schema.sql in Supabase SQL editor first).`);
    }
  } catch (e) {
    console.log('Could not insert into public.admins via REST (run schema.sql in Supabase SQL editor).');
  }

  return { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, userId };
}

setupAdmin().catch(err => {
  console.error('setupAdmin error:', err);
  process.exit(1);
});
