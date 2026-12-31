# Fulfilment platform

## Overview

An online shop runs its orders on this service: customers place and pay for orders, staff ship them, and the inventory follows
along. Release 3.2 went live on Friday. Since then support has been collecting complaints, and they don't all point to the
same place.

You are on call. Find out what is wrong, and fix it without breaking anything else.

Data is stored in SQLite. `npm start` creates `fulfilment.db` in this folder with one administrator, whose sign-in details are
in `.env.example`. Delete the file to start again. The payment and mail providers are simulated; the payment token
`declined` is refused.

## What already works

- Registering, signing in, and roles for customers, staff and administrators
- Managing products and stock
- The normal course of an order: place, pay, ship, deliver
- Lists with pages, and notifications

## Required changes

1. **Resolve the incidents** in the report below. One report can have several causes, and one cause can lead to several reports.
2. **Refunds.** Cancelling a paid order must refund it. This was planned for 3.2 and left out.
3. **Unread notifications.** `GET /api/notifications?unread=true` must return only unread ones. The filter was also left out.
4. **Check the rules.** Support has only seen part of the problems. The rules at the end of this file always apply.

## Incident report

> **INC-2291: Problems since release 3.2**
> Severity: high. Reported by: Support, Finance, Warehouse.

**Finance**

- Some orders were shipped although the bank had declined the card. In our system they are marked as paid.
- Coupon orders are a few rupees too cheap, but only some of them. Some coupon orders also have free shipping when they shouldn't.
- An invoice printed today shows other prices than the same invoice last week. The total didn't change.
- One order has a negative total.

**Warehouse**

- "Available" gets lower and lower compared to what is on the shelves. It happens after shipping, and also on days with many
  "not enough stock" errors.
- After a stock count, one product had fewer units than were promised to customers.

**Support**

- During Saturday's mail outage customers got "Internal server error" when ordering. They tried again and now have two or three
  orders. They also have no notification of any of them.
- A customer's order was cancelled, and the customer says it wasn't them. The history shows another customer's id.
- A customer sees "Page 1 of 212" but has four orders.
- Searching for a product inside a category shows products of other categories, and even products we no longer sell.
- A notification was marked as read before the customer had opened it.

**Security**

- A former employee was made a customer again on Friday, but could still change prices on Saturday. A colleague signed out on
  a shared computer, and the session still worked afterwards.

## API

Everything except registering and signing in needs `Authorization: Bearer <token>`. Errors look like
`{ "error": { "code": "INVALID_STATE", "message": "..." } }`.

| Method and path | Who | Body or query | Success |
|---|---|---|---|
| `POST /api/auth/register` | anyone | `{ "name", "email", "password" }` | `201`, user |
| `POST /api/auth/login` | anyone | `{ "email", "password" }` | `200`, `{ "token", "user" }` |
| `POST /api/auth/logout` | signed in | none | `204` |
| `GET /api/auth/me` | signed in | none | `200`, user |
| `PATCH /api/users/:id/role` | admin | `{ "role" }`: `customer`, `staff` or `admin` | `200`, user |
| `GET /api/products` | signed in | `search`, `category`, `page`, `limit`; staff also `includeInactive=true` | `200`, page |
| `GET /api/products/:id` | signed in | none | `200`, product |
| `POST /api/products` | staff | `{ "name", "description", "category", "price", "active" }` | `201`, product |
| `PATCH /api/products/:id` | staff | any of these fields | `200`, product |
| `GET /api/products/:id/inventory` | staff | none | `200`, inventory |
| `PUT /api/products/:id/inventory` | staff | `{ "onHand" }` | `200`, inventory |
| `POST /api/orders` | signed in | `{ "items": [{ "productId", "quantity" }], "coupon" }` | `201`, order |
| `GET /api/orders` | signed in | `status`, `page`, `limit` | `200`, page |
| `GET /api/orders/:id` | owner, staff | none | `200`, order |
| `GET /api/orders/:id/history` | owner, staff | none | `200`, `{ "data": [{ "status", "actorId", "at" }] }` |
| `POST /api/orders/:id/pay` | owner, staff | `{ "paymentToken" }` | `200`, order |
| `POST /api/orders/:id/cancel` | owner, staff | none | `200`, order |
| `POST /api/orders/:id/ship` | staff | none | `200`, order |
| `POST /api/orders/:id/deliver` | staff | none | `200`, order |
| `GET /api/notifications` | signed in | `unread=true` | `200`, `{ "data": [notification] }`, newest first |
| `POST /api/notifications/:id/read` | recipient | none | `200`, notification |

"Staff" includes administrators.

