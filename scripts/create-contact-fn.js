/**
 * scripts/create-contact-fn.js
 * Generates and outputs the submit_inquiry SQL function for Supabase.
 */

const fs = require('fs');
const path = require('path');

const fnSql = `
-- =======================================================
-- SUBMIT CONTACT INQUIRY RPC FUNCTION
-- =======================================================

create or replace function public.submit_inquiry(
  p_name text,
  p_email text,
  p_phone text default '',
  p_location text default '',
  p_message text default '',
  p_website text default '',
  p_source jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inq public.inquiries%rowtype;
  clean_name text := trim(coalesce(p_name, ''));
  clean_email text := trim(lower(coalesce(p_email, '')));
  clean_phone text := trim(coalesce(p_phone, ''));
  clean_location text := trim(coalesce(p_location, ''));
  clean_msg text := trim(coalesce(p_message, ''));
begin
  -- Honeypot check: bots fill hidden website field
  if p_website is not null and trim(p_website) <> '' then
    return jsonb_build_object('ok', true, 'id', 'INQ-OK');
  end if;

  -- Validate inputs
  if char_length(clean_name) < 2 then
    raise exception 'Please enter your name.';
  end if;
  if clean_email !~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'Please enter a valid email.';
  end if;
  if char_length(clean_msg) < 10 then
    raise exception 'Please describe your project (10+ characters).';
  end if;

  insert into public.inquiries (name, email, phone, location, message, source)
  values (
    substr(clean_name, 1, 80),
    substr(clean_email, 1, 120),
    substr(clean_phone, 1, 40),
    substr(clean_location, 1, 80),
    substr(clean_msg, 1, 3000),
    coalesce(p_source, '{}'::jsonb)
  )
  returning * into v_inq;

  return jsonb_build_object('ok', true, 'id', v_inq.ref, 'ref', v_inq.ref);
end;
$$;

grant execute on function public.submit_inquiry to anon, authenticated, service_role;
`;

const dest = path.resolve(__dirname, '..', 'database', 'contact-fn.sql');
fs.writeFileSync(dest, fnSql, 'utf8');
console.log(`Contact function SQL written to ${dest}. Paste into Supabase SQL Editor if needed.`);
