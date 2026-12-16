// Fills an empty development database with sample data.
// --categories-only adds just the marketplace categories and is safe in production.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config, isProd } from './config.js';
import { Category, Expense, Expo, Order, Product, Ticket, User, Vendor } from './models.js';

const categories = ['Carpets', 'Lighting', 'Sound', 'Flowers', 'Furniture', 'Displays', 'Branding', 'Staffing']
  .map((name, order) => ({ name, slug: name.toLowerCase(), order }));

if (process.argv.includes('--categories-only')) {
  await mongoose.connect(config.mongoUri);
  for (const c of categories) await Category.updateOne({ slug: c.slug }, { $setOnInsert: c }, { upsert: true });
  console.log('Categories ready');
  await mongoose.disconnect();
  process.exit(0);
}
if (isProd) throw new Error('Sample accounts must never be created in production. Use --categories-only.');
const password = process.env.SEED_PASSWORD;
if (!password) throw new Error('Set SEED_PASSWORD in .env');
await mongoose.connect(config.mongoUri);
if (await User.exists({})) throw new Error('The database already has users, so nothing was changed');
await Category.insertMany(categories);

const passwordHash = await bcrypt.hash(password, 12);
const person = (name, email, role, company) => User.create({ name, email, role, company, phone: '9000000000', passwordHash });
await person('ExpoLink Admin', 'admin@expolink.test', 'admin');
const buyer = await person('Asha Verma', 'exhibitor@expolink.test', 'exhibitor', 'Verma Textiles');
const visitor = await person('Kabir Sethi', 'visitor@expolink.test', 'visitor');

const shops = [
  ['Floorline Carpets', 'floorline', 'Noida', 'Exhibition carpet laid overnight and lifted after the show.', [
    ['Needle-punch carpet, royal blue', 'carpets', 14, 'sq ft', 100, 20000, 'Standard 2.5 mm exhibition carpet with protective film. Laid and taped by our crew.'],
    ['Needle-punch carpet, charcoal', 'carpets', 14, 'sq ft', 100, 18000, 'Hides foot traffic well on busy corner stalls.'],
    ['Plush carpet, ivory', 'carpets', 38, 'sq ft', 50, 4000, 'Soft cut-pile carpet for lounges and meeting rooms.'],
    ['Raised wooden platform', 'carpets', 65, 'sq ft', 50, 3000, '100 mm platform that hides cabling. Edging included.']]],
  ['Brightstall Lighting', 'brightstall', 'Delhi', 'Stall lighting with an electrician on the show floor.', [
    ['LED spotlight, 30 W', 'lighting', 350, 'piece', 1, 240, 'Warm white arm light that clamps to octonorm panels.'],
    ['Track light set of 4', 'lighting', 1600, 'set', 1, 60, 'One-metre track with four adjustable heads.'],
    ['LED flood light, 100 W', 'lighting', 550, 'piece', 1, 120, 'Wide flood for tall stalls and facades.'],
    ['Backlit fabric lightbox, 1 × 2 m', 'displays', 5200, 'piece', 1, 18, 'Seamless fabric print with an even LED backlight.']]],
  ['Clearvoice Audio', 'clearvoice', 'Gurugram', 'Microphones and speakers for demos and launches.', [
    ['Cordless handheld mic', 'sound', 900, 'day', 1, 40, 'UHF cordless microphone with a receiver and spare batteries.'],
    ['Collar mic', 'sound', 1100, 'day', 1, 25, 'Hands-free clip mic for product demos.'],
    ['Powered speaker pair, 300 W', 'sound', 2800, 'day', 1, 16, 'Two speakers on stands with a small mixer.'],
    ['55-inch display on stand', 'displays', 3200, 'day', 1, 22, 'Full HD screen with HDMI and USB playback.']]],
  ['Genda & Gulab Florals', 'florals', 'Delhi', 'Fresh stall flowers, replaced every show morning.', [
    ['Reception desk arrangement', 'flowers', 1200, 'piece', 1, 30, 'Low arrangement of seasonal flowers, about 45 cm wide.'],
    ['Marigold garland', 'flowers', 90, 'metre', 5, 600, 'Fresh marigold strung the same morning.'],
    ['Potted areca palm', 'flowers', 280, 'piece', 1, 80, 'Five-foot palm in a white planter, on rent for the show.']]],
  ['Standwell Furniture', 'standwell', 'Faridabad', 'Show furniture, delivered to the stall and collected.', [
    ['Reception counter, white', 'furniture', 2400, 'piece', 1, 35, 'Lockable counter with a printed front panel option.'],
    ['Bar stool', 'furniture', 450, 'piece', 2, 150, 'Adjustable height with a footrest.'],
    ['Round meeting table and 3 chairs', 'furniture', 1900, 'set', 1, 45, 'Seats three in about 1.5 metres.'],
    ['Printed flex backdrop', 'branding', 42, 'sq ft', 20, 9000, 'Star flex print with eyelets. Send print-ready artwork.'],
    ['Stall host', 'staffing', 2500, 'day', 1, 20, 'Trained host fluent in Hindi and English.']]],
];
const products = [];
for (const [businessName, key, city, description, rows] of shops) {
  const user = await person(`${businessName} team`, `${key}@expolink.test`, 'vendor', businessName);
  const vendor = await Vendor.create({ user: user._id, businessName, city, description, status: 'approved' });
  for (const [name, category, price, unit, minQty, stock, about] of rows) {
    products.push(await Product.create({ vendor: vendor._id, name, category, price, unit, minQty, stock, description: about, listed: true }));
  }
}
const waiting = await person('Printwala team', 'printwala@expolink.test', 'vendor', 'Printwala Signage');
await Vendor.create({ user: waiting._id, businessName: 'Printwala Signage', city: 'Jaipur', description: 'Standees, flex and foam-board signage.' });