| Status | Codes |
|---|---|
| `400` | `BAD_REQUEST`: invalid input, an unknown coupon, or a product that is not for sale |
| `401` | `UNAUTHORIZED`: not signed in, or wrong email or password |
| `402` | `PAYMENT_DECLINED` |
| `403` | `FORBIDDEN`: not allowed, or the order belongs to somebody else |
| `404` | `NOT_FOUND`: also for a notification of somebody else |
| `409` | `INSUFFICIENT_STOCK`, `STOCK_RESERVED`, `INVALID_STATE`, `ORDER_BUSY`, or `CONFLICT` for a used email address |
| `502` | `PAYMENT_UNAVAILABLE`: the payment provider did not answer |

Order, page, inventory and notification:

```json
{
  "id": 1, "userId": 3, "status": "placed", "coupon": "WELCOME10",
  "subtotal": 20000, "discount": 2900, "shipping": 9900, "total": 27000,
  "createdAt": "2025-06-01T10:00:00.000Z",
  "items": [{ "productId": 2, "name": "Cable", "unitPrice": 2000, "quantity": 10 }]
}
```

```json
{ "data": [], "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
```

```json
{ "productId": 2, "onHand": 100, "reserved": 10, "available": 90 }
```

```json
{
  "id": 1, "userId": 3, "orderId": 1, "message": "We have received your order (order 1).", "email": "sent", "read": false,
  "createdAt": "2025-06-01T10:00:00.000Z"
}
```

## Business rules

**Prices.** All amounts are whole paise.

- A quantity is a whole number from 1 to 1000. If a product appears more than once in an order, the quantities are added and it
  becomes one item, in the position of the first.
- An item with 10 or more units gets 5% off. The discount is rounded to a whole paisa per item.
- A coupon takes its percentage off what is left after the bulk discounts, rounded once. `WELCOME10` is 10%, `STAFF25` is 25%.
- Shipping costs 9900. It is free when the goods cost at least 100000 after all discounts.
- An order keeps the names and prices from the moment it was placed.

**Inventory.** `available` is `onHand` minus `reserved`.

- Placing an order reserves its products: all of them, or none if one is not available.
- Cancelling releases them. Shipping takes them out of both `onHand` and `reserved`.
- A stock count can't be lower than what is reserved.

**Orders.** `placed` → `paid` → `shipped` → `delivered`. `placed` and `paid` orders can also become `cancelled`.

- An order is paid only when the provider approves the payment. If the payment is declined or the provider doesn't answer,
  nothing changes, and the customer can try again.
- Cancelling a paid order refunds it first. If the refund fails, the order stays paid.
- Paying, cancelling and shipping never overlap for the same order. While one of them is running, another gets `409`.
- The history has one entry for each status, with the user who caused it.

**Notifications.** Customers get one for every status of their orders, also when staff caused it. It is stored even if the mail can't
be sent; `email` is `sent` or `failed`. Notifications never influence the result of a request, and a failing event handler never
affects the publisher or other handlers.

**Access.** Customers see and change only their own orders and notifications, and never see inactive products. Role changes and signing out
take effect at once, also for sessions that are already open.

**Lists.** All filters apply together. `total` and `totalPages` describe the filtered list that this user may see. `page` and `limit` are whole
numbers from 1. The default limit is 20, and higher limits than 100 are treated as 100.

`createApp` accepts a `db`, `payments`, a `mailer`, a `clock` and `config`. The tests use them, so keep them working. Other modules in
`src/` are also used directly by tests, so keep their file names, exports and methods.

## Sample cases

[SAMPLE_CASES.md](SAMPLE_CASES.md) shows requests with their expected output. `npm run samples` runs them and shows the difference
between the expected and the received output.

## Running the project

Requires Node.js 20 or newer. Run these from this folder.

```bash
npm install
cp .env.example .env     # optional: only needed to change the port
npm start                # http://localhost:3010
```

```bash
npm test                 # everything
npm run samples          # the sample cases
npm run test:unit
npm run test:integration
npm run test:api
npx jest -t "part of a test name"
npm run lint
```

## What to submit

Suggested time: **90 minutes**.

- Resolve every bug report and complete every item under "Required changes". Some of the provided
  tests and sample cases fail today; all of them should pass when you are done.
- The tests and sample cases are examples, not the full specification. This document is the specification,
  and your work is assessed against all of it.
- You don't have to write tests. Leave the provided tests and `samples/` as they are.
- Keep what already works working, and keep the documented endpoints, status codes and the exports
  that the existing tests use.
- Leave your finished work in this folder. No build step or packaging is needed.
