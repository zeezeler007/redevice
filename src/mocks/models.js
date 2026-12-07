// JSDoc typedefs for the objects the screens work with (camelCase, app vocabulary).
// The API's own format (snake_case, backend status names) is in docs/api-contract.md;
// src/services/wire/*.js converts between the two.
// Money is always a whole number of Naira (no kobo) — see CURRENCY in src/config/currency.js.

/**
 * @typedef {Object} PayoutAccount
 * @property {string} bankName
 * @property {string} accountName
 * @property {string} last4            Only the last 4 digits are ever returned
 */

/**
 * @typedef {Object} NotificationPrefs
 * @property {boolean} orderUpdates
 * @property {boolean} messages
 * @property {boolean} priceDrops
 * @property {boolean} auctionAlerts
 * @property {boolean} marketing
 */

/**
 * @typedef {Object} User                    The signed-in user (GET /auth/me)
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {string} phone
 * @property {string} avatarUrl               '' when not set
 * @property {string} location
 * @property {boolean} emailVerified
 * @property {number|null} rating             Average seller rating 1–5, null if no sales
 * @property {number} salesCount
 * @property {string} memberSince             ISO date
 * @property {PayoutAccount|null} payoutAccount
 * @property {NotificationPrefs} notificationPrefs
 */

/**
 * @typedef {Object} PublicUser              Another user, as shown on listings and orders
 * @property {string} id
 * @property {string} name
 * @property {string} avatarUrl
 * @property {string} location
 * @property {number|null} rating
 * @property {number} salesCount
 * @property {string} memberSince
 */

/**
 * @typedef {'A'|'B'|'C'|'D'|'PARTS'} Grade
 * @typedef {'unlocked'|'locked'|'carrier'} NetworkLock
 * @typedef {'draft'|'active'|'paused'|'sold'|'ended'} ListingStatus
 */

/**
 * @typedef {Object} ImeiCheck
 * @property {'clean'|'blacklisted'|'pending'} status
 * @property {string|null} checkedAt          ISO date
 */

/**
 * @typedef {Object} Auction
 * @property {number} startPrice
 * @property {number} currentBid              0 when there are no bids yet
 * @property {number} bidCount
 * @property {string} endsAt                  ISO date
 * @property {string|null} highBidderId
 */

/**
 * @typedef {Object} Listing
 * @property {string} id
 * @property {string} sellerId
 * @property {PublicUser} seller              Embedded for convenience
 * @property {string} title
 * @property {'phone'|'tablet'|'laptop'} deviceType
 * @property {string|null} ram               e.g. '16GB' (tablets and laptops)
 * @property {string} brand                   Brand slug, e.g. 'apple'
 * @property {string} model
 * @property {string} storage                 e.g. '256GB'
 * @property {string} colour
 * @property {Grade} grade
 * @property {number|null} batteryHealth      Percent, null when unknown (e.g. doesn't power on)
 * @property {NetworkLock} networkLock
 * @property {string} imei                    Masked, e.g. '35•••••••••4821'
 * @property {ImeiCheck} imeiCheck
 * @property {string[]} faults
 * @property {string} description
 * @property {string[]} photos                URLs; the first is the cover
 * @property {'buy_now'|'auction'} type
 * @property {number} price                   Buy-now price; for auctions mirrors the current bid (or start price)
 * @property {Auction|null} auction
 * @property {ListingStatus} status
 * @property {number} views
 * @property {number} saves
 * @property {string} createdAt
 * @property {boolean} saved                  Whether the viewer has saved it
 * @property {boolean} isOwner                Whether the viewer is the seller
 */

/**
 * @typedef {'pending'|'paid'|'shipped'|'delivered'|'accepted'|'completed'|'disputed'|'cancelled'|'refunded'} OrderStatus
 */

/**
 * @typedef {Object} Address
 * @property {string} [id]
 * @property {string} [label]
 * @property {string} fullName
 * @property {string} phone
 * @property {string} line1
 * @property {string} [line2]
 * @property {string} city
 * @property {string} state
 */

/**
 * @typedef {Object} ListingSnapshot          Copy of the listing taken when the order was placed
 * @property {string} title
 * @property {string} brand
 * @property {string} model
 * @property {string} storage
 * @property {string} colour
 * @property {Grade} grade
 * @property {string} photo
 */

