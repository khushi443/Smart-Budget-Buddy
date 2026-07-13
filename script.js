// -------------------- Firebase Imports --------------------
import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  setDoc,
  getDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js";
// -------------------- Variables --------------------

let transactions = [];
let currentUser = null;
let dailyLimit = 0;

let pieChart;
let barChart;

// -------------------- Toggle Auth --------------------
const provider = new GoogleAuthProvider();

function toggleAuth(form) {

  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");

  if (form === "signup") {
    loginForm.style.display = "none";
    signupForm.style.display = "block";
  } else {
    loginForm.style.display = "block";
    signupForm.style.display = "none";
  }
}

window.toggleAuth = toggleAuth;

// -------------------- Signup --------------------
window.signup = async function () {

  const name =
    document.getElementById("signupName").value.trim();

  const phone =
    document.getElementById("signupPhone").value.trim();

  const email =
    document.getElementById("signupEmail").value.trim();

  const password =
    document.getElementById("signupPassword").value.trim();

  // Clear old errors
  document.getElementById("emailError").textContent = "";
  document.getElementById("phoneError").textContent = "";
  document.getElementById("passwordError").textContent = "";

  if (!name || !phone || !email || !password) {
    showToast("Please fill all fields");
    return;
  }

  // Email Validation
  const emailPattern =
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(email)) {

    document.getElementById("emailError").textContent =
      "Please enter a valid email address";

    return;
  }

  // Phone Validation
  const phonePattern =
    /^[6-9]\d{9}$/;

  if (
    !phonePattern.test(phone) ||
    /^(\d)\1{9}$/.test(phone)
  ) {

    document.getElementById("phoneError").textContent =
      "Please enter a valid mobile number";

    return;
  }

  // Password Validation
  if (password.length < 6) {

    document.getElementById("passwordError").textContent =
      "Password must be at least 6 characters";

    return;
  }

  try {

    const userCredential =
      await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

    await setDoc(
      doc(
        db,
        "users",
        userCredential.user.uid
      ),
      {
        name,
        phone,
        email,
        createdAt:
          new Date().toISOString()
      }
    );

    showToast(
      "Account Created Successfully",
      "success"
    );

    toggleAuth("login");

  } catch (error) {

    showToast(error.message);

  }

};
// -------------------- Login --------------------
window.login = async function () {

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();

    const remember = document.getElementById("rememberMe").checked;

    try{

        await setPersistence(
            auth,
            remember
            ? browserLocalPersistence
            : browserSessionPersistence
        );

        await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        showToast("Login Successful","success");

    }

    catch(error){

        showToast(error.message);

    }

}
window.googleLogin = async function(){

    try{
const result = await signInWithPopup(auth, provider);

await setDoc(
doc(db, "users", result.user.uid),
{
name: result.user.displayName,
email: result.user.email,
phone: result.user.phoneNumber || ""
},
{ merge: true }
);

showToast(
"Google Login Successful",
"success"
);
    }

    catch(error){

        showToast(error.message);

    }

}
window.forgotPassword = async function(){

const email =
document.getElementById("loginEmail").value.trim();

if(email===""){

showToast("Enter your email first");

return;

}

try{

await sendPasswordResetEmail(auth,email);

showToast(
"Password reset email sent",
"success"
);


}

catch(error){

showToast(error.message);

}

}
if(email==="" || password===""){
    showToast("Please enter email and password");
    return;
}

// -------------------- Logout --------------------

const logoutBtn =
  document.getElementById("logoutBtn");

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    signOut(auth);
  });
}
const logoutBtn =
document.getElementById("logoutBtn");
const logoutBtn2 = document.getElementById("logoutBtn2");

if (logoutBtn2) {
    logoutBtn2.addEventListener("click", () => {
        signOut(auth);
    });
}

// -------------------- Auth State --------------------

onAuthStateChanged(auth, async (user) => {

  currentUser = user;

  if (user) {

    document.getElementById("authSection").style.display =
      "none";

    document.getElementById("budgetSection").style.display =
      "flex";

    const userRef =
      doc(db, "users", user.uid);

    const userSnap =
      await getDoc(userRef);

    if (userSnap.exists()) {

      const data = userSnap.data();

      const nameElement =
        document.getElementById("userName");

      const phoneElement =
        document.getElementById("userPhone");

      const emailElement =
        document.getElementById("userEmail");

      if (nameElement)
        nameElement.textContent = data.name;

      if (phoneElement)
        phoneElement.textContent = data.phone;

      if (emailElement)
        emailElement.textContent = data.email;
    }

    await loadUserData();

  } else {

    document.getElementById("authSection").style.display =
      "flex";

    document.getElementById("budgetSection").style.display =
      "none";

  }

});
// -------------------- Add Transaction --------------------

window.addTransaction = async function () {

  if (!currentUser) {
    return alert("Login First");
  }

  const amount =
    parseFloat(document.getElementById("amount").value);

  const note =
    document.getElementById("note").value.trim();

  const type =
    document.getElementById("type").value;

  const category =
    document.getElementById("category").value;

  if (!amount || !note) {
    return alert("Enter valid details");
  }

  const transaction = {

    amount,
    note,
    type,
    category,

    date:
      new Date().toLocaleDateString()

  };

  try {

    await addDoc(
      collection(
        db,
        "users",
        currentUser.uid,
        "transactions"
      ),
      transaction
    );

    document.getElementById("amount").value = "";
    document.getElementById("note").value = "";

    loadUserData();

  } catch (error) {

    alert(error.message);

  }
};

// -------------------- Load Data --------------------

