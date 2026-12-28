const API = "/api/users";
const state = { users: [] };

const notice = document.getElementById("notice");

function showNotice(message, isError = false) {
    notice.textContent = message;
    notice.className = `notice show${isError ? " error" : ""}`;
    clearTimeout(showNotice.timer);
    showNotice.timer = setTimeout(() => notice.className = "notice", 5000);
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    const body = await response.json().catch(() => ({ success: false, message: "Invalid server response." }));
    if (!response.ok || body.success === false) {
        const error = new Error(body.message || "Request failed.");
        error.errors = body.errors || {};
        throw error;
    }
    return body;
}

function switchView(view) {
    document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab.dataset.view === view));
    document.querySelectorAll(".panel").forEach(panel => panel.classList.remove("active"));
    document.getElementById(`${view}Panel`).classList.add("active");
    if (view === "retrieve") loadUsers();
}

document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", () => switchView(tab.dataset.view)));

function validateClient(form) {
    const data = Object.fromEntries(new FormData(form));
    data.firstName = data.firstName?.trim() || "";
    data.lastName = data.lastName?.trim() || "";
    data.email = data.email?.trim().toLowerCase() || "";
    data.password = data.password || "";
    const errors = {};
    if (!/^[A-Za-z][A-Za-z '-]{1,49}$/.test(data.firstName)) errors.firstName = "Invalid first name.";
    if (!/^[A-Za-z][A-Za-z '-]{1,49}$/.test(data.lastName)) errors.lastName = "Invalid last name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.email = "Invalid email.";
    if (form.id === "createForm" && !/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(data.password)) errors.password = "Use 8-64 characters with a letter and number.";
    if (form.id === "updateForm" && data.password && !/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/.test(data.password)) errors.password = "Use 8-64 characters with a letter and number.";
    form.querySelectorAll("input").forEach(input => input.classList.toggle("invalid", Boolean(errors[input.name])));
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    return data;
}

document.getElementById("createForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
        const data = validateClient(event.currentTarget);
        const result = await apiRequest(API, { method: "POST", body: JSON.stringify(data) });
        event.currentTarget.reset();
        showNotice(result.message);
        await loadUsers();
    } catch (error) {
        showNotice(error.message, true);
    }
});

async function loadUsers() {
    try {
        const result = await apiRequest(API);
        state.users = result.data;
        sessionStorage.setItem("users", JSON.stringify(state.users));
        renderUsers();
    } catch (error) {
        showNotice(error.message, true);
    }
}

function renderUsers() {
    const table = document.getElementById("usersTable");
    document.getElementById("userCount").textContent = `${state.users.length} user${state.users.length === 1 ? "" : "s"}`;
    table.innerHTML = state.users.length ? state.users.map(user => `
        <tr>
            <td>${user.id}</td>
            <td>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</td>
            <td>${escapeHtml(user.email)}</td>
            <td><button class="text-button" type="button" data-edit="${user.id}">Edit</button></td>
        </tr>`).join("") : '<tr><td colspan="4">No users found.</td></tr>';

    ["updateUserSelect", "deleteUserSelect"].forEach(id => {
        const select = document.getElementById(id);
        select.innerHTML = '<option value="">Choose a user</option>' + state.users.map(user =>
            `<option value="${user.id}">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)} (${escapeHtml(user.email)})</option>`
        ).join("");
    });
    table.querySelectorAll("[data-edit]").forEach(button => button.addEventListener("click", () => {
        document.getElementById("updateUserSelect").value = button.dataset.edit;
        fillUpdateForm(button.dataset.edit);
        switchView("update");
    }));
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[character]));
}

async function fillUpdateForm(id) {
    if (!id) {
        document.getElementById("updateForm").reset();
        return;
    }
    try {
        const result = await apiRequest(`${API}/${encodeURIComponent(id)}`);
        const form = document.getElementById("updateForm");
        form.elements.firstName.value = result.data.firstName;
        form.elements.lastName.value = result.data.lastName;
        form.elements.email.value = result.data.email;
        form.elements.password.value = "";
    } catch (error) {
        showNotice(error.message, true);
    }
}

document.getElementById("updateUserSelect").addEventListener("change", event => fillUpdateForm(event.target.value));

document.getElementById("updateForm").addEventListener("submit", async event => {
    event.preventDefault();
    const id = document.getElementById("updateUserSelect").value;
    if (!id) return showNotice("Choose a user to update.", true);
    try {
        const data = validateClient(event.currentTarget);
        if (!data.password) delete data.password;
        const result = await apiRequest(`${API}/${encodeURIComponent(id)}`, { method:"PUT", body:JSON.stringify(data) });
        showNotice(result.message);
        await loadUsers();
    } catch (error) {
        showNotice(error.message, true);
    }
});

document.getElementById("deleteButton").addEventListener("click", async () => {
    const id = document.getElementById("deleteUserSelect").value;
    if (!id) return showNotice("Choose a user to delete.", true);
    if (!confirm("Delete this user permanently?")) return;
    try {
        const result = await apiRequest(`${API}/${encodeURIComponent(id)}`, { method:"DELETE" });
        showNotice(result.message);
        await loadUsers();
    } catch (error) {
        showNotice(error.message, true);
    }
});

document.getElementById("refreshButton").addEventListener("click", loadUsers);

loadUsers();