const ist = new Date(Date.now() + 330 * 60_000);
const day = (n) => new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + n) - 330 * 60_000);
const expos = await Expo.insertMany([
  ['Sample Home & Interiors Expo', 'Furniture, furnishings and lighting makers under one roof.', 'Hall 4, Exhibition Grounds', 'New Delhi', -1, 3],
  ['Sample Packaging Trade Fair', 'Machines, materials and print for packaging buyers.', 'Convention Centre', 'Mumbai', 16, 18],
  ['Sample Food & Hospitality Show', 'Suppliers for restaurants, hotels and caterers.', 'Trade Centre', 'Bengaluru', 34, 37],
].map(([title, description, venue, city, a, b]) => ({ title, description, venue, city, startDate: day(a), endDate: day(b), status: 'published',
  ticketTypes: [{ name: 'Trade visitor', price: 0, quota: 2000 }, { name: 'Business pass', price: 499, quota: 300 }] })));

const steps = ['placed', 'accepted', 'dispatched', 'delivered'];
for (const [status, ago, index, qty] of [['delivered', 11, 0, 400], ['delivered', 8, 4, 12], ['delivered', 6, 10, 2], ['dispatched', 3, 15, 1], ['accepted', 1, 13, 10], ['placed', 0, 5, 2]]) {
  const p = products[index], total = p.price * qty, at = new Date(Date.now() - ago * 864e5);
  await Order.create({ buyer: buyer._id, vendor: p.vendor, total, commissionPercent: 10, commission: Math.round(total / 10),
    items: [{ product: p._id, name: p.name, unit: p.unit, category: p.category, price: p.price, qty }],
    delivery: { expo: expos[0]._id, expoName: expos[0].title, hall: '4', stall: 'B-12', date: day(0), contactName: buyer.name, phone: buyer.phone, notes: '' },
    status, history: steps.slice(0, steps.indexOf(status) + 1).map((s) => ({ status: s, at })), paymentMethod: 'cod', paymentStatus: status === 'delivered' ? 'paid' : 'unpaid', createdAt: at });
}
const free = expos[0].ticketTypes[0];
await Ticket.create({ user: visitor._id, expo: expos[0]._id, ticketType: free._id, typeName: free.name, price: 0, attendeeName: visitor.name, status: 'valid', paymentStatus: 'free' });
await Expo.updateOne({ _id: expos[0]._id, 'ticketTypes._id': free._id }, { $inc: { 'ticketTypes.$.sold': 1 } });
await Expense.create({ title: 'Sample hosting cost', amount: 800, date: day(-5) });
console.log('Sample data ready. Accounts end in @expolink.test and use SEED_PASSWORD from .env.');
await mongoose.disconnect();
