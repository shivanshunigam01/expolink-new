export const VENDOR_DOCS = [
  {
    kind: 'identity',
    title: 'Owner photo ID',
    hint: 'For masked Aadhaar, upload the UIDAI masked PDF and enter only the last 4 digits — never the full 12-digit number.',
    types: [
      ['masked_aadhaar', 'Masked Aadhaar'],
      ['pan_card', 'PAN card'],
      ['voter_id', 'Voter ID'],
      ['passport', 'Passport'],
      ['driving_licence', 'Driving licence'],
    ],
  },
  {
    kind: 'pan',
    title: 'Business PAN',
    hint: 'Sole proprietors can use the owner’s PAN.',
    types: [['business_pan', 'Business PAN']],
  },
  {
    kind: 'business',
    title: 'Business registration',
    types: [
      ['gst_certificate', 'GST certificate'],
      ['udyam', 'Udyam (MSME)'],
      ['shop_establishment', 'Shop & Establishment'],
      ['trade_licence', 'Trade licence'],
    ],
  },
  {
    kind: 'bank',
    title: 'Bank proof for payouts',
    types: [['cancelled_cheque', 'Cancelled cheque'], ['bank_statement', 'Bank statement']],
  },
];

export const docState = (doc, kycStatus) => {
  if (!doc?.hasFile) return ['Not added', 'wait'];
  if (doc.status === 'accepted') return ['Accepted', 'go'];
  if (doc.status === 'rejected') return ['Rejected', 'stop'];
  if (kycStatus === 'submitted') return ['Under review', 'wait'];
  return ['Added', 'brand'];
};

export const kycLabel = (summary) => {
  if (!summary) return '';
  if (summary.missing) return 'KYC missing';
  if (summary.status === 'submitted') return 'Needs review';
  if (summary.status === 'verified') return 'Verified';
  if (summary.status === 'rejected') return 'Rejected';
  return 'Not submitted';
};