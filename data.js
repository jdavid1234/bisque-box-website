/* Bisquebox store: connection to Supabase (products, orders, contact messages).
   The key below is the PUBLIC "publishable" key. It is meant to be visible in the page:
   what visitors can do is limited by the security rules (RLS) set up in Supabase.
   Never put the secret / service_role key in this file. */
const SUPABASE_URL = 'https://vjsxiedstoljsnbzbspm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_kSKK0uBDD3pOOFecynt0CA_BwDVQpYO';

/* category names, exactly as stored in the products table */
const J = 'יודאיקה', K = 'כלים לילדים', U = 'כלים שימושיים', H = 'כלים לשריפה גבוהה';
const CAT_ORDER = [U, J, K, H];   // order of the category buttons; any new category is added at the end
const catList = () => { const seen = [...new Set(P.map(p => p.cat))]; return CAT_ORDER.filter(c => seen.includes(c)).concat(seen.filter(c => !CAT_ORDER.includes(c))); };

let P = [];        // active products, in order
const PB = {};     // the same products, looked up by id
const UNITS = {};  // units per carton, by product id

async function sbFetch(path, opts = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    method: opts.method || 'GET',
    headers: Object.assign({ apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, opts.headers || {}),
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    let d = {};
    try { d = JSON.parse(text); } catch (e) { d = { message: text }; }
    console.error('Supabase error', res.status, d);
    const err = new Error(d.message || ('HTTP ' + res.status));
    err.status = res.status; err.code = d.code || '';
    throw err;
  }
  return text ? JSON.parse(text) : null;
}

/* delivery fee and VAT rate: the website and the orders both read them from the store_settings table */
const SETTINGS = { delivery_fee: 50, vat_rate: 0.18 };

async function loadProducts() {
  const [rows, avail, settings] = await Promise.all([
    // today's price (sale price during a sale), the regular price, and the "new" flag
    sbFetch('products_public?select=id,sku,name,category,units_per_carton,price,regular_price,on_sale,sale_ends,is_new,image&order=id')
      .catch(() => sbFetch('products?select=id,sku,name,category,units_per_carton,price,image&active=eq.true&order=id')),
    // in_stock / preorder / soldout, worked out by the database. If it is not available, everything counts as in stock.
    sbFetch('product_availability?select=id,status').catch(() => []),
    sbFetch('store_settings?select=delivery_fee,vat_rate&limit=1').catch(() => []),
  ]);
  if (settings[0]) { SETTINGS.delivery_fee = Number(settings[0].delivery_fee); SETTINGS.vat_rate = Number(settings[0].vat_rate); }
  const st = {}; avail.forEach(a => { st[a.id] = a.status; });
  P = rows.map(r => ({
    id: r.id, sku: r.sku, name: r.name, price: Number(r.price), img: r.image, cat: r.category, st: st[r.id] || 'in_stock',
    on_sale: !!r.on_sale, regular_price: r.regular_price == null ? null : Number(r.regular_price), sale_ends: r.sale_ends || null, is_new: !!r.is_new,
  }));
  P.forEach((p, i) => { PB[p.id] = p; UNITS[p.id] = rows[i].units_per_carton; });
}

/* place an order: prices are looked up in the database, never taken from the browser */
const sbPlaceOrder = params => sbFetch('rpc/place_order', { method: 'POST', body: params });

/* save a contact-form message */
const sbContact = row => sbFetch('contact_requests', { method: 'POST', body: row, headers: { Prefer: 'return=minimal' } });
