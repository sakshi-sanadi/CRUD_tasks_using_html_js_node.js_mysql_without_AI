require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json({ limit: "100kb" }));

const dbConfig = {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3307),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || ""
};
const database = process.env.DB_NAME || "crud task";
let db;

function quoteIdentifier(identifier) {
    return "`" + identifier.replace(/`/g, "``") + "`";
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `scrypt$${salt}$${derived}`;
}

function validateUser(body, requirePassword = true) {
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const email = typeof (body.email ?? body.emailId) === "string" ? (body.email ?? body.emailId).trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const errors = {};

    if (!/^[A-Za-z][A-Za-z '-]{1,49}$/.test(firstName)) errors.firstName = "Enter 2-50 letters (apostrophes and hyphens allowed).";
    if (!/^[A-Za-z][A-Za-z '-]{1,49}$/.test(lastName)) errors.lastName = "Enter 2-50 letters (apostrophes and hyphens allowed).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) errors.email = "Enter a valid email address.";
    if (requirePassword && !/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(password)) {
        errors.password = "Use 8-64 characters with at least one letter and one number.";
    } else if (!requirePassword && password && !/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(password)) {
        errors.password = "Use 8-64 characters with at least one letter and one number.";
    }

    return { value: { firstName, lastName, email, password }, errors };
}

async function initializeDatabase() {
    const admin = await mysql.createConnection(dbConfig);
    await admin.query(`CREATE DATABASE IF NOT EXISTS ${quoteIdentifier(database)} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await admin.end();

    db = await mysql.createPool({ ...dbConfig, database, waitForConnections: true, connectionLimit: 10 });
    await db.query(`
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            firstName VARCHAR(50) NOT NULL,
            lastName VARCHAR(50) NOT NULL,
            emailId VARCHAR(254) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL
        ) ENGINE=InnoDB
    `);
}

app.get("/api/users", async (req, res) => {
    try {
        const [users] = await db.query("SELECT id, firstName, lastName, emailId FROM users ORDER BY id DESC");
        res.json({ success: true, data: users.map(user => ({ ...user, email: user.emailId })) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not retrieve users." });
    }
});

app.get("/api/users/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Invalid user ID." });
    try {
        const [rows] = await db.query("SELECT id, firstName, lastName, emailId FROM users WHERE id = ?", [id]);
        if (!rows.length) return res.status(404).json({ success: false, message: "User not found." });
        res.json({ success: true, data: { ...rows[0], email: rows[0].emailId } });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not retrieve the user." });
    }
});

app.post("/api/users", async (req, res) => {
    const { value, errors } = validateUser(req.body, true);
    if (Object.keys(errors).length) return res.status(422).json({ success: false, message: "Please correct the highlighted fields.", errors });
    try {
        const [result] = await db.query(
            "INSERT INTO users (firstName, lastName, emailId, password) VALUES (?, ?, ?, ?)",
            [value.firstName, value.lastName, value.email, hashPassword(value.password)]
        );
        res.status(201).json({ success: true, message: "User registered successfully.", id: result.insertId });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "A user with this email already exists." });
        console.error(error);
        res.status(500).json({ success: false, message: "Could not register the user." });
    }
});

app.put("/api/users/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Invalid user ID." });
    const { value, errors } = validateUser(req.body, false);
    if (Object.keys(errors).length) return res.status(422).json({ success: false, message: "Please correct the highlighted fields.", errors });
    try {
        const [existing] = await db.query("SELECT id FROM users WHERE id = ?", [id]);
        if (!existing.length) return res.status(404).json({ success: false, message: "User not found." });

        if (value.password) {
            await db.query(
                "UPDATE users SET firstName = ?, lastName = ?, emailId = ?, password = ? WHERE id = ?",
                [value.firstName, value.lastName, value.email, hashPassword(value.password), id]
            );
        } else {
            await db.query(
                "UPDATE users SET firstName = ?, lastName = ?, emailId = ? WHERE id = ?",
                [value.firstName, value.lastName, value.email, id]
            );
        }
        res.json({ success: true, message: "User updated successfully." });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "A user with this email already exists." });
        console.error(error);
        res.status(500).json({ success: false, message: "Could not update the user." });
    }
});

app.delete("/api/users/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ success: false, message: "Invalid user ID." });
    try {
        const [result] = await db.query("DELETE FROM users WHERE id = ?", [id]);
        if (!result.affectedRows) return res.status(404).json({ success: false, message: "User not found." });
        res.json({ success: true, message: "User deleted successfully." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Could not delete the user." });
    }
});

app.use(express.static(__dirname));
app.use((req, res, next) => {
    if (req.method === "GET" && req.accepts("html")) return res.sendFile(path.join(__dirname, "index.html"));
    next();
});

const port = Number(process.env.PORT || 3000);
initializeDatabase()
    .then(() => app.listen(port, () => console.log(`Server running at http://localhost:${port}`)))
    .catch(error => {
        console.error("Database initialization failed:", error);
        process.exitCode = 1;
    });
