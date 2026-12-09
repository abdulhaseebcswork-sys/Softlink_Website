/* Supabase Client Factory and Data Access Layer for SOFTLINK */
(() => {
  let client = null;

  function getSupabase() {
    if (client) return client;
    if (typeof window.supabase === 'undefined' || !window.supabase.createClient) {
      console.warn('Supabase SDK not loaded yet.');
      return null;
    }
    const cfg = window.SL_CONFIG || {};
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    return client;
  }

  // Ensures visitor is signed in anonymously for RLS chat isolation
  async function ensureVisitorAuth() {
    const sb = getSupabase();
    if (!sb) return null;
    const { data: { session } } = await sb.auth.getSession();
    if (session && session.user) return session.user;
    
    // Attempt anonymous sign-in
    try {
      const { data, error } = await sb.auth.signInAnonymously();
      if (!error && data?.user) return data.user;
    } catch (e) {
      console.warn('Anonymous sign-in error:', e);
    }
    return null;
  }

  // Project multiple images map for rich project sliders
  const PROJECT_IMAGES_MAP = {
    'Barcelona Taxi Transfer': [
      'projects/app developer & web developer/Barcelona Taxi Transfer 1.png',
      'projects/app developer & web developer/Barcelona taxi transfer 2.png',
      'projects/app developer & web developer/Barcelona Taxi Transfer 3.png'
    ],
    'College Alert System': [
      'projects/app developer & web developer/collage alert app.jpeg',
      'projects/app developer & web developer/collage alert app 2.jpeg'
    ],
    'Five Guys Kitchen Website': [
      'projects/app developer & web developer/five guys 1.jpeg',
      'projects/app developer & web developer/five guys 2.jpeg',
      'projects/app developer & web developer/five guys 3.jpeg'
    ],
    'Digital Art Gallery App': [
      'projects/app developer & web developer/art gallery 1.jpeg',
      'projects/app developer & web developer/art gallery 2.jpeg'
    ],
    'Global Time Zone Pro': [
      'projects/app developer & web developer/time zone 1.jpeg',
      'projects/app developer & web developer/time zone 2.jpeg'
    ],
    'City Billboard Campaign': [
      'projects/graphic designer/billboards/bil1.jpg',
      'projects/graphic designer/billboards/bil2.jpg',
      'projects/graphic designer/billboards/bil3.jpg',
      'projects/graphic designer/billboards/bil4.jpg',
      'projects/graphic designer/billboards/bil5.jpg',
      'projects/graphic designer/billboards/bil6.jpg',
      'projects/graphic designer/billboards/bil7.jpg',
      'projects/graphic designer/billboards/bil8.jpg',
      'projects/graphic designer/billboards/bil9.jpg',
      'projects/graphic designer/billboards/bil10.jpg',
      'projects/graphic designer/billboards/bil12.jpg',
      'projects/graphic designer/billboards/bil14.jpg',
      'projects/graphic designer/billboards/bil15.jpg',
      'projects/graphic designer/billboards/bil16.jpg',
      'projects/graphic designer/billboards/bil17.jpg',
      'projects/graphic designer/billboards/bil18.jpg'
    ],
    'Fine Dining Restaurant Menu': [
      'projects/graphic designer/menu-cards/menu1.jpg',
      'projects/graphic designer/menu-cards/menu2.jpg',
      'projects/graphic designer/menu-cards/menu3.jpg',
      'projects/graphic designer/menu-cards/menu4.jpg'
    ],
    'Executive Business Card Suite': [
      'projects/graphic designer/business-cards/bus1.jpg',
      'projects/graphic designer/business-cards/bus2.jpg',
      'projects/graphic designer/business-cards/bus3.jpg',
      'projects/graphic designer/business-cards/bus4.jpg',
      'projects/graphic designer/business-cards/bus5.jpg',
      'projects/graphic designer/business-cards/bus6.jpg',
      'projects/graphic designer/business-cards/bus7.jpg'
    ],
    'Corporate Tri-Fold Brochure': [
      'projects/graphic designer/brochures/br1.jpg',
      'projects/graphic designer/brochures/br2.jpg'
    ],
    'Social Media Promotion Creatives': [
      'projects/graphic designer/facebook-posts/facebook1.jpg',
      'projects/graphic designer/facebook-posts/facebook2.jpg',
      'projects/graphic designer/facebook-posts/facebook4.jpg',
      'projects/graphic designer/facebook-posts/facebook5.jpg',
      'projects/graphic designer/facebook-posts/facebook6.png',
      'projects/graphic designer/facebook-posts/facebook7.jpg',
      'projects/graphic designer/facebook-posts/facebook8.jpg',
      'projects/graphic designer/facebook-posts/facebook9.jpg'
    ],
    'Event Roll-Up Standee Banners': [
      'projects/graphic designer/standies/sta1.jpg',
      'projects/graphic designer/standies/sta2.jpg',
      'projects/graphic designer/standies/sta3.jpg'
    ]
  };

  // Helper to build storage public URL
  function publicMediaUrl(pathOrUrl) {
    if (!pathOrUrl) return '';
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
    if (pathOrUrl.startsWith('data:')) return pathOrUrl;
    const cfg = window.SL_CONFIG || {};
    // If it's a relative path starting with images/ or video/
    if (pathOrUrl.startsWith('projects/') || pathOrUrl.startsWith('assets/') || pathOrUrl.startsWith('images/') || pathOrUrl.endsWith('.mp4')) return pathOrUrl;
    return `${cfg.SUPABASE_URL}/storage/v1/object/public/project-media/${pathOrUrl}`;
  }

  function publicLogoUrl(pathOrUrl) {
    if (!pathOrUrl) return '';
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
    if (pathOrUrl.startsWith('images/')) return pathOrUrl;
    const cfg = window.SL_CONFIG || {};
    return `${cfg.SUPABASE_URL}/storage/v1/object/public/client-logos/${pathOrUrl}`;
  }

  // Data-access module matching existing website & admin contracts
  const SL_API = {
    // Public queries
    async getProjects() {
      const sb = getSupabase();
      if (!sb) return null;
      const { data, error } = await sb
        .from('projects')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(p => {
        let imgs = [];
        if (Array.isArray(p.images) && p.images.length > 0) {
          imgs = p.images.map(publicMediaUrl);
        } else if (PROJECT_IMAGES_MAP[p.title]) {
          imgs = PROJECT_IMAGES_MAP[p.title].map(publicMediaUrl);
        } else if (p.image_path) {
          imgs = [publicMediaUrl(p.image_path)];
        }
        return {
          id: p.id,
          cat: p.cat,
          title: p.title,
          desc: p.description || '',
          tags: p.tags || [],
          image: imgs[0] || '',
          images: imgs,
          video: publicMediaUrl(p.video_path),
          featured: !!p.featured,
          sample: !!p.is_sample,
          createdAt: p.created_at
        };
      });
    },

    async getLiveProjects() {
      const sb = getSupabase();
      if (!sb) return [];
      const { data, error } = await sb
        .from('live_projects')
        .select('id, title, url, category, description, sort_order, created_at')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (error) {
        console.warn('Live projects query failed:', error.message);
        return [];
      }
      return (data || []).map(lp => ({
        id: lp.id,
        title: lp.title,
        url: lp.url,
        category: lp.category || 'Website',
        description: lp.description || '',
        createdAt: lp.created_at
      }));
    },

    async getClients() {
      const sb = getSupabase();
      if (!sb) return null;
      const { data, error } = await sb
        .from('clients')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data || []).map(c => ({
        id: c.id,
        name: c.name,
        logo: publicLogoUrl(c.logo_path),
        createdAt: c.created_at
      }));
    },

    async getReviews() {
      const sb = getSupabase();
      if (!sb) return null;
      const { data, error } = await sb
        .from('reviews')
        .select('id, name, company, rating, body, created_at')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(r => ({
        id: r.id,
        name: r.name,
        company: r.company || '',
        rating: r.rating,
        text: r.body,
        createdAt: r.created_at
      }));
    },

    async submitReview({ name, company, rating, text, website }) {
      if (website) return { ok: true, message: 'Thank you for your review!' };
      const sb = getSupabase();
      if (!sb) throw new Error('Database service unavailable');
      const r = Math.round(Number(rating));
      if (!(r >= 1 && r <= 5)) throw new Error('Please choose a rating from 1 to 5.');
      if (!name || name.trim().length < 2) throw new Error('Please enter your name.');
      if (!text || text.trim().length < 10) throw new Error('Please write at least a short review (10+ characters).');

      const { error } = await sb.from('reviews').insert([{
        name: name.trim().slice(0, 60),
        company: (company || '').trim().slice(0, 80),
        rating: r,
        body: text.trim().slice(0, 800),
        status: 'pending'
      }]);
      if (error) throw new Error(error.message || 'Could not submit review.');
      return { ok: true, message: 'Thank you! Your review will appear after we approve it.' };
    },

    async submitInquiry(body) {
      if (body.website) return { ok: true, id: 'INQ-OK' };
      const sb = getSupabase();
      if (!sb) throw new Error('Database service unavailable');
      
      const { data, error } = await sb.rpc('submit_inquiry', {
        p_name: body.name || '',
        p_email: body.email || '',
        p_phone: body.phone || '',
        p_location: body.location || '',
        p_message: body.message || '',
        p_website: body.website || '',
        p_source: body.source || {}
      });

      if (error) {
        throw new Error(error.message || 'Could not send inquiry.');
      }
      return data || { ok: true, id: 'INQ-OK' };
    },

    // Customer Authentication & Private Session Management
    async getCurrentCustomer() {
      const sb = getSupabase();
      if (!sb) return null;
      try {
        const { data: { session } } = await sb.auth.getSession();
        return session?.user || null;
      } catch (e) {
        return null;
      }
    },

    async customerSignUp({ name, email, password }) {
      const sb = getSupabase();
      if (!sb) throw new Error('Authentication service unavailable');
      const cleanName = (name || '').trim();
      const cleanEmail = (email || '').trim().toLowerCase();

      let createdViaFunction = false;

      // 1. First attempt registration via serverless function (pre-activates account with email_confirm: true, avoiding email rate limit)
      try {
        let res = await fetch('/api/customer-signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: cleanName, email: cleanEmail, password })
        });
        if (res.status === 404) {
          res = await fetch('/.netlify/functions/customer-signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: cleanName, email: cleanEmail, password })
          });
        }
        if (res.ok) {
          createdViaFunction = true;
        } else {
          const body = await res.json().catch(() => ({}));
          if (body.error && (body.error.toLowerCase().includes('already') || body.error.toLowerCase().includes('registered') || body.error.toLowerCase().includes('exists'))) {
            throw new Error('An account with this email already exists. Please log in.');
          }
        }
      } catch (fnErr) {
        if (fnErr.message && fnErr.message.toLowerCase().includes('already')) {
          throw fnErr;
        }
        // Fallback to client signUp if function was unreachable (e.g. running outside Netlify)
      }

      // 2. Client-side fallback if serverless function was not reached
      if (!createdViaFunction) {
        const res = await sb.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName }
          }
        });
        if (res.error) throw res.error;

        if (res.data?.user) {
          try {
            await sb.from('profiles').upsert([{
              id: res.data.user.id,
              full_name: cleanName,
              email: cleanEmail,
              role: 'customer'
            }]);
          } catch (e) {}
        }
      }

      // 3. Immediately log in so the session is active and user enters chat without manual email activation
      const loginRes = await sb.auth.signInWithPassword({
        email: cleanEmail,
        password
      });

      if (loginRes.error) {
        if (loginRes.error.message && loginRes.error.message.toLowerCase().includes('confirm')) {
          throw new Error('Account created! Please check your email to confirm before logging in.');
        }
        throw loginRes.error;
      }

      return loginRes.data;
    },

    async customerLogin({ email, password }) {
      const sb = getSupabase();
      if (!sb) throw new Error('Authentication service unavailable');
      const cleanEmail = (email || '').trim().toLowerCase();
      const { data, error } = await sb.auth.signInWithPassword({
        email: cleanEmail,
        password
      });
      if (error) throw error;
      return data;
    },

    async customerResetPassword(email) {
      const sb = getSupabase();
      if (!sb) throw new Error('Authentication service unavailable');
      const cleanEmail = (email || '').trim().toLowerCase();
      const { data, error } = await sb.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (error) throw error;
      return data;
    },

    async customerLogout() {
      const sb = getSupabase();
      if (sb) {
        try { await sb.auth.signOut(); } catch (e) {}
      }
      localStorage.removeItem('sl_chat');
    },

    async getOrCreateCustomerSession(user) {
      const sb = getSupabase();
      if (!sb || !user) return null;
      
      // Look up existing session for this specific customer
      const { data: existing, error } = await sb
        .from('chat_sessions')
        .select('*')
        .eq('visitor_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (existing && existing.length > 0) {
        return existing[0];
      }

      // Create new private session tied to this customer's user.id
      const name = user.user_metadata?.full_name || user.email.split('@')[0];
      const { data: created, error: createErr } = await sb
        .from('chat_sessions')
        .insert([{
          visitor_id: user.id,
          name: name.slice(0, 60),
          email: (user.email || '').slice(0, 120),
          status: 'open'
        }])
        .select()
        .single();

      if (createErr) throw createErr;
      return created;
    },

    // Chat operations (Visitor)
    async createChatSession({ name, email }) {
      const sb = getSupabase();
      if (!sb) throw new Error('Chat service unavailable');
      await ensureVisitorAuth();
      const { data: { user } } = await sb.auth.getUser();

      const { data, error } = await sb.from('chat_sessions').insert([{
        visitor_id: user ? user.id : '00000000-0000-0000-0000-000000000000',
        name: (name || '').trim().slice(0, 60),
        email: (email || '').trim().slice(0, 120),
        status: 'open'
      }]).select().single();

      if (error) throw new Error(error.message || 'Could not start chat session');
      return data;
    },

    async getChatSession(sessionId) {
      const sb = getSupabase();
      if (!sb) return null;
      const { data, error } = await sb.from('chat_sessions').select('*').eq('id', sessionId).single();
      if (error) return null;
      return data;
    },

    async getChatMessages(sessionId) {
      const sb = getSupabase();
      if (!sb) return [];
      const { data, error } = await sb
        .from('chat_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });
      if (error) return [];
      return (data || []).map((m, idx) => ({
        n: idx + 1,
        id: m.id,
        from: m.sender,
        text: m.body,
        at: m.created_at,
        read: !!m.read_at
      }));
    },

    async sendChatMessage(sessionId, text, sender = 'client') {
      const sb = getSupabase();
      if (!sb) throw new Error('Chat service unavailable');
      const clean = (text || '').trim().slice(0, 1000);
      if (!clean) throw new Error('Message is empty.');

      const { data, error } = await sb.from('chat_messages').insert([{
        session_id: sessionId,
        sender,
        body: clean
      }]).select().single();

      if (error) throw new Error(error.message || 'Could not send message.');

      // Update session last_message_at and unread_admin
      if (sender === 'client') {
        await sb.from('chat_sessions').update({
          last_message_at: new Date().toISOString()
        }).eq('id', sessionId);
      }
      return data;
    },

    subscribeChat(sessionId, onNewMessage, onStatusChange) {
      const sb = getSupabase();
      if (!sb) return () => {};

      const channel = sb.channel(`chat_${sessionId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `session_id=eq.${sessionId}`
        }, payload => {
          if (onNewMessage && payload.new) {
            onNewMessage({
              id: payload.new.id,
              from: payload.new.sender,
              text: payload.new.body,
              at: payload.new.created_at
            });
          }
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'chat_sessions',
          filter: `id=eq.${sessionId}`
        }, payload => {
          if (onStatusChange && payload.new) {
            onStatusChange(payload.new.status);
          }
        })
        .subscribe();

      return () => {
        sb.removeChannel(channel);
      };
    },

    // Admin Auth
    async adminLogin(emailOrUser, password) {
      const sb = getSupabase();
      if (!sb) throw new Error('Authentication service unavailable');
      let email = String(emailOrUser || '').trim();
      if (!email.includes('@')) {
        // Support username input by appending domain if user typed 'admin'
        email = email.toLowerCase() === 'admin' ? 'admin@softlink.com' : `${email}@softlink.com`;
      }
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message || 'Wrong username or password.');
      
      // Verify user is in admins table
      const { data: isAdmin, error: adminErr } = await sb.rpc('is_admin');
      if (adminErr || !isAdmin) {
        await sb.auth.signOut();
        throw new Error('Access denied. This account does not have admin privileges.');
      }

      sessionStorage.setItem('sl_admin', data.session.access_token);
      return { token: data.session.access_token, user: data.user };
    },

    async adminLogout() {
      const sb = getSupabase();
      sessionStorage.removeItem('sl_admin');
      if (sb) await sb.auth.signOut();
    },

    async checkAdminSession() {
      const sb = getSupabase();
      if (!sb) return false;
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return false;
      const { data: isAdmin } = await sb.rpc('is_admin');
      return !!isAdmin;
    },

    // Admin CRUD & Stats
    async adminSummary() {
      const sb = getSupabase();
      if (!sb) throw new Error('Database unavailable');
      const { data, error } = await sb.rpc('admin_summary');
      if (error) {
        // Fallback calculation if RPC not ready
        const [p, c, r, q, o] = await Promise.all([
          sb.from('projects').select('id', { count: 'exact', head: true }),
          sb.from('clients').select('id', { count: 'exact', head: true }),
          sb.from('reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          sb.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
          sb.from('orders').select('id', { count: 'exact', head: true }).in('status', ['confirmed', 'in_progress'])
        ]);
        return {
          unreadChats: 0,
          newInquiries: q.count || 0,
          pendingReviews: r.count || 0,
          projects: p.count || 0,
          clients: c.count || 0,
          activeOrders: o.count || 0
        };
      }
      return data;
    },

    async adminEarnings() {
      const sb = getSupabase();
      if (!sb) throw new Error('Database unavailable');
      const { data, error } = await sb.rpc('admin_earnings');
      if (error) throw error;
      return data;
    },

    async adminUpload(file, bucket = 'project-media') {
      const sb = getSupabase();
      if (!sb) throw new Error('Database unavailable');
      const ext = file.name.split('.').pop();
      const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
      const { data, error } = await sb.storage.from(bucket).upload(filename, file);
      if (error) throw error;
      const { data: { publicUrl } } = sb.storage.from(bucket).getPublicUrl(filename);
      return publicUrl;
    },

    async adminDeleteStorageFile(url, bucket = 'project-media') {
      if (!url) return;
      const sb = getSupabase();
      if (!sb) return;
      try {
        const parts = url.split(`/${bucket}/`);
        if (parts.length > 1) {
          const path = parts[1].split('?')[0];
          await sb.storage.from(bucket).remove([path]);
        }
      } catch (e) {
        console.warn('Storage delete error:', e);
      }
    }
  };

  window.SL_SUPABASE = {
    getSupabase,
    ensureVisitorAuth,
    publicMediaUrl,
    publicLogoUrl,
    ...SL_API
  };
})();
