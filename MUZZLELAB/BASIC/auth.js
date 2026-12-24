/* ========================================
01. FIREBASE — 초기 설정
======================================== */

import { initializeApp }
    from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup,
    EmailAuthProvider,
    linkWithCredential,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendEmailVerification,
    signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";


/* Firebase 프로젝트 설정 */

const firebaseConfig = {

    apiKey: "AIzaSyCavsMNrji9c3Q_PmcOTa8zKnQIUeEiphM",
    authDomain: "muzzlelab-9b7ec.firebaseapp.com",
    projectId: "muzzlelab-9b7ec",
    storageBucket: "muzzlelab-9b7ec.firebasestorage.app",
    messagingSenderId: "929692385788",
    appId: "1:929692385788:web:7569ca867b49f92392f279"

};


/* Firebase 초기화 */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const googleProvider = new GoogleAuthProvider();

// 로그아웃 기능
const logoutButton = document.getElementById("LOGOUT-BUTTON");

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        try {
            await signOut(auth);
            location.replace("login.html");
        } catch (error) {
            console.error("로그아웃 오류:", error);
            alert("로그아웃 중 문제가 발생했습니다.");
        }
    });
}


/* ========================================
02. ELEMENTS / LOGIN-STATE — HTML 요소 / 로그인 상태 확인
======================================== */

const nicknameInput = document.getElementById("NICKNAME");
const emailInput = document.getElementById("EMAIL");
const passwordInput = document.getElementById("PASSWORD");

const loginButton = document.getElementById("EMAIL-LOGIN");
const signupButton = document.getElementById("EMAIL-SIGNUP");
const googleButton = document.getElementById("GOOGLE-LOGIN");

const message = document.getElementById("AUTH-MESSAGE");
const linkButton = document.getElementById("LINK-ACCOUNT");

onAuthStateChanged(auth, (user) => {

    if (user && user.emailVerified) {
        location.replace("MUZZLELAB 0-2.html");
    }

});


/* ========================================
03. MESSAGE — 안내 메시지
======================================== */

function showMessage(text) {
    message.textContent = text;
}

/* Gmail 주소 확인 */

function isValidGmail(email) {
    return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email);
}


/* ========================================
04. PROFILE — 사용자 정보 생성
======================================== */

async function createUserProfile(user, nickname, provider) {

    const userRef = doc(db, "users", user.uid);

    await setDoc(userRef, {
        nickname: nickname,
        email: user.email,
        provider: provider,
        createdAt: serverTimestamp(),
        puzzleProgress: {}
    });
}


/* ========================================
05. EMAIL-SIGNUP — 이메일 회원가입
======================================== */

signupButton.addEventListener("click", async () => {

    const nickname = nicknameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    try {

        if (!nickname) {
            showMessage("닉네임을 입력해 주세요.");
            return;
        }

        if (password.length < 6) {
            showMessage("비밀번호는 6자 이상 입력해 주세요.");
            return;
        }

        if (!isValidGmail(email)) {
            showMessage("Gmail 주소만 사용할 수 있습니다.");
            return;
        }

        const result = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await createUserProfile(
            result.user,
            nickname,
            "password"
        );

        await sendEmailVerification(result.user);

        showMessage(
            "회원가입 완료! 이메일 인증을 진행해 주세요."
        );

    } catch (error) {
        console.error("회원가입 오류:", error);
        showMessage(getErrorMessage(error.code));
    }
});


/* ========================================
06. EMAIL-LOGIN — 이메일 로그인
======================================== */

loginButton.addEventListener("click", async () => {

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    try {

        const result = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        if (!result.user.emailVerified) {

            await signOut(auth);

            showMessage(
                "이메일 인증을 완료한 뒤 로그인해 주세요."
            );

            return;
        }

        const userRef = doc(db, "users", result.user.uid);
        const userDoc = await getDoc(userRef);

        if (!userDoc.exists()) {

            showMessage("회원 정보를 찾을 수 없습니다.");
            await signOut(auth);
            return;

        }

        if (!isValidGmail(email)) {
            showMessage("Gmail 주소만 사용할 수 있습니다.");
            return;
        }

        location.href = "MUZZLELAB 0-2.html";

    } catch (error) {
        console.error("로그인 오류:", error);
        showMessage(getErrorMessage(error.code));
    }

});


/* ========================================
07. GOOGLE-LOGIN — 구글 로그인
======================================== */

googleButton.addEventListener("click", async () => {

    try {

        const result = await signInWithPopup(
            auth,
            googleProvider
        );

        const user = result.user;

        const userRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userRef);

        if (!userDoc.exists()) {

            const nickname = nicknameInput.value.trim();

            if (!nickname) {

                await signOut(auth);

                showMessage(
                    "최초 로그인 시 사용할 닉네임을 입력해 주세요."
                );

                return;
            }

            await createUserProfile(
                user,
                nickname,
                "google"
            );

        }

        location.href = "MUZZLELAB 0-2.html";

    } catch (error) {
        console.error("로그인 오류:", error);
        showMessage(getErrorMessage(error.code));
    }

});


/* ========================================
08. ERROR — 오류 메시지
======================================== */

function getErrorMessage(code) {

    const errors = {

        "auth/email-already-in-use":
            "이미 가입된 이메일입니다. 로그인해 주세요.",

        "auth/invalid-email":
            "이메일 형식이 올바르지 않습니다.",

        "auth/weak-password":
            "비밀번호는 6자 이상 입력해 주세요.",

        "auth/invalid-credential":
            "이메일 또는 비밀번호가 올바르지 않습니다.",

        "auth/user-not-found":
            "가입된 계정을 찾을 수 없습니다.",

        "auth/wrong-password":
            "비밀번호가 올바르지 않습니다.",

        "auth/too-many-requests":
            "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.",

        "auth/network-request-failed":
            "네트워크 연결을 확인해 주세요.",

        "auth/operation-not-allowed":
            "현재 사용할 수 없는 인증 방식입니다.",

        "auth/requires-recent-login":
            "보안을 위해 다시 로그인한 후 시도해 주세요."

    };

    return errors[code] || "문제가 발생했습니다. 다시 시도해 주세요.";

}