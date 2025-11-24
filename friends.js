// friends.js
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, collection, addDoc, deleteDoc, onSnapshot, query, where
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const ADMIN_EMAIL = "univversehackers@gmail.com";

const firebaseConfig = { /* same config as other files */ };
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let meUid = null;

onAuthStateChanged(auth, async (u) => {
  if (!u) return;
  meUid = u.uid;
  checkAdminVisibility(u.email);
  listenIncomingRequests();
});

function checkAdminVisibility(email){
  if(email === ADMIN_EMAIL){
    document.getElementById("adminPanelBtn").style.display = "block";
  }
}

// SEND friend request by target UID
window.sendFriendRequest = async function(targetUid){
  if(!meUid) return alert("Login first");
  // Save request under target user's subcollection "friendRequests"
  await addDoc(collection(db, "users", targetUid, "friendRequests"), {
    from: meUid,
    time: Date.now()
  });
  alert("Request sent");
};

// LISTEN for incoming requests
function listenIncomingRequests(){
  const q = collection(db, "users", meUid, "friendRequests");
  onSnapshot(q, (snap) => {
    const list = document.getElementById("requestsList");
    if(!list) return;
    list.innerHTML = "";
    snap.forEach(docSnap => {
      const data = docSnap.data();
      const id = docSnap.id;
      const div = document.createElement("div");
      div.innerHTML = `Request from <span id="rq-${id}">${data.from}</span>
        <button onclick="acceptRequest('${id}')">Accept</button>
        <button onclick="declineRequest('${id}')">Decline</button>`;
      list.appendChild(div);
    });
  });
}

// ACCEPT request
window.acceptRequest = async function(requestId){
  const reqRef = doc(db, "users", meUid, "friendRequests", requestId);
  const reqSnap = await getDoc(reqRef);
  if(!reqSnap.exists()) return;
  const fromUid = reqSnap.data().from;

  // Add each other to friends list
  await setDoc(doc(db, "users", meUid, "friends", fromUid), { uid: fromUid, since: Date.now() });
  await setDoc(doc(db, "users", fromUid, "friends", meUid), { uid: meUid, since: Date.now() });

  // Remove request
  await deleteDoc(reqRef);
  alert("Friend added");
};

// DECLINE
window.declineRequest = async function(requestId){
  await deleteDoc(doc(db, "users", meUid, "friendRequests", requestId));
};

// BLOCK user
window.blockUser = async function(targetUid){
  await setDoc(doc(db, "users", meUid, "blocked", targetUid), { uid: targetUid, time: Date.now() });
  alert("User blocked");
};

// Invite link (simple code)
window.openInvite = function(){
  const code = Math.random().toString(36).slice(2,8);
  const link = `${window.location.origin}/invite.html?code=${code}`;
  navigator.clipboard.writeText(link);
  alert("Invite link copied: " + link);
};