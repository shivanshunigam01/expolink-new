// Fills the database with sample users, vendors, products (with photos), expos, orders, tickets, and messages.
//
//   npm run seed                          — dev only, empty database
//   npm run seed -- --categories-only     — safe in production (categories only)
//   npm run seed:demo                     — production/staging demo dataset (wipes DB first)
//
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config, isProd } from './config.js';
import { storeKycFile } from './kyc.js';
import { Category, Expense, Expo, Message, Order, Payment, Product, Ticket, User, Vendor } from './models.js';

const demoPdf = Buffer.from('%PDF-1.4\n% ExpoLink sample KYC\n');

const demoVerifiedKyc = (adminId) => ({
  status: 'verified',
  submittedAt: new Date(Date.now() - 864e5 * 30),
  reviewedAt: new Date(Date.now() - 864e5 * 28),
  reviewedBy: adminId,
  documents: [
    { kind: 'identity', docType: 'masked_aadhaar', number: '4321', status: 'accepted', file: { id: 'seed-placeholder', format: 'pdf', bytes: 0 }, uploadedAt: new Date() },
    { kind: 'pan', docType: 'business_pan', number: 'AABCU****3F', status: 'accepted', file: { id: 'seed-placeholder', format: 'pdf', bytes: 0 }, uploadedAt: new Date() },
    { kind: 'business', docType: 'gst_certificate', number: '07*********3Z5', status: 'accepted', file: { id: 'seed-placeholder', format: 'pdf', bytes: 0 }, uploadedAt: new Date() },
    { kind: 'bank', docType: 'cancelled_cheque', number: '9876', holderName: 'Demo account', ifsc: 'HDFC0001234', status: 'accepted', file: { id: 'seed-placeholder', format: 'pdf', bytes: 0 }, uploadedAt: new Date() },
  ],
  history: [{ at: new Date(Date.now() - 864e5 * 28), by: adminId, action: 'verified', note: 'Sample data' }],
});

const categories = ['Carpets', 'Lighting', 'Sound', 'Flowers', 'Furniture', 'Displays', 'Branding', 'Staffing']
  .map((name, order) => ({ name, slug: name.toLowerCase(), order }));

const argv = process.argv.slice(2);
const categoriesOnly = argv.includes('--categories-only');
const demo = argv.includes('--demo');
const reset = argv.includes('--reset') || demo;

/** Stable demo photos (HTTPS). Shown as-is in the app; not tied to Cloudinary upload rules. */
const pic = (seed, w = 900, h = 675) => `https://picsum.photos/seed/expolink-${seed}/${w}/${h}`;
const productPhotos = (key) => [pic(`${key}-a`), pic(`${key}-b`, 900, 675)];

const expoBanners = [
  pic('expo-home-interiors', 1400, 800),
  pic('expo-packaging', 1400, 800),
  pic('expo-food-hospitality', 1400, 800),
];

async function wipeDatabase() {
  await Promise.all([
    Payment.deleteMany({}),
    Order.deleteMany({}),
    Ticket.deleteMany({}),
    Product.deleteMany({}),
    Expo.deleteMany({}),
    Expense.deleteMany({}),
    Message.deleteMany({}),
    Vendor.deleteMany({}),
    User.deleteMany({}),
    Category.deleteMany({}),
  ]);
  console.log('Cleared users, catalog, orders, tickets, and messages.');
}

if (categoriesOnly) {
  await mongoose.connect(config.mongoUri);
  for (const c of categories) await Category.updateOne({ slug: c.slug }, { $setOnInsert: c }, { upsert: true });
  console.log('Categories ready');
  await mongoose.disconnect();
  process.exit(0);
}

if (isProd && !demo) {
  throw new Error('Sample accounts must never be created in production. Use --categories-only or npm run seed:demo.');
}

const password = process.env.SEED_PASSWORD;
if (!password) throw new Error('Set SEED_PASSWORD in .env (used as the password for every @expolink.test account).');

await mongoose.connect(config.mongoUri);

if (reset) await wipeDatabase();
else if (await User.exists({})) {
  throw new Error('The database already has users. Use npm run seed:demo to replace everything, or an empty database.');
}

