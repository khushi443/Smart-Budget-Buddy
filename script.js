// -------------------- Firebase Imports --------------------
import { auth, db } from "./firebase.js";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.12.3/firebase-auth.js";
import { 
  collection, addDoc, getDocs 
} from "https://www.gstatic.com/firebasejs/10.12.3/firebase-firestore.js";

// -------------------- Global Variables --------------------
let transactions = [];
let dailyLimit = 0;
let currentUser = null;

// -------------------- Toggle Between Login & Signup --------------------
function toggleAuth(form) {
  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");

  if (form === "login") {
    loginForm.style.display = "block";
    signupForm.style.display = "none";
  } else if (form === "signup") {
    loginForm.style.display = "none";
    signupForm.style.display = "block";
  }
}
window.toggleAuth = toggleAuth; // ✅ For onclick in HTML

// -------------------- Signup Function --------------------
window.signup = async function() {
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value.trim();
  if (!email || !password) return alert("Please enter email and password.");
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    alert("✅ Signup successful! Now login.");
    toggleAuth("login");
  } catch (e) {
    alert(e.message);
  }
};

// -------------------- Login Function --------------------
window.login = async function() {
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  if (!email || !password) return alert("Please enter email and password.");
  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (e) {
    alert(e.message);
  }
};

// -------------------- Logout Function --------------------
document.getElementById("logoutBtn").onclick = () => signOut(auth);

// -------------------- Track Auth State --------------------
onAuthStateChanged(auth, (user) => {
  currentUser = user;
  const loggedIn = !!user;
  document.getElementById("authSection").style.display = loggedIn ? "none" : "block";
  document.getElementById("budgetSection").style.display = loggedIn ? "block" : "none";
  document.getElementById("logoutBtn").style.display = loggedIn ? "inline-block" : "none";

  if (loggedIn) {
    loadUserData();
  }
});

// -------------------- Add Transaction --------------------
window.addTransaction = async function() {
  if (!currentUser) return alert("Please login first.");

  const amount = parseFloat(document.getElementById("amount").value);
  const note = document.getElementById("note").value;
  const type = document.getElementById("type").value.toLowerCase();
  const category = document.getElementById("category").value;

  if (isNaN(amount) || amount <= 0 || note.trim() === "") {
    return alert("Please enter valid data.");
  }

  const tx = { amount, note, type, category, date: new Date().toLocaleDateString() };
  await addDoc(collection(db, "users", currentUser.uid, "transactions"), tx);

  document.getElementById("amount").value = "";
  document.getElementById("note").value = "";
  loadUserData();
};

// -------------------- Load User Data --------------------
async function loadUserData() {
  if (!currentUser) return;
  transactions = [];
  const snap = await getDocs(collection(db, "users", currentUser.uid, "transactions"));
  snap.forEach(doc => transactions.push(doc.data()));

  renderTransactions();
  updateSummary();
  updateCharts();
  checkLimit();
}
// -------------------- Daily Limit --------------------
window.checkLimit = function() {
  const limit = parseFloat(document.getElementById("dailyLimit").value);
  const progressContainer = document.getElementById("limitProgressContainer");
  const progressBar = document.getElementById("limitProgress");
  const progressText = document.getElementById("limitText");

  if (!isNaN(limit) && limit > 0) {
    dailyLimit = limit;
    const today = new Date().toLocaleDateString();
    const todayExpense = transactions
      .filter(t => t.type === "expense" && t.date === today)
      .reduce((s, t) => s + t.amount, 0);

    // Calculate percentage used
    const percentUsed = Math.min((todayExpense / dailyLimit) * 100, 100);
    progressBar.value = percentUsed;
    progressText.textContent = `Used: ${percentUsed.toFixed(1)}% of your daily limit`;

    // Show progress bar container
    progressContainer.style.display = "block";

    // Show warning if exceeded
    document.getElementById("warning").style.display = todayExpense > dailyLimit ? "block" : "none";
  } else {
    progressContainer.style.display = "none";
    document.getElementById("warning").style.display = "none";
  }
};


// -------------------- Render Transactions --------------------
function renderTransactions(filtered = transactions) {
  const list = document.getElementById("transactionList");
  list.innerHTML = "";
  filtered.forEach(t => {
    const li = document.createElement("li");
    li.textContent = `${t.date} - ${t.note} (${t.category}): ₹${t.amount} [${t.type}]`;
    list.appendChild(li);
  });
}

// -------------------- Summary --------------------
function updateSummary() {
  let income = 0, expense = 0;
  transactions.forEach(t => {
    if (t.type === "income") income += t.amount;
    if (t.type === "expense") expense += t.amount;
  });
  document.getElementById("totalIncome").textContent = income.toFixed(2);
  document.getElementById("totalExpense").textContent = expense.toFixed(2);
  document.getElementById("balance").textContent = (income - expense).toFixed(2);
}
// -------------------- Daily Limit --------------------
// -------------------- Daily Limit --------------------
window.checkLimit = function() {
  const limit = parseFloat(document.getElementById("dailyLimit").value);
  const progressContainer = document.getElementById("limitProgressContainer");
  const progressBar = document.getElementById("limitProgress");
  const progressText = document.getElementById("limitText");

  if (!isNaN(limit) && limit > 0) {
    dailyLimit = limit;
    const today = new Date().toLocaleDateString();
    const todayExpense = transactions
      .filter(t => t.type === "expense" && t.date === today)
      .reduce((s, t) => s + t.amount, 0);

    // Calculate percentage used
    const percentUsed = Math.min((todayExpense / dailyLimit) * 100, 100);
    progressBar.value = percentUsed;
    progressText.textContent = `Used: ${percentUsed.toFixed(1)}% of your daily limit`;

    // Show progress container
    progressContainer.style.display = "block";

    // Reset colors before applying
    progressBar.classList.remove("yellow", "red");

    // Apply color according to usage
    if (percentUsed < 60) {
      // Default green
    } else if (percentUsed < 90) {
      progressBar.classList.add("yellow");
    } else {
      progressBar.classList.add("red");
    }

    // Warning if exceeded
    document.getElementById("warning").style.display =
      todayExpense > dailyLimit ? "block" : "none";
  } else {
    progressContainer.style.display = "none";
    document.getElementById("warning").style.display = "none";
  }
};
// -------------------- Charts --------------------
let pieChart, barChart;
function updateCharts() {
  const ctxPie = document.getElementById('pieChart').getContext('2d');
  const ctxBar = document.getElementById('barChart').getContext('2d');
  const categories = ["Food", "Travel", "Shopping", "Salary", "Other"];

  const expenseData = categories.map(cat =>
    transactions.filter(t => t.category === cat && t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0)
  );

  if (pieChart) pieChart.destroy();
  pieChart = new Chart(ctxPie, {
    type: 'pie',
    data: { labels: categories, datasets: [{ label: "Expense Distribution", data: expenseData }] }
  });

  if (barChart) barChart.destroy();
  barChart = new Chart(ctxBar, {
    type: 'bar',
    data: { labels: categories, datasets: [{ label: "Expenses by Category", data: expenseData }] }
  });
}

// -------------------- Download PDF --------------------
window.downloadPDF = async function() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.text("Smart Budget Buddy Report", 10, 10);
  let y = 20;
  transactions.forEach(t => {
    doc.text(`${t.date} - ${t.note} (${t.category}): ₹${t.amount} [${t.type}]`, 10, y);
    y += 8;
  });
  doc.save("budget-report.pdf");
};
