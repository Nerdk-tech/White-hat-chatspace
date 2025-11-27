// ========================================
// SUPABASE CLIENT
// ========================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://zqouzqegtzezdcfqxyqm.supabase.co"; 
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpxb3V6cWVndHplemRjZnF4eXFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwMTIxNzQsImV4cCI6MjA3OTU4ODE3NH0.iRHsqC3pF5ITUsJjTEmP4FM6TRLwvC1QmwbEns_vZk0";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

const ADMIN_EMAIL = "univversehackers@gmail.com";

// HTML refs
const chatBox = document.getElementById("chatBox");
const channelName = document.getElementById("channelName");
const channelMeta = document.getElementById("channelMeta");
const messageInput = document.getElementById("messageInput");
const currentUserEl = document.getElementById("currentUser");
const myAvatarImg = document.getElementById("myAvatar");

let currentUser = null;
let currentProfile = null;
let currentChannel = "global";
let messageSubscription = null;

// ===============================
// BASIC HELPERS
// ===============================
function escapeHtml(s){
    return s.replaceAll("&","&amp;")
        .replaceAll("<","&lt;")
        .replaceAll(">","&gt;");
}

function showToast(msg){ alert(msg); }

function dmId(a,b){ return a < b ? `${a}_${b}` : `${b}_${a}`; }

// ===============================
// AUTH LISTENER
// ===============================
supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session) {
        window.location.href = "index.html";
        return;
    }

    currentUser = session.user;
    await loadUserProfile();

    if (currentUser.email === ADMIN_EMAIL)
        document.getElementById("adminPanelBtn").style.display = "block";

    openChannel("global");
});

// ===============================
// LOAD USER PROFILE
// ===============================
async function loadUserProfile() {
    const { data } = await supabase
        .from("users")
        .select("*")
        .eq("id", currentUser.id)
        .single();

    currentProfile = data;

    currentUserEl.textContent =
        currentProfile.username +
        (currentProfile.verified ? " ✔" : "");

    myAvatarImg.src = currentProfile.avatar;
}

// ===============================
// CHANNEL SWITCHING
// ===============================
window.openChannel = async function (channel) {
    currentChannel = channel;

    if (channel === "whitehat") {
        channelName.textContent = "WHITE HAT FORUM";
        channelMeta.textContent = "Owner-only channel";
    } else {
        channelName.textContent = "Global Chat";
        channelMeta.textContent = "Chat with everyone";
    }

    loadMessages(channel);
};

// ===============================
// LOAD MESSAGES
// ===============================
async function loadMessages(channel) {
    if (messageSubscription) {
        await supabase.removeChannel(messageSubscription);
    }

    chatBox.innerHTML = "Loading…";

    const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("channel", channel)
        .order("time", { ascending: true });

    chatBox.innerHTML = "";
    data?.forEach(displayMessage);

    chatBox.scrollTop = chatBox.scrollHeight;

    // Realtime subscription
    messageSubscription = supabase
        .channel("messages-" + channel)
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "messages",
                filter: `channel=eq.${channel}`
            },
            (payload) => {
                displayMessage(payload.new);
                chatBox.scrollTop = chatBox.scrollHeight;
            }
        )
        .subscribe();
}

// ===============================
// DISPLAY MESSAGE
// ===============================
function displayMessage(msg) {
    const div = document.createElement("div");
    const time = new Date(msg.time).toLocaleTimeString();

    div.innerHTML = `
        <div style="display:flex;gap:10px;margin:8px 0;">
            <img src="${msg.avatar}" style="width:32px;height:32px;border-radius:50%;">
            <div>
                <div style="font-size:13px;color:#9fb">${escapeHtml(msg.username)} <span style="color:#666;font-size:11px;">${time}</span></div>
                <div>${escapeHtml(msg.text)}</div>
            </div>
        </div>
    `;
    chatBox.appendChild(div);
}

// ===============================
// SEND MESSAGE
// ===============================
window.sendMessage = async function () {
    const text = messageInput.value.trim();
    if (!text) return;

    if (currentChannel === "whitehat" && currentUser.email !== ADMIN_EMAIL) {
        return showToast("Only admin can post in this channel.");
    }

    await supabase.from("messages").insert({
        channel: currentChannel,
        uid: currentUser.id,
        username: currentProfile.username + (currentProfile.verified ? " ✔" : ""),
        avatar: currentProfile.avatar,
        text,
        time: Date.now()
    });

    messageInput.value = "";
};

// ===============================
// LOGOUT
// ===============================
window.logout = async function () {
    await supabase.auth.signOut();
    window.location.href = "index.html";
};