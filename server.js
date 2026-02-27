import 'dotenv/config'
import express from 'express'
import Stripe from 'stripe'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
let stripe = null
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
} else {
  console.warn('STRIPE_SECRET_KEY not set — checkout disabled')
}

const PORT = process.env.PORT || 3000
const ORIGIN = process.env.ORIGIN || `http://localhost:${PORT}`

const PRINT_PRICE = 5000 // £50 in pence
const CURRENCY = 'gbp'

app.use(express.json())
app.use(express.static(path.join(__dirname, 'exampleSite', 'public')))

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const { imageId, imageName } = req.body

    if (!imageId) {
      return res.status(400).json({ error: 'imageId is required' })
    }

    if (!stripe) {
      return res.status(503).json({ error: 'Payments not configured' })
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: CURRENCY,
            product_data: {
              name: `Print #${imageId}`,
              description: `Fine art photography print — ${imageName || imageId}`,
            },
            unit_amount: PRINT_PRICE,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${ORIGIN}/success/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${ORIGIN}/cancel/`,
    })

    res.json({ url: session.url })
  } catch (err) {
    console.error('Stripe error:', err.message)
    res.status(500).json({ error: 'Failed to create checkout session' })
  }
})

app.listen(PORT, () => {
  console.log(`Server running on ${ORIGIN}`)
})