/**
 * @typedef {Object} Order
 * @property {string} id                      e.g. 'RD-7K2Q9A'
 * @property {string} listingId
 * @property {ListingSnapshot} listing
 * @property {string} buyerId
 * @property {string} sellerId
 * @property {PublicUser} buyer
 * @property {PublicUser} seller
 * @property {'buyer'|'seller'} role          The viewer's side of the order
 * @property {number} amount                  Item price
 * @property {number} fees                    Buyer protection fee
 * @property {number} sellerFee               Deducted from the seller's payout on release
 * @property {number} deliveryFee
 * @property {number} total                   amount + fees + deliveryFee
 * @property {string} deliveryMethod          'standard' | 'express' | 'pickup'
 * @property {Address} deliveryAddress
 * @property {string|null} trackingNumber
 * @property {string|null} carrier
 * @property {string|null} paymentReference
 * @property {string|null} inspectionExpiresAt  Delivery + 24h; auto-accepted after this
 * @property {string|null} disputeId
 * @property {OrderStatus} status
 * @property {{ status: string, at: string, note?: string }[]} timeline
 * @property {string} createdAt
 */

/**
 * @typedef {Object} Transaction
 * @property {string} id
 * @property {string} userId
 * @property {'sale'|'purchase'|'payout'|'fee'|'refund'} type
 * @property {string} reference               e.g. 'TXN-8F3K2Q1M'
 * @property {string} description
 * @property {number} amount                  Always positive; see direction
 * @property {'in'|'out'} direction
 * @property {'pending'|'completed'|'failed'} status
 * @property {string} createdAt
 * @property {string} [orderId]
 */

/**
 * @typedef {Object} DisputeMessage
 * @property {string} id
 * @property {string} authorId
 * @property {'buyer'|'seller'|'admin'} role
 * @property {string} authorName
 * @property {string} body
 * @property {string[]} attachments           URLs
 * @property {string} at
 */

/**
 * @typedef {Object} Dispute
 * @property {string} id                      e.g. 'DSP-4821'
 * @property {string} orderId
 * @property {{ id: string, listing: ListingSnapshot, total: number, status: OrderStatus }} order
 * @property {string} openedBy                User id
 * @property {'not_as_described'|'not_received'|'damaged_in_transit'|'wrong_item'|'other'} reason
 * @property {string} description
 * @property {'refund'|'return'|'partial_refund'} desiredOutcome
 * @property {string[]} evidence              URLs
 * @property {'open'|'under_review'|'resolved'|'closed'} status
 * @property {DisputeMessage[]} messages
 * @property {{ status: string, at: string }[]} timeline
 * @property {{ outcome: 'refund'|'release'|'partial_refund', amount: number, note: string, at: string }|null} resolution
 * @property {'buyer'|'seller'} role          The viewer's side
 * @property {string} createdAt
 */

/**
 * @typedef {Object} ConversationMessage
 * @property {string} id
 * @property {string|null} senderId           null for system messages
 * @property {'buyer'|'seller'|'system'} role
 * @property {string} body                    Already masked when `masked` is true
 * @property {string[]} attachments           URLs
 * @property {boolean} masked                 Contact details were hidden (sent before payment)
 * @property {string} at
 */

/**
 * @typedef {Object} Conversation            One per listing per buyer; becomes the order chat after payment
 * @property {string} id
 * @property {{ id: string, title: string, photo: string, price: number, grade: string, status: string }|null} listing
 * @property {string|null} orderId
 * @property {{ id: string, status: OrderStatus }|null} order
 * @property {'buyer'|'seller'} role          The viewer's side
 * @property {PublicUser} other               The other person
 * @property {boolean} contactShared          True once the linked order is paid
 * @property {{ byMe: boolean, byThem: boolean }} blocked
 * @property {number} unreadCount
 * @property {{ body: string, senderId: string|null, role: string, at: string, attachments: number }|null} lastMessage
 * @property {ConversationMessage[]} [messages]  Only on single-conversation responses
 * @property {string} createdAt
 * @property {string} updatedAt               Last activity
 */

/**
 * @typedef {Object} Paginated
 * @property {any[]} items
 * @property {number} total
 * @property {number} page
 * @property {number} pageSize
 * @property {number} pageCount
 */

export {}
