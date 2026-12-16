export const rupees = (n) => `₹${Number(n ?? 0).toLocaleString('en-IN')}`;
const date = (opts) => (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...opts });
export const shortDate = date({ day: 'numeric', month: 'short' });
export const longDate = date({ day: 'numeric', month: 'short', year: 'numeric' });
export const dateTime = date({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const inputDate = (d = Date.now()) => new Date(new Date(d).getTime() + 330 * 60_000).toISOString().slice(0, 10);
export const dateRange = (a, b) => (inputDate(a) === inputDate(b) ? longDate(a) : `${shortDate(a)} to ${longDate(b)}`);
export const photo = (url, width = 600) => url?.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
export const statusText = {
  awaiting_payment: 'Payment pending', placed: 'Placed', accepted: 'Accepted', dispatched: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled',
  valid: 'Valid', used: 'Checked in', pending: 'Waiting for approval', approved: 'Approved', suspended: 'Suspended', active: 'Active', blocked: 'Blocked',
  draft: 'Draft', published: 'Published', paid: 'Paid', unpaid: 'Not paid', refund_due: 'Refund due', refunded: 'Refunded', free: 'Free',
};
