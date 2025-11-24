// chat.js - full-featured chat client
import { app, auth as exportedAuth, db as exportedDb } from './app.js';
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, collection, addDoc, query, orderBy, onSnapshot,
  where, getDocs, deleteDoc, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const auth = getAuth();
const db = exportedDb;

const ADMIN_EMAIL = "univversehackers@gmail.com";

// UI refs
const chatBox = document.getElementById("chatBox");
const channelName = document.getElementById("channelName");
const channelMeta = document.getElementById("channelMeta");
const messageInput = document.getElementById("messageInput");
const currentUserEl = document.getElementById("currentUser");
const myAvatarImg = document.getElementById("myAvatar");

const profileModal = document.getElementById("profileModal");
const requestsModal = document.getElementById("requestsModal");
const adminModal = document.getElementById("adminModal");
const dmModal = document.getElementById("dmModal");
const requestsListEl = document.getElementById("requestsList");
const adminVerifyList = document.getElementById("adminVerifyList");
const friendsListForDM = document.getElementById("friendsListForDM");

let currentUser = null;
let currentUserData = null;
let currentChannel = "global";
let unsubscribe = null;
let cooldown = false;

// helper
function dmIdFor(a,b){ return a < b ? `${a}_${b}` : `${b}_${a}`; }
function escapeHtml(s){ return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"); }
function showToast(msg){ alert(msg); } // replace with nicer UI if wanted

// auth + load
onAuthStateChanged(auth, async (u)=>{
  if(!u){ window.location.href = "index.html"; return; }
  currentUser = u;
  await loadCurrentUser();
  if(currentUser.email === ADMIN_EMAIL) document.getElementById("adminPanelBtn").style.display = "block";
  loadChannel("global");
  listenFriendRequests();
  markOnline();
  window.addEventListener("beforeunload", markOffline);
});

// load profile doc
async function loadCurrentUser(){
  const snap = await getDoc(doc(db,"users", currentUser.uid));
  currentUserData = snap.exists()? snap.data() : {};
  const name = currentUserData?.username || currentUser.email.split("@")[0];
  currentUserEl.innerText = name + (currentUserData?.verified? " ✔":"");
  if(currentUserData?.avatar) myAvatarImg.src = currentUserData.avatar;
  else myAvatarImg.src = defaultAvatar();
}

// presence: simple lastSeen update
async function markOnline(){
  try{
    await updateDoc(doc(db,"users",currentUser.uid), { lastSeen: Date.now(), online: true });
  }catch(e){ /* ignore */ }
}
async function markOffline(){
  try{
    await updateDoc(doc(db,"users",currentUser.uid), { lastSeen: Date.now(), online: false });
  }catch(e){ /* ignore */ }
}

// channel switching
window.openChannel = function(name){
  currentChannel = name;
  if(name === "whitehat"){ channelName.innerText = "WHITE HAT FORUM"; channelMeta.innerText = "Owner-only posting"; }
  else if(name === "friends"){ channelName.innerText = "Friends"; channelMeta.innerText = "DMs with friends"; showFriendsView(); return; }
  else { channelName.innerText = "Global Chat"; channelMeta.innerText = "Public chat"; }
  loadChannel(name);
};

// load messages (with limit for history)
async function loadChannel(channel){
  if(unsubscribe) unsubscribe();
  chatBox.innerHTML = "Loading…";
  if(typeof channel === "string" && channel.includes("_")){ // DM
    const q = query(collection(db,"dms",channel,"messages"), orderBy("time"), limit(500));
    unsubscribe = onSnapshot(q, snap => { chatBox.innerHTML = ""; snap.forEach(s=>displayMessage(s.data())); chatBox.scrollTop = chatBox.scrollHeight; });
  } else {
    const q = query(collection(db,"channels",channel,"messages"), orderBy("time"), limit(500));
    unsubscribe = onSnapshot(q, snap => { chatBox.innerHTML = ""; snap.forEach(s=>displayMessage(s.data())); chatBox.scrollTop = chatBox.scrollHeight; });
  }
}

// display message with avatar
function displayMessage(msg){
  const wrapper = document.createElement("div");
  wrapper.classList.add("message");
  if(msg.uid === currentUser.uid) wrapper.classList.add("me");
  const avatar = msg.avatar || defaultAvatar();
  const time = new Date(msg.time).toLocaleTimeString();
  wrapper.innerHTML = `
    <div style="display:flex;align-items:flex-start;gap:8px">
      <img src="${avatar}" alt="a" class="msg-avatar" style="width:34px;height:34px;border-radius:50%;object-fit:cover;margin-right:8px" />
      <div style="max-width:80%">
        <div style="font-size:13px;color:#9fb">${escapeHtml(msg.username)} <span style="font-size:11px;color:#666">${time}</span></div>
        <div style="margin-top:6px">${escapeHtml(msg.text)}</div>
      </div>
    </div>
  `;
  chatBox.appendChild(wrapper);
}

// default avatar SVG dataURL
function defaultAvatar(){
  return "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'></svg>";
}

// send message with cooldown anti-spam
window.sendMessage = async function(){
  const text = messageInput.value.trim();
  if(!text) return;
  if(cooldown){ showToast("You're sending messages too fast. Wait 2s."); return; }
  cooldown = true; setTimeout(()=>{ cooldown = false; }, 1800);

  // reload profile
  const ud = await getDoc(doc(db,"users",currentUser.uid));
  const udata = ud.exists()? ud.data() : {};

  if(currentChannel === "whitehat" && currentUser.email !== ADMIN_EMAIL){ showToast("Only admin can post in White Hat Forum."); return; }

  const payload = {
    uid: currentUser.uid,
    username: (udata.username || currentUser.email.split("@")[0]) + (udata.verified? " ✔": ""),
    avatar: udata.avatar || defaultAvatar(),
    text,
    time: Date.now()
  };

  if(currentChannel.includes("_")){
    await addDoc(collection(db,"dms",currentChannel,"messages"), payload);
  } else {
    await addDoc(collection(db,"channels",currentChannel,"messages"), payload);
  }

  messageInput.value = "";
};

// logout
window.logout = function(){ signOut(auth).then(()=>{ window.location.href = "index.html"; }); };

// profile modals
window.openProfile = ()=> profileModal.classList.remove("hidden");
window.closeProfile = ()=> profileModal.classList.add("hidden");

window.saveProfile = async () => {
  const newName = document.getElementById("editUsername").value.trim();
  const file = document.getElementById("avatarFile").files[0];
  if(newName) await updateDoc(doc(db,"users",currentUser.uid), { username: newName });
  if(file){
    if(file.size > 250*1024){ showToast("Avatar too big (max 250KB)"); return; }
    const base64 = await fileToBase64(file);
    await updateDoc(doc(db,"users",currentUser.uid), { avatar: base64 });
    myAvatarImg.src = base64;
  }
  showToast("Profile updated");
  closeProfile();
};
function fileToBase64(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result.toString()); r.onerror=rej; r.readAsDataURL(file); }); }