async function loadUserData() {

  transactions = [];

  const snapshot =
    await getDocs(
      collection(
        db,
        "users",
        currentUser.uid,
        "transactions"
      )
    );

  snapshot.forEach(doc => {

    transactions.push(doc.data());

  });

  renderTransactions();

  updateSummary();

  updateCharts();

  checkLimit();
}

// -------------------- Render Transactions --------------------

function renderTransactions() {

  const list =
    document.getElementById("transactionList");

  list.innerHTML = "";

  transactions
    .slice()
    .reverse()
    .forEach(transaction => {

      const li =
        document.createElement("li");

      li.innerHTML = `

      <div class="tx-item">

          <div>

            <strong>${transaction.note}</strong><br>

            <small>
              ${transaction.category}
            </small>

          </div>

          <div class="${transaction.type}">

            ₹${transaction.amount}

          </div>

      </div>

      `;

      list.appendChild(li);

    });

}

// -------------------- Summary --------------------

function updateSummary() {

  let income = 0;
  let expense = 0;

  transactions.forEach(transaction => {

    if (transaction.type === "income") {
      income += transaction.amount;
    }

    if (transaction.type === "expense") {
      expense += transaction.amount;
    }

  });

  document.getElementById("totalIncome")
    .textContent = income.toFixed(2);

  document.getElementById("totalExpense")
    .textContent = expense.toFixed(2);

  document.getElementById("balance")
    .textContent =
    (income - expense).toFixed(2);
}

// -------------------- Daily Limit --------------------

window.checkLimit = function () {

  const limit =
    parseFloat(
      document.getElementById("dailyLimit").value
    );

  if (!limit || limit <= 0) {
    return;
  }

  dailyLimit = limit;

  const today =
    new Date().toLocaleDateString();

  const todayExpense =
    transactions
      .filter(
        t =>
          t.type === "expense" &&
          t.date === today
      )
      .reduce(
        (sum, t) => sum + t.amount,
        0
      );

  const percentage =
    Math.min(
      (todayExpense / dailyLimit) * 100,
      100
    );

  document.getElementById(
    "limitProgressContainer"
  ).style.display = "block";

  document.getElementById(
    "limitProgress"
  ).value = percentage;

  document.getElementById(
    "limitText"
  ).textContent =
    `Used: ${percentage.toFixed(1)}%`;

  document.getElementById(
    "warning"
  ).style.display =
    todayExpense > dailyLimit
      ? "block"
      : "none";
};

// -------------------- Charts --------------------

function updateCharts() {

  const categories = [
    "Food",
    "Travel",
    "Shopping",
    "Salary",
    "Other"
  ];

  const expenseData =
    categories.map(category => {

      return transactions
        .filter(
          t =>
            t.category === category &&
            t.type === "expense"
        )
        .reduce(
          (sum, t) =>
            sum + t.amount,
          0
        );

    });

  const pieCtx =
    document.getElementById("pieChart")
      .getContext("2d");

  const barCtx =
    document.getElementById("barChart")
      .getContext("2d");

  if (pieChart) pieChart.destroy();

  pieChart = new Chart(pieCtx, {

    type: "doughnut",

    data: {

      labels: categories,

      datasets: [

        {

          data: expenseData,

          backgroundColor: [
            "#198754",
            "#0d6efd",
            "#ffc107",
            "#dc3545",
            "#6f42c1"
          ]

        }

      ]

    }

  });

  if (barChart) barChart.destroy();

  barChart = new Chart(barCtx, {

    type: "bar",

    data: {

      labels: categories,

      datasets: [

        {

          label: "Expenses",

          data: expenseData,

          backgroundColor:
            "#198754"

        }

      ]

    }

  });

}

// -------------------- PDF Download --------------------

window.downloadPDF = function () {

  const { jsPDF } = window.jspdf;

  const doc = new jsPDF();

  doc.text(
    "Smart Budget Buddy Report",
    10,
    10
  );

  let y = 20;

  transactions.forEach(transaction => {

    doc.text(

      `${transaction.date}
      | ${transaction.note}
      | ₹${transaction.amount}
      | ${transaction.category}
      | ${transaction.type}`,

      10,
      y

    );

    y += 10;

  });

  doc.save("budget-report.pdf");
};
// ================= SIDEBAR NAVIGATION =================

window.showSection = function(sectionId, element) {

  document
    .querySelectorAll(".page-section")
    .forEach(section => {
      section.style.display = "none";
    });

  const target =
    document.getElementById(sectionId);

  if (target) {
    target.style.display = "block";
  }

  document
    .querySelectorAll(".menu li")
    .forEach(item => {
      item.classList.remove("active");
    });

  if (element) {
    element.classList.add("active");
  }
};
// Default Dashboard Open

document.addEventListener("DOMContentLoaded", () => {

  const dashboard =
    document.getElementById("dashboardSection");

  if (dashboard) {
    dashboard.style.display = "block";
  }

  const savedLimit =
    localStorage.getItem("dailyLimit");

  if (savedLimit) {

    const dailyInput =
      document.getElementById("dailyLimit");

    const settingInput =
      document.getElementById("settingDailyLimit");

    if (dailyInput)
      dailyInput.value = savedLimit;

    if (settingInput)
      settingInput.value = savedLimit;
  }

});
function showToast(message,type="error"){

    const toast =
        document.getElementById("toast");

    toast.textContent = message;

    toast.className = "";

    if(type==="success"){
        toast.classList.add("success");
    }

    toast.style.display = "block";

    setTimeout(()=>{
        toast.style.display = "none";
    },3000);
    
};