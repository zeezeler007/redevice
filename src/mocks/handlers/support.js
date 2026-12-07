import { SUPPORT_TOPICS } from '@/config/support'
import { code, fail, isEmail, now } from '../helpers'

export default [
  {
    method: 'POST',
    path: '/support/tickets',
    handler: ({ body, db, user }) => {
      const errors = {}
      if (!String(body.name || '').trim()) errors.name = 'Enter your name.'
      if (!isEmail(body.email)) errors.email = 'Enter a valid email address.'
      if (!SUPPORT_TOPICS.includes(body.topic)) errors.topic = 'Choose a topic.'
      if (body.orderId !== undefined && !Number.isInteger(Number(body.orderId))) errors.orderId = 'Order numbers look like RD-00012.'
      if (String(body.message || '').trim().length < 10) errors.message = 'Tell us a bit more (at least 10 characters).'
      if (Object.keys(errors).length) fail(422, 'Please check the highlighted fields.', errors)
      const ticket = {
        ticketNumber: `SUP-${code(6)}`,
        name: body.name,
        email: body.email,
        topic: body.topic,
        orderId: body.orderId || null,
        message: body.message,
        attachment: body.attachment || null,
        userId: user?.id || null,
        createdAt: now(),
      }
      db.tickets.push(ticket)
      return { ticketNumber: ticket.ticketNumber, createdAt: ticket.createdAt, expectedResponse: 'within 24 hours' }
    },
  },
]