// friend requests
function listenFriendRequests(){
  const q = collection(db,"users",currentUser.uid,"friendRequests");
  onSnapshot(q, snap => {
    requestsListEl.innerHTML = "";
    snap.forEach(s => {
      const d = s.data(); const id = s.id;
      const div = document.createElement("div");
      div.innerHTML = `${escapeHtml(d.fromEmail||d.from)} 
        <button onclick="acceptRequest('${id}','${d.from}')">Accept</button>
        <button onclick="declineRequest('${id}')">Decline</button>`;
      requestsListEl.appendChild(div);
    });
  });
}
window.openRequests = ()=> requestsModal.classList.remove("hidden");
window.closeRequests = ()=> requestsModal.classList.add("hidden");
window.acceptRequest = async (reqId, fromUid) => {
  await setDoc(doc(db,"users",currentUser.uid,"friends",fromUid), { uid: fromUid, since: Date.now() });
  await setDoc(doc(db,"users",fromUid,"friends",currentUser.uid), { uid: currentUser.uid, since: Date.now() });
  await deleteDoc(doc(db,"users",currentUser.uid,"friendRequests",reqId));
  showToast("Friend added");
};
window.declineRequest = async (reqId) => { await deleteDoc(doc(db,"users",currentUser.uid,"friendRequests",reqId)); };

