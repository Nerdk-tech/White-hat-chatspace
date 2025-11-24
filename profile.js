// profile.js
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore, doc, updateDoc, getDoc } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { getStorage, ref as sref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

const firebaseConfig = { /* same */ };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

let meUid = null;
onAuthStateChanged(auth, async (u) => {
  if(!u) return;
  meUid = u.uid;
  const userSnap = await getDoc(doc(db, "users", meUid));
  if(userSnap.exists()){
    document.getElementById("editUsername").value = userSnap.data().username || "";
  }
});

window.openProfile = function(){
  document.getElementById("profileModal").classList.remove("hidden");
};

window.closeProfile = function(){
  document.getElementById("profileModal").classList.add("hidden");
};

window.saveProfile = async function(){
  const newName = document.getElementById("editUsername").value.trim();
  const file = document.getElementById("avatarFile").files[0];

  if(newName) {
    await updateDoc(doc(db, "users", meUid), { username: newName });
  }

  if(file){
    const storageRef = sref(storage, `avatars/${meUid}`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    await updateDoc(doc(db, "users", meUid), { avatar: url });
  }

  alert("Profile updated");
  closeProfile();
};