# 🎓 CampusConnect

A student-only marketplace where college students can **buy, sell, exchange or give away** items such as textbooks, calculators, lab coats and hostel essentials, all in one place on campus.

## The problem

Students graduate or change semesters and throw away useful items, while juniors buy the same things new at full price. Today this trading happens in WhatsApp groups, where listings get buried within hours. CampusConnect gives campus trading one searchable, organised place.

## Features

- **Authentication:** register and log in using JWT; passwords are hashed with bcrypt
- **Listings:** create, edit and delete items (sell / exchange / free) with category, condition, price and an image link
- **Live search and filters:** results update as you type (debounced); filter by category, type and price range; sort by newest or price
- **Requests:** request to buy or exchange with a message. The seller accepts or rejects. Accepting marks the item as sold and automatically rejects the other pending requests
- **Wishlist:** save items, with instant (optimistic) UI updates
- **Dashboard:** my listings, requests received, requests sent, wishlist and summary stats
- **Admin role:** admins can delete any listing
- **UX:** toast notifications, confirmation modals, skeleton loaders, a live preview on the sell form, auto-refresh when returning to the tab, automatic logout when the token expires, and a responsive layout

## Technologies used

| Layer | Technology |
|---|---|
| Frontend | React (Vite), React Router, Axios, plain CSS |
| Backend | Node.js, Express |
| Database | MongoDB Atlas with Mongoose |
| Authentication | JWT, bcryptjs |
| Validation | express-validator (server) and form checks (client) |

## Application architecture

```
campusconnect/
├── client/                  React app (Vite)
│   └── src/
│       ├── components/      Navbar, ProductCard, ConfirmModal, Footer, ...
│       ├── context/         Auth, Wishlist and Toast state
│       ├── pages/           Home, Login, Register, ProductDetails, ProductForm, Dashboard
│       ├── api.js           Axios instance with token interceptor
│       └── utils.js         Shared constants and helpers
└── server/                  Express API
    ├── config/              MongoDB connection
    ├── models/              User, Product, Request
    ├── controllers/         Business logic
    ├── routes/              URL to controller mapping
    ├── middleware/          auth (protect, adminOnly), validate, errorHandler
    ├── utils/               asyncHandler
    └── server.js            App entry point
```

**Request flow:** React page → Axios (adds the JWT) → Express route → `protect` middleware → validation → controller → Mongoose model → MongoDB → JSON response. Errors go through a central error handler.

### Data models

- **User:** name, email, hashed password, college, role (student/admin), wishlist
- **Product:** title, description, category, type, condition, price, imageUrl, seller, status (available/sold)
- **Request:** product, requester, seller, message, status (pending/accepted/rejected). A unique index on (product, requester) prevents duplicate requests.

### API endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | – | Create account |
| POST | /api/auth/login | – | Log in, returns token |
| GET | /api/auth/me | Yes | Current user |
| GET | /api/products | – | List, with search, category, type, minPrice, maxPrice, sort |
| GET | /api/products/mine | Yes | My listings |
| GET | /api/products/:id | – | One product |
| POST | /api/products | Yes | Create listing |
| PUT | /api/products/:id | Owner/admin | Update listing |
| DELETE | /api/products/:id | Owner/admin | Delete listing |
| POST | /api/requests | Yes | Send a request |
| GET | /api/requests/sent | Yes | Requests I sent |
| GET | /api/requests/received | Yes | Requests for my items |
| PUT | /api/requests/:id | Seller | Accept or reject |
| GET | /api/wishlist | Yes | My wishlist |
| POST / DELETE | /api/wishlist/:productId | Yes | Add / remove item |

Error codes used: 400 validation or invalid ID, 401 not authenticated, 403 forbidden, 404 not found, 409 duplicate.

## Setup and installation

**Prerequisites:** Node.js 18+, Git, and a free MongoDB Atlas cluster.

```bash
git clone https://github.com/YOUR-USERNAME/campusconnect.git
cd campusconnect
```

**1. Backend**

```bash
cd server
npm install
```

Create `server/.env` (copy from `server/.env.example`) and fill in:

```
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=any_long_random_string
CLIENT_URL=http://localhost:5173
```

In Atlas, make sure your IP address is allowed under **Network Access**.

**2. Frontend**

```bash
cd ../client
npm install
```

Create `client/.env` (copy from `client/.env.example`):

```
VITE_API_URL=http://localhost:5000/api
```

## Running the application

Open two terminals.

```bash
# Terminal 1: backend
cd server
npm run dev        # http://localhost:5000

# Terminal 2: frontend
cd client
npm run dev        # http://localhost:5173
```

Open http://localhost:5173 in your browser.

To create an admin, change a user's `role` to `admin` in MongoDB Atlas (Browse Collections → users), then refresh the app.

## Screenshots

**Home page**

![Home page](docs/screenshots/home.png)

**Live search and filters**

![Search and filters](docs/screenshots/search.png)

**Product details**

![Product details](docs/screenshots/details.png)

<!-- Optional: uncomment these lines if you add the images
**Error handling**

![Error handling](docs/screenshots/error.png)

**Database (MongoDB Atlas)**

![Database](docs/screenshots/database.png)
-->

## Testing

Testing was done manually in the browser and in Thunder Client. **Replace each "Result" with ✅ only for the checks you have really run.**

| Workflow | Expected | Result |
|---|---|---|
| Register, login, logout | Works, token stored | [ ] |
| Register with an existing email | 409 | [ ] |
| Register with a short password | 400 | [ ] |
| Login with a wrong password | 401 | [ ] |
| Protected route without a token | 401 | [ ] |
| GET /api/products/123 (invalid ID) | 400 "Invalid ID format" | [ ] |
| Create, edit and delete a listing | Saved in the database | [ ] |
| Search, filter and sort | List updates live | [ ] |
| Request, then accept | Item marked sold, other requests rejected | [ ] |
| Duplicate request | Blocked with an error message | [ ] |
| Wishlist add and remove | Updates instantly | [ ] |
| Open /dashboard while logged out | Redirected to login | [ ] |

### Bugs found and fixed during development

- **Empty route and controller files** caused `does not provide an export named 'default'` errors at startup. I filled in every file and confirmed the server starts.
- **`MongoDB connection error: bad auth`**: the password in `MONGO_URI` was wrong. I reset the database user password in Atlas and corrected `.env`.
- **"Network Error" on the home page**: the backend wasn't running. The client and the server need to run in two terminals at once.
- **"Found another Vite dev process"**: the client was already running. I stopped the old process instead of starting a second copy.
- [Add any bugs you found during your own browser testing.]

## Known limitations

- Images are links only, with no file upload
- No chat or notifications. After acceptance, the buyer and seller see each other's email to arrange the hand-over
- No pagination, so all items load at once
- The admin role must be set manually in the database
- No college-email verification, so "student-only" isn't enforced
- Auto-refresh uses polling and tab focus, not WebSockets
- No automated test suite; testing was manual

## AI development experience: Code0

[PASTE YOUR CODE0 SECTION HERE. See the two options below the README.]

## Author

Rohivarshini S