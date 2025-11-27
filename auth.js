// ===============================
// SUPABASE SETUP
// ===============================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://zqouzqegtzezdcfqxyqm.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpxb3V6cWVndHplemRjZnF4eXFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwMTIxNzQsImV4cCI6MjA3OTU4ODE3NH0.iRHsqC3pF5ITUsJjTEmP4FM6TRLwvC1QmwbEns_vZk0"; // sb-publishable_xxx

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ===============================
// HTML ELEMENTS
// ===============================
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const usernameInput = document.getElementById("username");
const statusBox = document.getElementById("status");

// Generate avatar
function generateAvatar(username) {
    const initials = username.slice(0, 2).toUpperCase();
    return `https://ui-avatars.com/api/?name=${initials}&background=0D8ABC&color=fff&rounded=true&size=128`;
}

// ===============================
// SIGN UP
// ===============================
window.signup = async function () {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    let username = usernameInput.value.trim();

    if (!username) {
        username = "User" + Math.floor(Math.random() * 9000 + 1000);
    }

    statusBox.textContent = "Creating account...";

    // Auth sign up
    const { data, error } = await supabase.auth.signUp({
        email,
        password
    });

    if (error) {
        statusBox.textContent = error.message;
        return;
    }

    const user = data.user;
    const uid = user.id;

    const isAdmin = (email === "univversehackers@gmail.com");
    const avatar = generateAvatar(username);

    // Insert profile into "users" table
    await supabase.from("users").insert({
        id: uid,
        email,
        username,
        avatar,
        admin: isAdmin,
        verified: isAdmin,
        created_at: new Date(),
    });

    statusBox.textContent = "Account created! Redirecting...";
    setTimeout(() => (window.location.href = "home.html"), 800);
};

// ===============================
// LOGIN
// ===============================
window.login = async function () {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    statusBox.textContent = "Logging in...";

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) {
        statusBox.textContent = error.message;
        return;
    }

    statusBox.textContent = "Success!";
    setTimeout(() => (window.location.href = "home.html"), 500);
};

// ===============================
// AUTO REDIRECT IF ALREADY LOGGED IN
// ===============================
supabase.auth.onAuthStateChange((event, session) => {
    if (session && window.location.pathname.includes("index.html")) {
        window.location.href = "home.html";
    }
});