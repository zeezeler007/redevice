// DRAFT COPY — to be reviewed by the ReDevice team before launch.
// `featured: true` questions appear in the homepage preview (top 5, in order).
import { FEES, INSPECTION_WINDOW } from '@/config/fees'

export const FAQ_CATEGORIES = [
  { id: 'buying', label: 'Buying' },
  { id: 'selling', label: 'Selling' },
  { id: 'grading', label: 'Grading' },
  { id: 'escrow', label: 'Escrow & payments' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'disputes', label: 'Disputes & returns' },
  { id: 'account', label: 'Account' },
]

export const FAQS = [
  // Buying
  {
    id: 'how-escrow-protects',
    category: 'escrow',
    featured: true,
    q: 'How does escrow protect me when I buy?',
    a: `When you pay, the money goes to ReDevice, not the seller. We only release it after the device arrives and you accept it. If it isn’t as described, you can open a dispute within ${INSPECTION_WINDOW} of delivery and the payment stays frozen until it’s sorted out.`,
  },
  {
    id: 'imei-check',
    category: 'buying',
    featured: true,
    q: 'What does “IMEI checked” mean?',
    a: 'Every phone’s IMEI (its unique serial number) is checked against lost-and-stolen and finance databases before the listing goes live. Phones reported stolen are blocked from ReDevice entirely.',
  },
  {
    id: 'grades',
    category: 'grading',
    featured: true,
    q: 'What’s the difference between the grades?',
    a: 'Grade A looks almost new. Grade B has light wear you only notice up close. Grade C has obvious scuffs but works perfectly. Grade D works but has damage, like a cracked back. For parts phones have major faults and are sold for repair or spare parts. Every fault is listed on the listing.',
  },
  {
    id: 'sell-broken',
    category: 'selling',
    featured: true,
    q: 'Can I sell a broken or locked phone?',
    a: 'Yes. Cracked, water-damaged, dead and account-locked phones, tablets and laptops all sell on ReDevice as Grade D or For parts. Be honest about the faults in your listing; repairers and parts buyers are actively looking for them.',
  },
  {
    id: 'when-paid',
    category: 'selling',
    featured: true,
    q: 'When do I get paid as a seller?',
    a: `As soon as the buyer accepts the device, the sale minus the selling fee moves to your available balance. If the buyer doesn’t respond, it’s released automatically ${INSPECTION_WINDOW} after delivery. Payouts reach your bank in ${FEES.payout.timing}.`,
  },
  {
    id: 'auctions',
    category: 'buying',
    q: 'How do auctions work?',
    a: 'Place a bid at or above the minimum shown. If you’re the highest bidder when the timer runs out, you win and pay through escrow like any other order. Bids can’t be withdrawn, so only bid what you’re happy to pay.',
  },
  {
    id: 'make-offer',
    category: 'buying',
    q: 'Can I ask the seller questions before buying?',
    a: 'Yes. Tap “Ask the seller a question” on any listing. Replies appear in Messages. Phone numbers, emails and links are hidden until you’ve paid, so every deal stays protected by escrow.',
  },
  {
    id: 'pay-outside',
    category: 'buying',
    q: 'A seller asked me to pay them directly. Is that OK?',
    a: 'No. Payments made outside ReDevice aren’t covered by escrow and we can’t get your money back. Report the conversation using the flag icon in Messages and our team will look into it.',
  },
  {
    id: 'listing-fees',
    category: 'selling',
    q: 'How much does it cost to sell?',
    a: `Listing is free. When your device sells we take a ${Math.round(FEES.sellerFeeRate * 100)}% selling fee from the sale price. See Fees & payouts for a worked example.`,
  },
  {
    id: 'photos',
    category: 'selling',
    q: 'What photos should I add?',
    a: 'Add the front (screen on), the back, each side, and close-ups of any damage. Clear photos in daylight sell faster and lead to fewer disputes.',
  },
  {
    id: 'battery-health',
    category: 'grading',
    q: 'How is battery health measured?',
    a: 'Sellers report the battery health shown in the phone’s settings (or a diagnostic app on Android). Phones that don’t power on show “Battery unknown”.',
  },
  {
    id: 'grade-wrong',
    category: 'grading',
    q: 'What if the grade is wrong?',
    a: 'If the device is in worse condition than its grade, don’t accept it. Open a dispute with photos and our team will step in. Sellers who repeatedly over-grade are removed.',
  },
  {
    id: 'payment-methods',
    category: 'escrow',
    q: 'How can I pay?',
    a: 'Payments are processed by Paystack. You can pay by card, bank transfer or USSD. ReDevice never sees or stores your card details.',
  },
  {
    id: 'buyer-fee',
    category: 'escrow',
    q: 'Is there a buyer fee?',
    a: 'A small buyer protection fee is added at checkout. It covers escrow and payment processing. You’ll see the exact amount before you pay.',
  },
  {
    id: 'delivery-time',
    category: 'shipping',
    q: 'How long does delivery take?',
    a: 'Standard delivery takes 3–5 business days and express takes 1–2. Sellers have 2 business days to ship after you pay, and every order is tracked.',
  },
  {
    id: 'pickup',
    category: 'shipping',
    q: 'Can I collect in person?',
    a: 'Yes, choose “Collect from seller” at checkout. Meet somewhere public, and only accept the device in the app once you’ve checked it. Your payment stays in escrow until you do.',
  },
  {
    id: 'not-received',
    category: 'disputes',
    q: 'My order hasn’t arrived. What do I do?',
    a: 'Check the tracking number on your order page first. If it hasn’t moved for 3 business days, open a dispute and choose “Not received”. You’ll get a full refund if the seller can’t show proof of delivery.',
  },
  {
    id: 'return-window',
    category: 'disputes',
    q: 'Can I return a device?',
    a: `If the device isn’t as described, open a dispute within ${INSPECTION_WINDOW} of delivery. Change-of-mind returns depend on the seller. See the Returns policy for details.`,
  },
  {
    id: 'dispute-time',
    category: 'disputes',
    q: 'How long do disputes take?',
    a: 'Most are settled between buyer and seller within 48 hours. If not, our resolution team reviews the evidence and decides, usually within 3 business days.',
  },
  {
    id: 'verify-email',
    category: 'account',
    q: 'Why do I need to verify my email?',
    a: 'We send order updates, payout notices and dispute messages by email. Verifying makes sure they reach you, and helps keep fake accounts off ReDevice.',
  },
  {
    id: 'delete-account',
    category: 'account',
    q: 'How do I delete my account?',
    a: 'Go to Account → Danger zone. You’ll need to finish or resolve any orders in progress first. Records of completed sales are kept as required by law.',
  },
]