await Category.insertMany(categories);

const passwordHash = await bcrypt.hash(password, 12);
const person = (name, email, role, company) =>
  User.create({ name, email, role, company, phone: '9000000000', passwordHash });

const adminUser = await person('ExpoLink Admin', 'admin@expolink.test', 'admin');
const buyer = await person('Asha Verma', 'exhibitor@expolink.test', 'exhibitor', 'Verma Textiles');
const visitor = await person('Kabir Sethi', 'visitor@expolink.test', 'visitor');
await person('Meera Joshi', 'visitor2@expolink.test', 'visitor');

const shops = [
  ['Floorline Carpets', 'floorline', 'Noida', 'Exhibition carpet laid overnight and lifted after the show.', [
    ['Needle-punch carpet, royal blue', 'carpets', 'floor-blue', 14, 'sq ft', 100, 20000, 'Standard 2.5 mm exhibition carpet with protective film. Laid and taped by our crew.'],
    ['Needle-punch carpet, charcoal', 'carpets', 'floor-charcoal', 14, 'sq ft', 100, 18000, 'Hides foot traffic well on busy corner stalls.'],
    ['Plush carpet, ivory', 'carpets', 'floor-ivory', 38, 'sq ft', 50, 4000, 'Soft cut-pile carpet for lounges and meeting rooms.'],
    ['Raised wooden platform', 'carpets', 'floor-platform', 65, 'sq ft', 50, 3000, '100 mm platform that hides cabling. Edging included.'],
  ]],
  ['Brightstall Lighting', 'brightstall', 'Delhi', 'Stall lighting with an electrician on the show floor.', [
    ['LED spotlight, 30 W', 'lighting', 'light-spot', 350, 'piece', 1, 240, 'Warm white arm light that clamps to octonorm panels.'],
    ['Track light set of 4', 'lighting', 'light-track', 1600, 'set', 1, 60, 'One-metre track with four adjustable heads.'],
    ['LED flood light, 100 W', 'lighting', 'light-flood', 550, 'piece', 1, 120, 'Wide flood for tall stalls and facades.'],
    ['Backlit fabric lightbox, 1 × 2 m', 'displays', 'light-box', 5200, 'piece', 1, 18, 'Seamless fabric print with an even LED backlight.'],
  ]],
  ['Clearvoice Audio', 'clearvoice', 'Gurugram', 'Microphones and speakers for demos and launches.', [
    ['Cordless handheld mic', 'sound', 'audio-handheld', 900, 'day', 1, 40, 'UHF cordless microphone with a receiver and spare batteries.'],
    ['Collar mic', 'sound', 'audio-lapel', 1100, 'day', 1, 25, 'Hands-free clip mic for product demos.'],
    ['Powered speaker pair, 300 W', 'sound', 'audio-speakers', 2800, 'day', 1, 16, 'Two speakers on stands with a small mixer.'],
    ['55-inch display on stand', 'displays', 'audio-tv', 3200, 'day', 1, 22, 'Full HD screen with HDMI and USB playback.'],
  ]],
  ['Genda & Gulab Florals', 'florals', 'Delhi', 'Fresh stall flowers, replaced every show morning.', [
    ['Reception desk arrangement', 'flowers', 'floral-desk', 1200, 'piece', 1, 30, 'Low arrangement of seasonal flowers, about 45 cm wide.'],
    ['Marigold garland', 'flowers', 'floral-garland', 90, 'metre', 5, 600, 'Fresh marigold strung the same morning.'],
    ['Potted areca palm', 'flowers', 'floral-palm', 280, 'piece', 1, 80, 'Five-foot palm in a white planter, on rent for the show.'],
  ]],
  ['Standwell Furniture', 'standwell', 'Faridabad', 'Show furniture, delivered to the stall and collected.', [
    ['Reception counter, white', 'furniture', 'furn-counter', 2400, 'piece', 1, 35, 'Lockable counter with a printed front panel option.'],
    ['Bar stool', 'furniture', 'furn-stool', 450, 'piece', 2, 150, 'Adjustable height with a footrest.'],
    ['Round meeting table and 3 chairs', 'furniture', 'furn-table', 1900, 'set', 1, 45, 'Seats three in about 1.5 metres.'],
    ['Printed flex backdrop', 'branding', 'furn-backdrop', 42, 'sq ft', 20, 9000, 'Star flex print with eyelets. Send print-ready artwork.'],
    ['Stall host', 'staffing', 'furn-host', 2500, 'day', 1, 20, 'Trained host fluent in Hindi and English.'],
  ]],
];

