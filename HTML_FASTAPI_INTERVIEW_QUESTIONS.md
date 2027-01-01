# HTML and FastAPI Interview Questions and Answers

## 1. What is HTML?

HTML (**HyperText Markup Language**) defines the structure and content of a web page. It uses elements such as headings, paragraphs, forms, tables, buttons and links.

```html
<h1>User Registration</h1>
<p>Enter your details below.</p>
```

HTML describes structure; CSS controls appearance and JavaScript controls behavior.

## 2. What is the difference between `id` and `class` in HTML?

- `id` uniquely identifies one element.
- `class` can be applied to multiple elements.
- CSS `#` selects an ID; `.` selects a class.
- JavaScript `getElementById()` commonly retrieves an ID element.

```html
<input id="email" class="form-input">

<p class="form-input">Another element</p>
```

```css
#email { border-color: blue; }
.form-input { padding: 10px; }
```

An ID is generally intended to be unique within the document.

## 3. Why do we use HTML forms?

Forms collect user input and send it to a server or process it with JavaScript.

```html
<form id="createForm">
    <input name="firstName">
    <button type="submit">Create</button>
</form>
```

Forms can collect names, emails, passwords, choices and files.

## 4. What is the difference between GET and POST methods?

| GET | POST |
|---|---|
| Retrieves data | Creates/submits data |
| Parameters commonly appear in the URL/query string | Data is usually sent in the request body |
| Should not contain sensitive data | More suitable for passwords and large form data |
| Can be cached/bookmarked | Usually not cached/bookmarked |
| Example: search or retrieve records | Example: register or create a record |

```http
GET /api/users
POST /api/users
```

GET is not inherently more secure than POST; HTTPS and backend security controls are required for sensitive communication.

## 5. What is the purpose of the `required` attribute?

`required` tells the browser that an input must contain a value before form submission.

```html
<input name="email" type="email" required>
```

It provides basic browser validation, but the backend must validate again because browser validation can be bypassed.

## 6. What is the difference between `type="text"`, `type="email"` and `type="password"`?

```html
<input type="text" name="firstName">
<input type="email" name="email">
<input type="password" name="password">
```

- `text`: general text.
- `email`: text input with browser email-format validation and a suitable mobile keyboard.
- `password`: masks entered characters and supports password-specific browser behavior.

The browser's email validation is not sufficient by itself; the backend must validate and sanitize input.

## 7. What is the purpose of the `label` tag?

A label describes an input and improves accessibility.

```html
<label for="email">Email</label>
<input id="email" name="email" type="email">
```

Clicking the label focuses or activates the associated input. It can also wrap the input:

```html
<label>
    Email
    <input name="email" type="email">
</label>
```

## 8. What is the difference between `button type="submit"` and `button type="button"`?

- `type="submit"` submits the nearest form.
- `type="button"` does not submit the form by default.

```html
<button type="submit">Save</button>
<button type="button">Cancel</button>
```

A button inside a form defaults to `submit` in many browsers, so explicitly setting `type` is good practice.

## 9. Why do we use a hidden input field in CRUD applications?

A hidden input can carry an existing record identifier or other required state during update/delete operations.

```html
<input type="hidden" name="id" value="12">
```

However, hidden fields are visible in the page source and can be modified. A client must never rely on a hidden ID for security or authorization. The backend should:

- Revalidate the ID
- Confirm the record exists
- Check the authenticated user's permission
- Protect update/delete operations

Modern implementations commonly place the ID in the URL instead:

```http
PUT /api/users/12
DELETE /api/users/12
```

## 10. How does HTML communicate with a Python FastAPI backend?

HTML itself does not directly communicate with FastAPI. The browser uses JavaScript `fetch`, a form submission, or another HTTP client to send requests.

Example frontend:

```javascript
async function createUser(user) {
    const response = await fetch("http://localhost:8000/api/users", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(user)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.detail || "Request failed");
    }

    return result;
}
```

Example HTML:

```html
<form id="createForm">
    <input name="firstName" required>
    <input name="email" type="email" required>
    <button type="submit">Create</button>
</form>
```

Example FastAPI endpoint:

```python
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI()

class UserCreate(BaseModel):
    first_name: str
    email: str
    password: str

@app.post("/api/users")
async def create_user(user: UserCreate):
    return {
        "success": True,
        "message": "User created",
        "email": user.email
    }
```

The request flow is:

```text
HTML form
   -> JavaScript fetch()
   -> HTTP request
   -> FastAPI route
   -> Pydantic validation
   -> database operation
   -> JSON response
   -> JavaScript updates the page
```

FastAPI can also accept a normal HTML form using `Form(...)`, but JSON is common for JavaScript-driven applications.

If the frontend and FastAPI run on different origins or ports, configure FastAPI CORS:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
```

Example origins:

- FastAPI: `http://localhost:8000`
- HTML frontend: `http://localhost:5500`

HTML communicating with FastAPI is therefore HTTP/JSON communication initiated by the browser, not direct HTML-to-Python communication.
