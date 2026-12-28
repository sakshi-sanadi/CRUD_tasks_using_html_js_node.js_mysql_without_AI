# Full-Stack User CRUD Application

This project is a browser-based CRUD application built with HTML, CSS, JavaScript, Node.js, Express and MySQL. It allows users to create, retrieve, update and delete user records through a single-page interface.

## 1. Technology and architecture

| Layer | Files / technology | Responsibility |
|---|---|---|
| Frontend | `index.html`, `styles.css`, `script.js` | Capture input, validate, switch views, call APIs and render responses |
| Backend | `server.js`, Node.js, Express | Receive requests, validate input, run business rules and database operations |
| Database | MySQL | Persist users in a `users` table |
| Configuration | `.env`, `dotenv` | Store environment-specific database and server settings |

The browser sends HTTP requests to the Express server. Express serves both the frontend files and `/api/users` routes.

```text
Browser (HTML/CSS/JavaScript)
        |
        | HTTP/JSON requests
        v
Node.js + Express server.js
        |
        | mysql2 queries
        v
MySQL database "crud task"
```

## 2. How the application runs

### Prerequisites

- Node.js 18 or later
- npm
- MySQL or MariaDB

### Installation

```powershell
cd C:\Users\a2z\CRUD_tasks_using_html_js_node.js_mysql_without_AI
npm install
```

Create `.env` from `.env.example` and set the local database values:

```env
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=root
DB_PASSWORD=
DB_NAME=crud task
PORT=3000
```

Start MySQL/MariaDB, then run:

```powershell
npm start
```

The application is available at:

```text
http://localhost:3000
```

This project uses HTTP, not HTTPS, for local development. `http://` identifies the protocol, `localhost` is the local host name, and `3000` is the TCP port assigned by Express. `PORT` can be changed in `.env`, for example `PORT=3001`.

`npm start` executes:

```json
"start": "node server.js"
```

When `server.js` starts, it:

1. Loads `.env` with `dotenv`.
2. Creates or verifies the configured database.
3. Creates or verifies the `users` table.
4. Starts Express on the configured port.

Relevant code:

```javascript
require("dotenv").config();

const port = Number(process.env.PORT || 3000);
initializeDatabase()
    .then(() => app.listen(port, () =>
        console.log(`Server running at http://localhost:${port}`)))
    .catch(error => {
        console.error("Database initialization failed:", error);
        process.exitCode = 1;
    });
```

Stop the server with `Ctrl+C` in its terminal.

## 3. Frontend data capture

`index.html` contains the Create and Update forms. Form controls have `name` attributes that `FormData` uses as keys.

```html
<form id="createForm" novalidate>
    <input name="firstName" autocomplete="given-name" required>
    <input name="lastName" autocomplete="family-name" required>
    <input name="email" type="email" autocomplete="email" required>
    <input name="password" type="password" autocomplete="new-password" required>
</form>
```

On submit, JavaScript prevents the browser's normal form submission and creates an object:

```javascript
const data = Object.fromEntries(new FormData(form));
data.firstName = data.firstName?.trim() || "";
data.lastName = data.lastName?.trim() || "";
data.email = data.email?.trim().toLowerCase() || "";
```

The email normalization in the actual implementation is `data.email?.trim().toLowerCase() || ""`. For the update request, a blank password is deleted so that the backend keeps the existing password:

```javascript
const data = validateClient(event.currentTarget);
if (!data.password) delete data.password;
```

The code uses:

- `event.preventDefault()` to stop normal page submission
- `FormData(form)` to collect named controls
- `Object.fromEntries(...)` to convert entries into an object
- `trim()` to remove surrounding whitespace
- `toLowerCase()` for consistent email storage/comparison

## 4. Frontend validation

Frontend validation is in `validateClient(form)` in `script.js`. It uses regular expressions and conditions to detect invalid values.

```javascript
const errors = {};