const products = [];
for (const [businessName, key, city, description, rows] of shops) {
  const user = await person(`${businessName} team`, `${key}@expolink.test`, 'vendor', businessName);
  const vendor = await Vendor.create({
    user: user._id,
    businessName,
    city,
    description,
    logo: pic(`vendor-${key}`, 512, 512),
    status: 'approved',
    kyc: demoVerifiedKyc(adminUser._id),
  });
  for (const [name, category, photoKey, price, unit, minQty, stock, about] of rows) {
    products.push(await Product.create({
      vendor: vendor._id,
      name,
      category,
      price,
      unit,
      minQty,
      stock,
      description: about,
      images: productPhotos(photoKey),
      listed: true,
    }));
  }
}

const waiting = await person('Printwala team', 'printwala@expolink.test', 'vendor', 'Printwala Signage');
const printVendor = await Vendor.create({
  user: waiting._id,
  businessName: 'Printwala Signage',
  city: 'Jaipur',
  description: 'Standees, flex and foam-board signage. Awaiting admin approval.',
  logo: pic('vendor-printwala', 512, 512),
});
const printDocs = [];
for (const [kind, fields] of [
  ['identity', { docType: 'pan_card', number: 'ID-SEED-01' }],
  ['pan', { docType: 'business_pan', number: 'AAACL****6C' }],
  ['business', { docType: 'udyam', number: 'UDYAM-RJ-00-0001234' }],
  ['bank', { docType: 'cancelled_cheque', number: '5544', holderName: 'Printwala Signage', ifsc: 'ICIC0001234' }],
]) {
  const file = await storeKycFile(printVendor.id, kind, demoPdf, 'pdf');
  printDocs.push({ kind, ...fields, file, status: 'pending', uploadedAt: new Date() });
}
await Vendor.updateOne({ _id: printVendor._id }, {
  kyc: {
    status: 'submitted',
    submittedAt: new Date(),
    documents: printDocs,
    history: [{ at: new Date(), action: 'submitted', note: 'Vendor submitted KYC' }],
  },
});

const ist = new Date(Date.now() + 330 * 60_000);
const day = (n) => new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + n) - 330 * 60_000);

const expoRows = [
  ['Sample Home & Interiors Expo', 'Furniture, furnishings and lighting makers under one roof.', 'Hall 4, Exhibition Grounds', 'New Delhi', -1, 3],
  ['Sample Packaging Trade Fair', 'Machines, materials and print for packaging buyers.', 'Convention Centre', 'Mumbai', 16, 18],
  ['Sample Food & Hospitality Show', 'Suppliers for restaurants, hotels and caterers.', 'Trade Centre', 'Bengaluru', 34, 37],
];

const expos = await Expo.insertMany(expoRows.map(([title, description, venue, city, a, b], i) => ({
  title,
  description,
  venue,
  city,
  startDate: day(a),
  endDate: day(b),
  image: expoBanners[i],
  status: 'published',
  ticketTypes: [
    { name: 'Trade visitor', price: 0, quota: 2000 },
    { name: 'Business pass', price: 499, quota: 300 },
  ],
})));

const orderItem = (p, qty) => ({
  product: p._id,
  name: p.name,
  unit: p.unit,
  category: p.category,
  image: p.images[0],
  price: p.price,
  qty,
});