// send friend request by email
window.sendFriendRequestByEmail = async function(email){
  const q = query(collection(db,"users"), where("email","==",email));
  const snap = await getDocs(q);
  if(snap.empty) return showToast("User not found");
  const uid = snap.docs[0].id;
  await addDoc(collection(db,"users",uid,"friendRequests"), { from: currentUser.uid, fromEmail: currentUser.email, time: Date.now() });
  showToast("Request sent");
};

// friends view and DM
async function showFriendsView(){
  chatBox.innerHTML = "<h3>Your Friends</h3>";
  const snap = await getDocs(collection(db,"users",currentUser.uid,"friends"));
  snap.forEach(s => {
    const f = s.data();
    const div = document.createElement("div");
    div.innerHTML = `${escapeHtml(f.uid)} <button onclick="openDM('${f.uid}')">Msg</button> <button onclick="blockUser('${f.uid}')">Block</button>`;
    chatBox.appendChild(div);
  });
}
window.openDM = async function(friendUid){
  const id = dmIdFor(currentUser.uid, friendUid);
  currentChannel = id;
  channelName.innerText = "Direct Message";
  loadChannel(id);
};
window.openDMSelector = async function(){
  friendsListForDM.innerHTML = "Loading...";
  const snap = await getDocs(collection(db,"users",currentUser.uid,"friends"));
  friendsListForDM.innerHTML = "";
  snap.forEach(s => {
    const f = s.data();
    const btn = document.createElement("div");
    btn.innerHTML = `<div>${escapeHtml(f.uid)}</div><button onclick="openDM('${f.uid}')">Message</button>`;
    friendsListForDM.appendChild(btn);
  });
  dmModal.classList.remove("hidden");
};
window.closeDM = ()=> dmModal.classList.add("hidden");

// admin functions
window.openAdmin = ()=> { adminModal.classList.remove("hidden"); loadUnverified(); };
window.closeAdmin = ()=> adminModal.classList.add("hidden");
async function loadUnverified(){
  adminVerifyList.innerHTML = "Loading...";
  const q = query(collection(db,"users"), where("verified","==",false));
  const snap = await getDocs(q);
  adminVerifyList.innerHTML = "";
  snap.forEach(s => {
    const d = s.data(); const id = s.id;
    const row = document.createElement("div");
    row.innerHTML = `${escapeHtml(d.email)} (${escapeHtml(d.username||id)}) <button onclick="adminVerify('${id}')">Verify</button> <button onclick="adminReject('${id}')">Reject</button>`;
    adminVerifyList.appendChild(row);
  });
}
window.adminVerifyByEmail = async function(){
  const email = document.getElementById("verifyEmailInput").value.trim();
  if(!email) return showToast("Enter email");
  const q = query(collection(db,"users"), where("email","==",email));
  const snap = await getDocs(q);
  if(snap.empty) return showToast("Not found");
  const id = snap.docs[0].id;
  await updateDoc(doc(db,"users",id), { verified: true });
  showToast("User verified");
  loadUnverified();
};
window.adminVerify = async function(uid){ await updateDoc(doc(db,"users",uid), { verified: true }); loadUnverified(); };
window.adminReject = async function(uid){ await updateDoc(doc(db,"users",uid), { verified: false }); loadUnverified(); };

// blocking
window.blockUser = async function(targetUid){
  await setDoc(doc(db,"users",currentUser.uid,"blocked",targetUid), { uid: targetUid, time: Date.now() });
  showToast("User blocked");
};

// init
(async function init(){ /* nothing for now */ })();
