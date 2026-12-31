# Sample cases

Each case starts with a freshly started service. Run them all, or one by its number:

```bash
npm run samples
npm run samples -- 3
```

A response can contain more fields than shown here. Names in angle brackets are values from an earlier response.

## 1. A simple order

One lamp costs 50000. Shipping costs 9900, because the goods cost less than 100000.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Lamp", "category": "home", "price": 50000 }
```

**Expected output**

```http
201
```

`<lamp>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<lamp>/inventory
Authorization: Bearer <admin>

{ "onHand": 20 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/auth/register

{ "name": "Asha", "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/auth/login

{ "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<asha>` is the `token` of this response.

**Step 6. Input**

```http
POST /api/orders
Authorization: Bearer <asha>

{ "items": [{ "productId": "{{lamp } }", "quantity": 1 }] }
```

**Expected output**

```http
201

{ "status": "placed", "subtotal": 50000, "discount": 0, "shipping": 9900, "total": 59900 }
```

## 2. Discounts and shipping

10 cables get 5% off: 20000 − 1000. The coupon takes 10% of the remaining 19000. Shipping is added.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Cable", "category": "home", "price": 2000 }
```

**Expected output**

```http
201
```

`<cable>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<cable>/inventory
Authorization: Bearer <admin>

{ "onHand": 50 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/auth/register

{ "name": "Asha", "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/auth/login

{ "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<asha>` is the `token` of this response.

**Step 6. Input**

```http
POST /api/orders
Authorization: Bearer <asha>

{ "items": [{ "productId": "{{cable } }", "quantity": 10 }], "coupon": "WELCOME10" }
```

**Expected output**

```http
201

{ "subtotal": 20000, "discount": 2900, "shipping": 9900, "total": 27000, "status": "placed" }
```

## 3. A refused order reserves nothing

There is only one chair, so no lamp may stay reserved.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Lamp", "category": "home", "price": 50000 }
```

**Expected output**

```http
201
```

`<lamp>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<lamp>/inventory
Authorization: Bearer <admin>

{ "onHand": 20 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Chair", "category": "home", "price": 120000 }
```

**Expected output**

```http
201
```

`<chair>` is the `id` of this response.

**Step 5. Input**

```http
PUT /api/products/<chair>/inventory
Authorization: Bearer <admin>

{ "onHand": 1 }
```

**Expected output**

```http
200
```

**Step 6. Input**

```http
POST /api/auth/register

{ "name": "Asha", "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 7. Input**

```http
POST /api/auth/login

{ "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<asha>` is the `token` of this response.

**Step 8. Input**

```http
POST /api/orders
Authorization: Bearer <asha>

{ "items": [{ "productId": "{{lamp } }", "quantity": 2 },{ "productId": "{{chair } }", "quantity": 2 }] }
```

**Expected output**

```http
409

{ "error": { "code": "INSUFFICIENT_STOCK" } }
```

**Step 9. Input**

```http
GET /api/products/<lamp>/inventory
Authorization: Bearer <admin>
```

**Expected output**

```http
200

{ "onHand": 20, "reserved": 0, "available": 20 }
```

## 4. A declined card

The simulated provider declines this token. The order stays unpaid.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Lamp", "category": "home", "price": 50000 }
```

**Expected output**

```http
201
```

`<lamp>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<lamp>/inventory
Authorization: Bearer <admin>

{ "onHand": 20 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/auth/register

{ "name": "Asha", "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/auth/login

{ "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<asha>` is the `token` of this response.

**Step 6. Input**

```http
POST /api/orders
Authorization: Bearer <asha>

{ "items": [{ "productId": "{{lamp } }", "quantity": 1 }] }
```

**Expected output**

```http
201
```

`<order>` is the `id` of this response.

**Step 7. Input**

```http
POST /api/orders/<order>/pay
Authorization: Bearer <asha>

{ "paymentToken": "declined" }
```

**Expected output**

```http
402

{ "error": { "code": "PAYMENT_DECLINED" } }
```

**Step 8. Input**

```http
GET /api/orders/<order>
Authorization: Bearer <asha>
```

**Expected output**

```http
200

{ "status": "placed" }
```

## 5. Somebody else's order

Ravi may not cancel it.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Lamp", "category": "home", "price": 50000 }
```

**Expected output**

```http
201
```

`<lamp>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<lamp>/inventory
Authorization: Bearer <admin>

{ "onHand": 20 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/auth/register

{ "name": "Asha", "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/auth/login

{ "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<asha>` is the `token` of this response.

**Step 6. Input**

```http
POST /api/auth/register

{ "name": "Ravi", "email": "ravi@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 7. Input**

```http
POST /api/auth/login

{ "email": "ravi@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<ravi>` is the `token` of this response.

**Step 8. Input**

```http
POST /api/orders
Authorization: Bearer <asha>

{ "items": [{ "productId": "{{lamp } }", "quantity": 1 }] }
```

**Expected output**

```http
201
```

`<order>` is the `id` of this response.

**Step 9. Input**

```http
POST /api/orders/<order>/cancel
Authorization: Bearer <ravi>
```

**Expected output**

```http
403

{ "error": { "code": "FORBIDDEN" } }
```

## 6. From order to delivery

After shipping, the lamps are no longer on hand and no longer reserved.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Lamp", "category": "home", "price": 50000 }
```

**Expected output**

```http
201
```

`<lamp>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<lamp>/inventory
Authorization: Bearer <admin>

{ "onHand": 20 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/auth/register

{ "name": "Asha", "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/auth/login

{ "email": "asha@example.com", "password": "long-enough" }
```

**Expected output**

```http
200
```

`<asha>` is the `token` of this response.

**Step 6. Input**

```http
POST /api/orders
Authorization: Bearer <asha>

{ "items": [{ "productId": "{{lamp } }", "quantity": 2 }] }
```

**Expected output**

```http
201

{ "shipping": 0, "total": 100000 }
```

`<order>` is the `id` of this response.

**Step 7. Input**

```http
POST /api/orders/<order>/pay
Authorization: Bearer <asha>

{ "paymentToken": "card" }
```

**Expected output**

```http
200

{ "status": "paid" }
```

**Step 8. Input**

```http
POST /api/orders/<order>/ship
Authorization: Bearer <admin>
```

**Expected output**

```http
200

{ "status": "shipped" }
```

**Step 9. Input**

```http
GET /api/products/<lamp>/inventory
Authorization: Bearer <admin>
```

**Expected output**

```http
200

{ "onHand": 18, "reserved": 0, "available": 18 }
```

## 7. Search inside a category

Both products match "lamp", but only one is in the category.

**Step 1. Input**

```http
POST /api/auth/login

{ "email": "admin@example.com", "password": "admin-password" }
```

**Expected output**

```http
200
```

`<admin>` is the `token` of this response.

**Step 2. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Desk lamp", "category": "lighting", "price": 50000 }
```

**Expected output**

```http
201
```

`<a>` is the `id` of this response.

**Step 3. Input**

```http
PUT /api/products/<a>/inventory
Authorization: Bearer <admin>

{ "onHand": 5 }
```

**Expected output**

```http
200
```

**Step 4. Input**

```http
POST /api/products
Authorization: Bearer <admin>

{ "name": "Lamp cable", "category": "parts", "price": 2000 }
```

**Expected output**

```http
201
```

`<b>` is the `id` of this response.

**Step 5. Input**

```http
PUT /api/products/<b>/inventory
Authorization: Bearer <admin>

{ "onHand": 5 }
```

**Expected output**

```http
200
```

**Step 6. Input**

```http
GET /api/products?search=lamp&category=parts
Authorization: Bearer <admin>
```

**Expected output**

```http
200

{ "data": [{ "name": "Lamp cable" }], "pagination": { "total": 1 } }
```
