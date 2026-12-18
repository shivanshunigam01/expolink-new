import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const { Schema, model } = mongoose;
const ref = (name, required = true) => ({ type: Schema.Types.ObjectId, ref: name, required });
const opts = { timestamps: true };

// All amounts are whole rupees.
const money = { type: Number, required: true, min: 0 };
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const code = (n) => Array.from(randomBytes(n), (b) => ALPHABET[b % 32]).join('');

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: String,
  company: String,
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['exhibitor', 'vendor', 'visitor', 'admin'], required: true },
  status: { type: String, enum: ['active', 'blocked', 'deleted'], default: 'active' },
  // Raising this signs the user out everywhere.
  tokenVersion: { type: Number, default: 0 },
}, opts);

const kycDocSchema = new Schema({
  kind: { type: String, enum: ['identity', 'pan', 'business', 'bank'], required: true },
  docType: String,
  number: String,
  holderName: String,
  ifsc: String,
  file: { id: String, format: String, bytes: Number },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  note: String,
  uploadedAt: { type: Date, default: Date.now },
}, { _id: false });

const kycHistorySchema = new Schema({
  at: { type: Date, default: Date.now },
  by: { type: Schema.Types.ObjectId, ref: 'User' },
  action: String,
  note: String,
}, { _id: false });

const vendorSchema = new Schema({
  user: { ...ref('User'), unique: true },
  businessName: { type: String, required: true },
  description: { type: String, default: '' },
  city: { type: String, default: '' },
  logo: String,
  status: { type: String, enum: ['pending', 'approved', 'suspended'], default: 'pending', index: true },
  kyc: {
    status: { type: String, enum: ['not_submitted', 'submitted', 'verified', 'rejected'], default: 'not_submitted' },
    submittedAt: Date,
    reviewedAt: Date,
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    note: String,
    documents: [kycDocSchema],
    history: [kycHistorySchema],
  },
}, opts);

const categorySchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, opts);

const productSchema = new Schema({
  vendor: { ...ref('Vendor'), index: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, required: true, index: true },
  price: { ...money, index: true },
  unit: { type: String, required: true },
  minQty: { type: Number, default: 1, min: 1 },
  stock: { type: Number, required: true, min: 0 },
  images: [String],
  active: { type: Boolean, default: true },
  // Mirrors "vendor is approved" so marketplace queries stay a single lookup.
  listed: { type: Boolean, default: false, index: true },
}, opts);

const expoSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  venue: { type: String, required: true },
  city: { type: String, required: true },
  startDate: { type: Date, required: true, index: true },
  endDate: { type: Date, required: true },
  image: String,
  status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft', index: true },
  ticketTypes: [{
    name: { type: String, required: true },
    price: money,
    quota: { type: Number, required: true, min: 0 },
    sold: { type: Number, default: 0, min: 0 },
  }],
}, opts);

const orderSchema = new Schema({
  number: { type: String, unique: true, default: () => `EL-${code(8)}` },
  buyer: { ...ref('User'), index: true },
  vendor: { ...ref('Vendor'), index: true },
  items: [{ product: ref('Product'), name: String, unit: String, category: String, image: String, price: money, qty: Number }],
  total: money,
  commissionPercent: { type: Number, required: true },
  commission: money,
  delivery: { expo: ref('Expo', false), expoName: String, hall: String, stall: String, date: Date, contactName: String, phone: String, notes: String },
  status: { type: String, enum: ['awaiting_payment', 'placed', 'accepted', 'dispatched', 'delivered', 'cancelled'], index: true },
  history: [{ status: String, at: { type: Date, default: Date.now }, _id: false }],
  cancelReason: String,
  paymentMethod: { type: String, enum: ['cod', 'online'], required: true },
  paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refund_due', 'refunded'], default: 'unpaid' },
  payment: ref('Payment', false),
}, opts);

const ticketSchema = new Schema({
  // The QR holds only this unguessable code.
  code: { type: String, unique: true, default: () => `ELT-${code(16)}` },
  user: { ...ref('User'), index: true },
  expo: { ...ref('Expo'), index: true },
  ticketType: { type: Schema.Types.ObjectId, required: true },
  typeName: String,
  price: money,
  attendeeName: { type: String, required: true },
  status: { type: String, enum: ['awaiting_payment', 'valid', 'used', 'cancelled'], index: true },
  paymentStatus: { type: String, enum: ['free', 'unpaid', 'paid', 'refund_due', 'refunded'], required: true },
  checkedInAt: Date,
  payment: ref('Payment', false),
}, opts);

const paymentSchema = new Schema({
  user: ref('User'),
  kind: { type: String, enum: ['order', 'ticket'], required: true },
  amount: money,
  provider: { type: String, enum: ['razorpay', 'test'], required: true },
  providerOrderId: { type: String, index: true },
  providerPaymentId: String,
  // refund_due here means money arrived after the hold had expired.
  status: { type: String, enum: ['pending', 'paid', 'expired', 'refund_due', 'refunded'], default: 'pending', index: true },
}, opts);

const expenseSchema = new Schema({
  title: { type: String, required: true }, amount: money, date: { type: Date, required: true },
}, opts);

const messageSchema = new Schema({
  name: String, email: String, phone: String, message: String, handled: { type: Boolean, default: false },
}, opts);

const settingSchema = new Schema({ _id: { type: String, default: 'main' }, commissionPercent: { type: Number, default: 10 } });

export const User = model('User', userSchema);
export const Vendor = model('Vendor', vendorSchema);
export const Category = model('Category', categorySchema);
export const Product = model('Product', productSchema);
export const Expo = model('Expo', expoSchema);
export const Order = model('Order', orderSchema);
export const Ticket = model('Ticket', ticketSchema);
export const Payment = model('Payment', paymentSchema);
export const Expense = model('Expense', expenseSchema);
export const Message = model('Message', messageSchema);
const Setting = model('Setting', settingSchema);
export const getSettings = () => Setting.findByIdAndUpdate('main', {}, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
export const saveSettings = (data) => Setting.findByIdAndUpdate('main', data, { upsert: true, returnDocument: 'after' });
