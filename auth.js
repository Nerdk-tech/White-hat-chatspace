// ==============================
// Firebase Imports
// ==============================
import { 
    initializeApp 
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";


// ==============================
// Firebase Config
// ==============================
const firebaseConfig = {
    apiKey: "AIzaSyB-6wWTkVQkZaI-0GjJ2ygYtKeqCir_Mfs",
    authDomain: "white-hat-e5d3a.firebaseapp.com",
    projectId: "white-hat-e5d3a",
    storageBucket: "white-hat-e5d3a.firebasestorage.app",
    messagingSenderId: "56154256544",
    appId: "1:56154256544:web:fd471a3093b58acf3085c5",
    measurementId: "G-NSM0FBW6H0"
};


// ==============================
// Initialize Firebase
// ==============================
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);


// ==============================
// HTML Elements
// ==============================
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const usernameInput = document.getElementById("username");
const statusBox = document.getElementById("status");


// ==============================
// RANDOM AVATAR GENERATOR
// ==============================
function generateAvatar(username) {
    const initials = username.slice(0, 2).toUpperCase();
    return `https://ui-avatars.com/api/?name=${initials}&background=0D8ABC&color=fff&rounded=true&size=128`;
}


// ==============================
// SIGN UP
// ==============================
window.signup = async function () {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    let username = usernameInput.value.trim();

    if (!username) {
        username = "User" + Math.floor(Math.random() * 9000 + 1000);
    }

    statusBox.textContent = "Creating account...";

    try {
        const userCred = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCred.user.uid;

        // Admin detection
        const isAdmin = (email === "univversehackers@gmail.com");

        // Auto avatar
        const avatar = generateAvatar(username);

        // Create user profile in Firestore
        await setDoc(doc(db, "users", uid), {
            email,
            username,
            avatar,
            verified: isAdmin,
            admin: isAdmin,
            createdAt: serverTimestamp(),
            lastSeen: serverTimestamp(),
            friends: [],
            blocked: [],
        });

        statusBox.textContent = "Account created! Redirecting…";
        setTimeout(() => window.location.href = "home.html", 800);

    } catch (error) {
        statusBox.textContent = error.message;
    }
};


// ==============================
// LOGIN
// ==============================
window.login = async function () {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    statusBox.textContent = "Logging in...";

    try {
        await signInWithEmailAndPassword(auth, email, password);

        statusBox.textContent = "Success!";
        setTimeout(() => window.location.href = "home.html", 500);

    } catch (error) {
        statusBox.textContent = error.message;
    }
};


// ==============================
// AUTO REDIRECT IF ALREADY AUTHENTICATED
// ==============================
onAuthStateChanged(auth, async (user) => {
    if (user && window.location.pathname.includes("index.html")) {
        window.location.href = "home.html";
    }
});