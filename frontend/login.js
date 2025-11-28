const backendURL = "http://localhost:4000";

// ---------- LOGIN ----------
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));

  try {
    const res = await fetch(`${backendURL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include"
    });

    const result = await res.json();
    if (res.ok) {
      alert("✅ Login successful!");
      window.location.href = "index.html";
    } else {
      alert("❌ " + (result.message || "Login failed"));
    }
  } catch (err) {
    console.error(err);
    alert("⚠️ Unable to connect to backend. Make sure server is running.");
  }
});

// ---------- REGISTER ----------
document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));

  try {
    const res = await fetch(`${backendURL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      credentials: "include"
    });

    const result = await res.json();
    if (res.ok) {
      alert("✅ Registered successfully!");
      window.location.href = "index.html";
    } else {
      alert("❌ " + (result.message || "Registration failed"));
    }
  } catch (err) {
    console.error(err);
    alert("⚠️ Unable to connect to backend. Make sure server is running.");
  }
});
