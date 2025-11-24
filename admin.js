// admin.js
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  getFirestore, collection, query, where, getDocs, doc, updateDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

const ADMIN_EMAIL = "univversehackers@gmail.com";
const firebaseConfig = { /* same */ };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let isAdmin = false;
onAuthStateChanged(auth, async (u) => {
  if(!u) return;
  if(u.email === ADMIN_EMAIL) isAdmin = true;
  if(isAdmin) {
    document.getElementById("adminPanelBtn").style.display = "block";
    loadUnverified();
  }
});

export async function loadUnverified(){
  const q = query(collection(db, "users"), where("verified", "==", false));
  const snap = await getDocs(q);
  const listEl = document.getElementById("adminVerifyList");
  listEl.innerHTML = "";
  snap.forEach(s => {
    const d = s.data();
    const div = document.createElement("div");
    div.innerHTML = `${d.email} - ${d.username}
      <button onclick="adminVerify('${s.id}')">Verify</button>
      <button onclick="adminReject('${s.id}')">Reject</button>`;
    listEl.appendChild(div);
  });
}

window.adminVerifyByEmail = async function(){
  const email = document.getElementById("verifyEmailInput").value.trim();
  if(!email) return alert("Enter email");

  // find user document by email
  const q = query(collection(db, "users"), where("email", "==", email));
  const snap = await getDocs(q);
  if(snap.empty) return alert("User not found");

  const id = snap.docs[0].id;
  await updateDoc(doc(db, "users", id), { verified: true });
  alert("User verified");
  loadUnverified();
};

window.adminVerify = async function(uid){
  await updateDoc(doc(db, "users", uid), { verified: true });
  loadUnverified();
};

window.adminReject = async function(uid){
  await updateDoc(doc(db, "users", uid), { verified: false });
  loadUnverified();
};