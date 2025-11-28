const backendURL = "http://localhost:4000";

document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));

  try {
    const res = await fetch(`${backendURL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (res.ok) {
      alert("✅ Registration successful! You can now log in.");
      window.location.href = "login.html";
    } else {
      alert("❌ " + (result.message || "Registration failed"));
    }
  } catch (err) {
    console.error(err);
    alert("⚠️ Unable to connect to the server. Please try again.");
  }
});
