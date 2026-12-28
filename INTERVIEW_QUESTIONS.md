# Full-Stack CRUD Interview Questions and Answers

## General architecture

### 1. What does this application do?

It provides create, retrieve, update and delete operations for user records. HTML/CSS/JavaScript run in the browser, Express and Node.js run on the server, and MySQL persists records.

### 2. Explain the request flow.

The browser calls `/api/users` with `fetch`. Express parses JSON and executes a route. The route validates input and uses `mysql2/promise` to query MySQL. Express sends JSON and an HTTP status back; the frontend parses and displays it.

### 3. Why does Express serve both frontend and API?

Express's static middleware serves `index.html`, CSS and JavaScript, while API routes serve JSON from `/api/users`. This makes the browser app available from the same origin, such as `http://localhost:3000`, without requiring a separate frontend server.

### 4. What is the role of Node.js?

Node.js is the JavaScript runtime that executes `server.js`, manages asynchronous I/O and hosts Express.

## Frontend

### 5. How is form data captured?

Named controls are collected with `new FormData(form)`, converted with `Object.fromEntries(...)`, trimmed and normalized.

### 6. How does the frontend validate?

It uses regular expressions and conditions in `validateClient(form)`, marks invalid inputs, and throws the first validation error for display.

### 7. Why is frontend validation insufficient?

Users can bypass browser validation or modify requests with developer tools. Backend validation is required as the authoritative boundary.

### 8. How are forms submitted?

An submit event listener calls `event.preventDefault()` and sends JSON using `fetch`, rather than relying on the browser's default form navigation.

### 9. How are conditions and loops used?

Conditions handle validation and result/error cases. `forEach` populates multiple dropdowns and marks inputs. `map` transforms users into table HTML; `join` combines that HTML into a string.

### 10. How is retrieved state stored?

Users are stored in a JavaScript `state.users` object and duplicated in `sessionStorage`. `sessionStorage` lasts for the browser tab/session and is not a database.

### 11. How can XSS be reduced when rendering API data?

The app applies `escapeHtml` to dynamic first name, last name and email before inserting HTML.

## APIs and HTTP

### 12. What is REST?

Representational State Transfer is an architectural style using resources and HTTP methods. This app exposes a `/api/users` resource with POST, GET, PUT and DELETE operations.

### 13. Explain the routes.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/users` | Create |
| GET | `/api/users` | Read all |
| GET | `/api/users/:id` | Read one |
| PUT | `/api/users/:id` | Update |
| DELETE | `/api/users/:id` | Delete |

### 14. What is JSON?

JSON is a text format for structured request and response data. Express's `express.json()` middleware parses request JSON into `req.body`.

### 15. What does `Content-Type: application/json` mean?

It tells Express and API consumers that the request body is JSON.

### 16. What is CORS?

CORS defines browser rules for cross-origin requests. `cors()` enables them; this app is primarily same-origin, but CORS remains useful for permitted API clients.

### 17. Explain the status codes used.

- `201`: created
- `400`: invalid ID
- `404`: record not found
- `409`: duplicate email
- `422`: validation failure
- `500`: unexpected server/database failure

### 18. What is `localhost` and port `3000`?

`localhost` means the local machine. Port `3000` is the network port Express listens on. The app URL is `http://localhost:3000`.

## Node and Express

### 19. What does `express.static(__dirname)` do?

It exposes files in the project directory through HTTP, allowing the browser to load `index.html`, CSS and JavaScript.

### 20. What is middleware?

Middleware is a function or processing component in Express's request pipeline. Examples include `cors()`, `express.json()` and `express.static()`.

### 21. What is async/await?

It expresses promise-based asynchronous work in readable sequential style. Database queries and `fetch` calls use it.

### 22. What happens if database initialization fails?

The promise chain catches the error and sets `process.exitCode = 1`; the server does not begin listening after initialization failure.

## Backend validation

### 23. How are IDs validated?

`Number(req.params.id)` converts the string parameter to a number. The route requires a positive integer.

### 24. How are duplicate emails handled?

MySQL's unique constraint produces `ER_DUP_ENTRY`; Express catches this and returns `409`.

### 25. What is `??` in backend code?

The nullish coalescing operator selects `emailId` if `email` is `null` or `undefined`.

## Database

### 26. Explain the schema.

The `users` table has an auto-increment primary key and first name, last name, unique email and password columns.

### 27. Why are placeholders used?

Placeholders such as `?` let `mysql2` pass values separately from SQL text, reducing SQL injection risk.

### 28. Why is the password hashed?

Plaintext passwords should not be stored. This app uses Node's `crypto.scryptSync` with a random salt.

### 29. Does it verify passwords?

The displayed application stores password hashes but the provided code does not implement a login/password verification route.

### 30. What is a connection pool?

A pool manages reusable database connections and a configured maximum. This app uses `createPool(..., connectionLimit: 10)`.

### 31. Explain CRUD SQL.

- Create: `INSERT`
- Retrieve: `SELECT`
- Update: `UPDATE`
- Delete: `DELETE`

### 32. Why does the app map `emailId` to `email`?

The database schema column is `emailId`, while frontend/API objects conventionally use `email`.

### 33. What is the difference between `WHERE` and `ORDER BY`?

`WHERE` filters rows. `ORDER BY` sorts result rows.

### 34. What does `AUTO_INCREMENT` do?

MySQL generates a new numeric ID for inserted rows.

### 35. What is `PRIMARY KEY`?

It uniquely identifies rows and is indexed. `id` is used for route lookups and update/delete operations.

### 36. What is `UNIQUE`?

It prevents duplicate values in a column. `emailId` is unique.

### 37. What is `NOT NULL`?

It prevents a column from storing SQL `NULL`.

### 38. What is `InnoDB`?

InnoDB is MySQL's transactional storage engine used by this table.

## Package and environment

### 39. What is `package.json`?

It describes npm scripts, package metadata and dependencies.

### 40. What is `package-lock.json`?

It records exact resolved dependency versions and the dependency graph for reproducible installs.

### 41. Which packages are important?

- `express`: HTTP server and routing
- `mysql2`: MySQL connectivity
- `cors`: CORS headers
- `dotenv`: environment variable loading

### 42. Why use `.env`?

It keeps environment-specific settings out of source code. `.env` is commonly ignored by Git; `.env.example` documents required keys.

### 43. What does `npm install` do?

It installs dependencies declared by npm metadata and creates/uses `node_modules` and `package-lock.json`.

### 44. What does `npm start` do?

It executes `"start": "node server.js"`.

## Security and production

### 45. What security improvements would you make?

Use HTTPS, authentication and authorization, password login verification, a dedicated least-privileged database account, stronger secrets handling, rate limiting, input limits, CSRF controls where applicable, security headers and a production process manager.

### 46. What limitations should be stated honestly?

This is a local educational CRUD app. It is not production-ready authentication, and passwords should use established password-hash verification APIs and login/session policies rather than only a create/update hash format.