if (!/^[A-Za-z][A-Za-z '-]{1,49}$/.test(data.firstName))
    errors.firstName = "Invalid first name.";
if (!/^[A-Za-z][A-Za-z '-]{1,49}$/.test(data.lastName))
    errors.lastName = "Invalid last name.";
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email))
    errors.email = "Invalid email.";
```

Password rules differ for create and update:

- Create: password is required and must contain 8–64 characters, at least one letter and one number.
- Update: password is optional; a non-empty replacement must meet the same rule.

```javascript
if (form.id === "createForm" &&
    !/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(data.password))
    errors.password = "Use 8-64 characters with a letter and number.";

if (form.id === "updateForm" && data.password &&
    !/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(data.password))
    errors.password = "Use 8-64 characters with a letter and number.";
```

If any error exists, invalid inputs receive a CSS class and the first error is shown:

```javascript
form.querySelectorAll("input").forEach(input =>
    input.classList.toggle("invalid", Boolean(errors[input.name])));

if (Object.keys(errors).length)
    throw new Error(Object.values(errors)[0]);
```

Frontend validation improves the user experience but is not a security boundary. The backend repeats validation.

## 5. Frontend/backend API interaction

`script.js` declares `const API = "/api/users"` and uses `fetch`.

```javascript
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const body = await response.json().catch(() =>
        ({ success: false, message: "Invalid server response." }));

    if (!response.ok || body.success === false) {
        const error = new Error(body.message || "Request failed.");
        error.errors = body.errors || {};
        throw error;
    }
    return body;
}
```

### API endpoints

| Operation | Frontend request | Backend route | Database action |
|---|---|---|---|
| Create | `POST /api/users` | `app.post(...)` | `INSERT` |
| Retrieve all | `GET /api/users` | `app.get(...)` | `SELECT ... ORDER BY` |
| Retrieve one | `GET /api/users/:id` | `app.get(...)` | `SELECT ... WHERE id = ?` |
| Update | `PUT /api/users/:id` | `app.put(...)` | `UPDATE ... WHERE id = ?` |
| Delete | `DELETE /api/users/:id` | `app.delete(...)` | `DELETE ... WHERE id = ?` |

Create example:

```javascript
const result = await apiRequest(API, {
    method: "POST",
    body: JSON.stringify(data)
});
```

Backend equivalent:

```javascript
app.post("/api/users", async (req, res) => {
    const { value, errors } = validateUser(req.body, true);
    if (Object.keys(errors).length)
        return res.status(422).json({
            success: false,
            message: "Please correct the highlighted fields.",
            errors
        });

    // database insert...
});
```

JSON travels in the HTTP request body for create/update. Express's `express.json({ limit: "100kb" })` middleware parses it into `req.body`.

## 6. Backend validation

The backend has independent validation in `validateUser(body, requirePassword)`. It reads strings, trims values, lowercases email and builds an `errors` object.

```javascript
const firstName =
    typeof body.firstName === "string" ? body.firstName.trim() : "";
const email =
    typeof (body.email ?? body.emailId) === "string"
        ? (body.email ?? body.emailId).trim().toLowerCase()
        : "";
```

The `??` operator chooses `emailId` only when `email` is `null` or `undefined`. If backend validation errors exist, Express returns `422 Unprocessable Entity`. The frontend catches the thrown error and displays the message.

## 7. Conditions and loops

Conditions control validation and API/database outcomes:

```javascript
if (!rows.length)
    return res.status(404).json({
        success: false,
        message: "User not found."
    });
```

Other examples include duplicate email handling (`ER_DUP_ENTRY`), invalid ID checks and optional update passwords.

The frontend uses loops in several places:

```javascript
["updateUserSelect", "deleteUserSelect"].forEach(id => {
    // populate both dropdowns
});

form.querySelectorAll("input").forEach(input => {
    input.classList.toggle("invalid", Boolean(errors[input.name]));
});
```

Rendering uses `map()` and `join()`:

```javascript
table.innerHTML = state.users.map(user => `
    <tr>
        <td>${user.id}</td>
        <td>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</td>
        <td>${escapeHtml(user.email)}</td>
    </tr>
`).join("");
```

This is not a traditional `for` loop but is a loop-like array transformation. `forEach` and `map` are array iteration methods. Backend code also uses `Object.keys(errors).length` and array destructuring such as `const [rows] = await db.query(...)`.

## 8. Frontend rendering and escaping

Retrieved users are stored in `state.users`, and `sessionStorage` is also used:

```javascript
state.users = result.data;
sessionStorage.setItem("users", JSON.stringify(state.users));
renderUsers();
```

Dynamic text is escaped before insertion into HTML:

```javascript
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;",
           '"': "&quot;", "'": "&#39;" }[character]));
}
```

## 9. Database and password handling

The database table stores a hashed password, not the plaintext password:

```javascript
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${derived}`;
}
```

Create and update SQL use `?` placeholders. This parameterization prevents supplied values from being interpreted as SQL syntax.

## 10. Important `package.json` information

`package.json` is the npm project manifest. It identifies the package, scripts and dependencies.

```json
{
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.6",
    "dotenv": "^18.0.10",
    "express": "^5.3.0",
    "mysql2": "^3.27.0"
  }
}
```

- `npm start` runs the `start` script.
- `express` creates the HTTP server, routing and static-file middleware.
- `mysql2` connects to MySQL and supports promise-based operations.
- `cors` adds Cross-Origin Resource Sharing headers (the app is mainly same-origin, so this is also useful for permitted cross-origin/API consumers).
- `dotenv` loads `.env` variables into `process.env`.
- `package-lock.json` records the resolved dependency graph for reproducible installs.
- `npm install` reads/uses the manifest and lock file.
- Built-in Node modules (`crypto`, `path`) do not need npm packages.

## 11. HTTP status and error handling

| Status | Meaning in this app |
|---|---|
| `201` | User created |
| `400` | Invalid user ID |
| `404` | User not found |
| `409` | Email duplicate |
| `422` | Frontend/backend validation failed |
| `500` | Server or database failure |

## 12. Manual test procedure

1. Start MySQL and `npm start`.
2. Open `http://localhost:3000`.
3. Create a user.
4. Open Retrieve and confirm the row.
5. Open Update, select it and change fields or password.
6. Open Delete, select it and confirm.

## 13. Troubleshooting

- `ECONNREFUSED`: MySQL is stopped or `DB_PORT` is incorrect.
- `Access denied`: correct `DB_USER` and `DB_PASSWORD`.
- Unknown database or permissions: ensure the MySQL account can create/use the configured database.
- Duplicate email: `emailId` is unique.
- Server starts but browser fails: verify `http://localhost:<PORT>` and firewall settings.

Additional guides:

- [Database guide](DATABASE.md)
- [Interview questions](INTERVIEW_QUESTIONS.md)
