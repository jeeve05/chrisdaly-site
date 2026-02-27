# Setup

## Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)
- Hugo Extended (`brew install hugo`)
- Stripe account (https://dashboard.stripe.com)

## Environment Variables

Copy `.env.example` to `.env` and fill in your Stripe keys:

```
cp .env.example .env
```

| Variable | Description |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key (starts with `sk_test_` or `sk_live_`) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (starts with `pk_test_` or `pk_live_`) |
| `PORT` | Server port (default: `3000`) |
| `ORIGIN` | Full origin URL for redirect URLs (default: `http://localhost:3000`) |

Get your keys from https://dashboard.stripe.com/apikeys

## Install Dependencies

```
pnpm install
```

## Local Development

### Frontend only (no payment testing)

```
pnpm run server
```

Runs Hugo + Vite on http://localhost:1313. The purchase buttons will not work in this mode since the Stripe API server is not running.

### Full stack (with Stripe checkout)

```
pnpm run build
pnpm run stripe-server
```

Builds the static site then starts the Express server on http://localhost:3000. Purchase buttons will redirect to Stripe checkout.

## Testing Payments

Use Stripe test card numbers:
- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- Any future expiry date, any CVC, any postcode

## Production Deployment

1. Set `ORIGIN` to your production URL
2. Replace test keys with live keys (`sk_live_`, `pk_live_`)
3. Build and start:

```
pnpm run build
node server.js
```
