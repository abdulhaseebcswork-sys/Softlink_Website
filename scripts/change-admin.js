/**
 * scripts/change-admin.js
 * Usage: node scripts/change-admin.js <new-email> <new-password>
 * Example: node scripts/change-admin.js myemail@gmail.com MyNewPassword123!
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL || 'https://sjixrcplargywolkldwe.supabase.co';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
const userId = 'b05c2f4f-a8f4-4368-8b02-3204e7aa791e';

const sb = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const newEmail = process.argv[2];
const newPassword = process.argv[3];

if (!newEmail && !newPassword) {
  console.log('Usage: node scripts/change-admin.js <new-email> <new-password>');
  console.log('Current Admin: admin@softlink.com / SoftlinkAdmin@2026!');
  process.exit(1);
}

const updates = {};
if (newEmail) updates.email = newEmail;
if (newPassword) updates.password = newPassword;
if (newEmail) updates.email_confirm = true; // Auto-confirm email so no verification link required

async function updateAdmin() {
  console.log('Updating admin user:', updates);
  const { data, error } = await sb.auth.admin.updateUserById(userId, updates);
  if (error) {
    console.error('Failed to update admin:', error.message);
  } else {
    console.log('SUCCESS! Admin user updated.');
    console.log('New Email:', data.user.email);
    console.log('New Password updated successfully.');
  }
}

updateAdmin().catch(console.error);
