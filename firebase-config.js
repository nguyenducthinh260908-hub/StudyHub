import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  increment,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDnVGawuI2oC1uRCesAW7WrvEFqc1CeJ0A",
  authDomain: "studyhub-app-a7443.firebaseapp.com",
  projectId: "studyhub-app-a7443",
  storageBucket: "studyhub-app-a7443.firebasestorage.app",
  messagingSenderId: "144402090183",
  appId: "1:144402090183:web:80c3c7ceb609e040d516e2"
};

export const XP_PER_ACTION = 10;
export const isFirebaseConfigured = !Object.values(firebaseConfig).some((v) => String(v).includes("PASTE_YOUR"));

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const persistenceReady = setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error("setPersistence:", err);
});

const usersCol = collection(db, "users");
const subjectsCol = collection(db, "subjects");

const toDate = (ts) => {
  if (ts && typeof ts.toDate === "function") {
    return ts.toDate();
  }
  return null;
};

const mapUser = (snap) => {
  const d = snap.data({ serverTimestamps: "estimate" }) || {};
  return {
    uid: snap.id,
    displayName: d.displayName || "Ẩn danh",
    email: d.email || "",
    xp: Number(d.xp) || 0,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt)
  };
};

const mapSubject = (snap) => {
  const d = snap.data({ serverTimestamps: "estimate" }) || {};
  return {
    id: snap.id,
    title: d.title || "Không tên",
    content: d.content || "",
    ownerId: d.ownerId || "",
    ownerName: d.ownerName || "Ẩn danh",
    isPublic: d.isPublic === true,
    aiQuizzes: d.aiQuizzes && typeof d.aiQuizzes === "object" ? d.aiQuizzes : {},
    aiSummary: d.aiSummary && typeof d.aiSummary === "object" ? d.aiSummary : null,
    createdAt: toDate(d.createdAt),
    updatedAt: toDate(d.updatedAt)
  };
};

const sortNewest = (list) => {
  return list.sort((a, b) => (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0));
};

const fallbackProfile = (user) => ({
  uid: user.uid,
  displayName: user.displayName || (user.email || "").split("@")[0] || "Ẩn danh",
  email: user.email || "",
  xp: 0,
  createdAt: null,
  updatedAt: null
});

const logError = (label, onError) => (err) => {
  console.error(label, err);
  if (typeof onError === "function") {
    onError(err);
  }
};

export async function registerUser(email, password, displayName) {
  await persistenceReady;
  const name = String(displayName || "").trim() || email.split("@")[0];
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  await setDoc(doc(usersCol, cred.user.uid), {
    uid: cred.user.uid,
    displayName: name,
    email: cred.user.email,
    xp: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return { ...fallbackProfile(cred.user), displayName: name };
}

export async function loginUser(email, password) {
  await persistenceReady;
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await getUserProfile(cred.user.uid);
  return profile || fallbackProfile(cred.user);
}

export function logoutUser() {
  return signOut(auth);
}

export function subscribeAuthState(callback) {
  let seq = 0;
  return onAuthStateChanged(auth, async (user) => {
    const cur = ++seq;
    if (!user) {
      callback(null);
      return;
    }
    let profile = null;
    try {
      profile = await getUserProfile(user.uid);
    } catch (err) {
      console.error("getUserProfile:", err);
    }
    if (cur === seq) {
      callback(profile || fallbackProfile(user));
    }
  });
}

export async function getUserProfile(uid) {
  const snap = await getDoc(doc(usersCol, uid));
  return snap.exists() ? mapUser(snap) : null;
}

export async function getGeminiConfigKey() {
  try {
    const snap = await getDoc(doc(db, "config", "gemini"));
    return snap.exists() ? String(snap.data()?.apiKey || "").trim() : "";
  } catch (err) {
    console.warn("getGeminiConfigKey:", err);
    return "";
  }
}

export function subscribeUserProfile(uid, callback, onError) {
  return onSnapshot(
    doc(usersCol, uid),
    (snap) => callback(snap.exists() ? mapUser(snap) : null),
    logError("subscribeUserProfile:", onError)
  );
}

export function addUserXP(uid, amount = XP_PER_ACTION) {
  return updateDoc(doc(usersCol, uid), {
    xp: increment(amount),
    updatedAt: serverTimestamp()
  });
}

export function subscribeLeaderboard(callback, topLimit = 20, onError) {
  const q = query(usersCol, orderBy("xp", "desc"), limit(topLimit));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map(mapUser)),
    logError("subscribeLeaderboard:", onError)
  );
}

export async function createSubject(ownerId, ownerName, { title, content, isPublic }) {
  const ref = await addDoc(subjectsCol, {
    title: String(title || "").trim(),
    content: String(content || ""),
    ownerId,
    ownerName: ownerName || "Ẩn danh",
    isPublic: isPublic === true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export function updateSubject(subjectId, { title, content, isPublic }) {
  return updateDoc(doc(subjectsCol, subjectId), {
    title: String(title || "").trim(),
    content: String(content || ""),
    isPublic: isPublic === true,
    updatedAt: serverTimestamp()
  });
}

export function toggleSubjectPublic(subjectId, isPublic) {
  return updateDoc(doc(subjectsCol, subjectId), {
    isPublic: isPublic === true,
    updatedAt: serverTimestamp()
  });
}

export function saveSubjectAiQuiz(subjectId, chapterId, quizEntry) {
  return updateDoc(doc(subjectsCol, subjectId), {
    [`aiQuizzes.${chapterId}`]: quizEntry
  });
}

export function saveSubjectAiSummary(subjectId, summaryEntry) {
  return updateDoc(doc(subjectsCol, subjectId), {
    aiSummary: summaryEntry
  });
}

export function deleteSubject(subjectId) {
  return deleteDoc(doc(subjectsCol, subjectId));
}

export function subscribeUserSubjects(uid, callback, onError) {
  const q = query(subjectsCol, where("ownerId", "==", uid));
  return onSnapshot(
    q,
    (snap) => callback(sortNewest(snap.docs.map(mapSubject))),
    logError("subscribeUserSubjects:", onError)
  );
}

export function subscribePublicSubjects(callback, onError) {
  const q = query(subjectsCol, where("isPublic", "==", true));
  return onSnapshot(
    q,
    (snap) => callback(sortNewest(snap.docs.map(mapSubject))),
    logError("subscribePublicSubjects:", onError)
  );
}