const steps = ['placed', 'accepted', 'dispatched', 'delivered'];
for (const [status, ago, index, qty] of [
  ['delivered', 11, 0, 400],
  ['delivered', 8, 4, 12],
  ['delivered', 6, 10, 2],
  ['dispatched', 3, 15, 1],
  ['accepted', 1, 13, 10],
  ['placed', 0, 5, 2],
]) {
  const p = products[index];
  const total = p.price * qty;
  const at = new Date(Date.now() - ago * 864e5);
  await Order.create({
    buyer: buyer._id,
    vendor: p.vendor,
    total,
    commissionPercent: 10,
    commission: Math.round(total / 10),
    items: [orderItem(p, qty)],
    delivery: {
      expo: expos[0]._id,
      expoName: expos[0].title,
      hall: '4',
      stall: 'B-12',
      date: day(0),
      contactName: buyer.name,
      phone: buyer.phone,
      notes: 'Deliver before 9 AM on setup day.',
    },
    status,
    history: steps.slice(0, steps.indexOf(status) + 1).map((s) => ({ status: s, at })),
    paymentMethod: 'cod',
    paymentStatus: status === 'delivered' ? 'paid' : 'unpaid',
    createdAt: at,
  });
}

const cancelled = products[7];
await Order.create({
  buyer: buyer._id,
  vendor: cancelled.vendor,
  total: cancelled.price * 3,
  commissionPercent: 10,
  commission: Math.round((cancelled.price * 3) / 10),
  items: [orderItem(cancelled, 3)],
  delivery: {
    expo: expos[0]._id,
    expoName: expos[0].title,
    hall: '4',
    stall: 'B-12',
    date: day(1),
    contactName: buyer.name,
    phone: buyer.phone,
    notes: '',
  },
  status: 'cancelled',
  cancelReason: 'Stall size changed',
  history: [{ status: 'placed', at: new Date(Date.now() - 2 * 864e5) }, { status: 'cancelled', at: new Date(Date.now() - 864e5) }],
  paymentMethod: 'cod',
  paymentStatus: 'unpaid',
});

const free = expos[0].ticketTypes[0];
const pass = expos[0].ticketTypes[1];
await Ticket.create({
  user: visitor._id,
  expo: expos[0]._id,
  ticketType: free._id,
  typeName: free.name,
  price: 0,
  attendeeName: visitor.name,
  status: 'valid',
  paymentStatus: 'free',
});
await Ticket.create({
  user: buyer._id,
  expo: expos[0]._id,
  ticketType: pass._id,
  typeName: pass.name,
  price: pass.price,
  attendeeName: buyer.name,
  status: 'valid',
  paymentStatus: 'paid',
});
await Expo.updateOne({ _id: expos[0]._id, 'ticketTypes._id': free._id }, { $inc: { 'ticketTypes.$.sold': 1 } });
await Expo.updateOne({ _id: expos[0]._id, 'ticketTypes._id': pass._id }, { $inc: { 'ticketTypes.$.sold': 1 } });

await Expense.insertMany([
  { title: 'Demo VPS hosting', amount: 800, date: day(-5) },
  { title: 'Median app build', amount: 1500, date: day(-2) },
]);

await Message.insertMany([
  {
    name: 'Rahul Mehta',
    email: 'rahul@example.com',
    phone: '9810012345',
    message: 'We need bulk carpet for a 6×9 m stall at the Delhi expo. Can you quote with installation?',
  },
  {
    name: 'Sneha Kapoor',
    email: 'sneha@example.com',
    phone: '9820098765',
    message: 'How do exhibitors list products on ExpoLink? Our signage shop is in Jaipur.',
    handled: true,
  },
  {
    name: 'Vikram Singh',
    email: 'vikram@example.com',
    message: 'Visitor tickets for the Mumbai packaging fair — is the business pass refundable?',
  },
]);

console.log('');
console.log('Sample data ready (photos, orders, tickets, admin messages).');
console.log('All accounts use @expolink.test and SEED_PASSWORD from .env:');
console.log('  admin@expolink.test       — admin panel');
console.log('  exhibitor@expolink.test   — buyer / exhibitor (orders & paid pass)');
console.log('  visitor@expolink.test     — visitor (free ticket)');
console.log('  floorline@expolink.test   — approved vendor (and other *@expolink.test vendors)');
console.log('  printwala@expolink.test   — vendor with KYC submitted (review in admin)');
console.log('');

await mongoose.disconnect();