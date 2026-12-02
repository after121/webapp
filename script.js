/* 1. Supabase 연결 설정 */
const SUPABASE_URL = "https://ihtuygclxvtqaabkpcii.supabase.co";
const SUPABASE_KEY = "sb_publishable_DU8_UcnEkUbCng04WyJFjQ_-wowGmU0";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* 2. HTML 요소 가져오기 */
const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const authTitle = document.getElementById("auth-title");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authButton = document.getElementById("auth-button");
const authSwitchButton = document.getElementById("auth-switch-button");
const authSwitchText = document.getElementById("auth-switch-text");
const authMessage = document.getElementById("auth-message");
const logoutButton = document.getElementById("logout-button");
const userEmail = document.getElementById("user-email");

const dateInput = document.getElementById("date");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const contentInput = document.getElementById("content");
const amountInput = document.getElementById("amount");
const addButton = document.getElementById("add-button");
const transactionList = document.getElementById("transaction-list");
const transactionCount = document.getElementById("transaction-count");
const deleteAllButton = document.getElementById("delete-all-button");
const totalIncome = document.getElementById("total-income");
const totalExpense = document.getElementById("total-expense");
const totalBalance = document.getElementById("total-balance");
const balanceWarning = document.getElementById("balance-warning");

/* 3. 상태 및 카테고리 설정 */
let isSignUpMode = false;
let currentUser = null;
let transactions = [];
let isLoadingTransactions = false;

const categoryData = {
    "수입": [
        { name: "월급", emoji: "💼" },
        { name: "용돈", emoji: "💰" },
        { name: "기타", emoji: "📌" }
    ],
    "지출": [
        { name: "식비", emoji: "🍚" },
        { name: "교통", emoji: "🚌" },
        { name: "쇼핑", emoji: "🛍️" },
        { name: "생활", emoji: "🏠" },
        { name: "기타", emoji: "📌" }
    ]
};

/* 4. 로그인 / 회원가입 화면 전환 */
authSwitchButton.addEventListener("click", function() {
    isSignUpMode = !isSignUpMode;
    authMessage.textContent = "";
    authPassword.value = "";

    if (isSignUpMode) {
        authTitle.textContent = "회원가입";
        authButton.textContent = "회원가입";
        authSwitchText.textContent = "이미 회원이신가요?";
        authSwitchButton.textContent = "로그인";
    } else {
        authTitle.textContent = "로그인";
        authButton.textContent = "로그인";
        authSwitchText.textContent = "아직 회원이 아니신가요?";
        authSwitchButton.textContent = "회원가입";
    }
});

/* 5. 회원가입 / 로그인 실행 */
function getAuthErrorMessage(errorMessage) {
    if (!errorMessage) return "";
    const message = errorMessage.toLowerCase();

    if (message.includes("invalid login credentials")) {
        return "이메일 또는 비밀번호가 틀렸습니다.";
    }
    if (message.includes("user already registered")) {
        return "이미 가입한 이메일입니다.";
    }
    if (message.includes("password should be at least 6 characters")) {
        return "비밀번호는 6자 이상 입력해주세요.";
    }
    return errorMessage;
}

authButton.addEventListener("click", async function() {
    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
        authMessage.style.color = "#dc2626";
        authMessage.textContent = "이메일과 비밀번호를 모두 입력해주세요";
        return;
    }

    authButton.disabled = true;
    authButton.textContent = "처리 중...";
    authMessage.textContent = "";

    try {
        if (isSignUpMode) {
            const { data, error } = await db.auth.signUp({ email, password });
            if (error) throw error;

            authMessage.style.color = "#2563eb";
            authMessage.textContent = !data.session
                ? "회원가입이 완료되었습니다. 이메일 인증을 완료한 후 로그인해주세요."
                : "회원가입이 완료되었습니다.";
        } else {
            const { error } = await db.auth.signInWithPassword({ email, password });
            if (error) throw error;
        }
    } catch (error) {
        authMessage.style.color = "#dc2626";
        authMessage.textContent = getAuthErrorMessage(error.message);
    } finally {
        authButton.disabled = false;
        authButton.textContent = isSignUpMode ? "회원가입" : "로그인";
    }
});

/* 6. 로그아웃 */
logoutButton.addEventListener("click", async function() {
    if (!confirm("로그아웃하시겠습니까?")) return;
    const { error } = await db.auth.signOut();
    if (error) alert("로그아웃에 실패했습니다: " + error.message);
});

/* 7. 로그인 상태 확인 및 화면 전환 */
function showLoginScreen() {
    authSection.style.display = "block";
    appSection.style.display = "none";
    currentUser = null;
    transactions = [];
    isLoadingTransactions = false;
    renderTransactions();
    authMessage.textContent = "";
}

async function showAppScreen(user) {
    currentUser = user;
    authSection.style.display = "none";
    appSection.style.display = "block";
    userEmail.textContent = user.email || "";

    setTodayDate();
    updateCategories();
    await loadTransactions();
}

db.auth.onAuthStateChange(function(event, session) {
    if (session && session.user) {
        showAppScreen(session.user);
    } else {
        showLoginScreen();
    }
});

/* 8. 날짜 / 카테고리 / 금액 포맷 */
function setTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    dateInput.value = `${year}-${month}-${day}`;
}

function updateCategories() {
    const categories = categoryData[typeInput.value];
    categoryInput.innerHTML = "";
    categories.forEach(function(category) {
        const option = document.createElement("option");
        option.value = category.name;
        option.textContent = `${category.emoji} ${category.name}`;
        categoryInput.appendChild(option);
    });
}
typeInput.addEventListener("change", updateCategories);

function formatMoney(amount) {
    return Number(amount).toLocaleString("ko-KR") + "원";
}

/* 9. 요약 및 건수 계산 */
function updateSummary() {
    let income = 0;
    let expense = 0;
    transactions.forEach(function(t) {
        if (t.type === "수입") income += t.amount;
        else if (t.type === "지출") expense += t.amount;
    });

    const balance = income - expense;
    totalIncome.textContent = formatMoney(income);
    totalExpense.textContent = formatMoney(expense);
    totalBalance.textContent = formatMoney(balance);
    balanceWarning.style.display = balance < 0 ? "block" : "none";
}

function updateTransactionCount() {
    const totalCount = transactions.length;
    const incomeCount = transactions.filter(t => t.type === "수입").length;
    const expenseCount = transactions.filter(t => t.type === "지출").length;
    transactionCount.textContent = `내역 총 ${totalCount}건 - 수입 ${incomeCount}건, 지출 ${expenseCount}건`;
}

/* 10. 내역 목록 조회 및 화면 렌더링 */
async function loadTransactions() {
    if (!currentUser) return;

    isLoadingTransactions = true;
    renderTransactions();

    try {
        const { data, error } = await db
            .from("transactions")
            .select("*")
            .eq("user_id", currentUser.id)
            .order("date", { ascending: false });

        if (error) {
            alert("내역을 불러오는 중 오류가 발생했습니다: " + error.message);
            return;
        }

        transactions = data || [];
    } finally {
        isLoadingTransactions = false;
        renderTransactions();
    }
}

function renderTransactions() {
    transactionList.innerHTML = "";

    // 불러오는 중일 때는 로딩 문구만 표시 ('아직 내역이 없어요'와 겹치지 않음)
    if (isLoadingTransactions) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.className = "empty-message";
        cell.textContent = "⏳ 불러오는 중...";
        row.appendChild(cell);
        transactionList.appendChild(row);
        return;
    }

    const sortedTransactions = [...transactions].sort((a, b) => b.date.localeCompare(a.date));

    if (sortedTransactions.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.className = "empty-message";
        cell.textContent = "아직 내역이 없어요";
        row.appendChild(cell);
        transactionList.appendChild(row);
    } else {
        sortedTransactions.forEach(function(transaction) {
            const row = document.createElement("tr");

            const dateCell = document.createElement("td");
            dateCell.textContent = transaction.date;

            const typeCell = document.createElement("td");
            typeCell.textContent = transaction.type;

            const categoryCell = document.createElement("td");
            const category = categoryData[transaction.type].find(item => item.name === transaction.category);
            categoryCell.textContent = category ? `${category.emoji} ${category.name}` : transaction.category;

            const contentCell = document.createElement("td");
            contentCell.textContent = transaction.description || transaction.content || "";

            const amountCell = document.createElement("td");
            if (transaction.type === "수입") {
                amountCell.textContent = `+${formatMoney(transaction.amount)}`;
                amountCell.className = "income";
            } else {
                amountCell.textContent = `-${formatMoney(transaction.amount)}`;
                amountCell.className = "expense";
            }

            const deleteCell = document.createElement("td");
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "삭제";
            deleteButton.className = "delete-button";
deleteButton.addEventListener("click", () => deleteTransaction(transaction.id));
deleteCell.appendChild(deleteButton);
row.appendChild(dateCell);
row.appendChild(typeCell);
row.appendChild(categoryCell);
row.appendChild(contentCell);
row.appendChild(amountCell);
row.appendChild(deleteCell);
transactionList.appendChild(row);
});
}
updateSummary();
updateTransactionCount();
}
/* 11. 내역 추가 및 삭제 */
addButton.addEventListener("click", async function() {
if (!currentUser) {
alert("로그인이 필요합니다.");
return;
}
const date = dateInput.value;
const type = typeInput.value;
const category = categoryInput.value;
const memo = contentInput.value.trim();
const amount = Number(amountInput.value);
if (!date || !type || !category || !memo || !amountInput.value || amount <= 0) {
alert("모든 항목을 입력해주세요.");
return;
}
const originalButtonText = addButton.textContent;
addButton.disabled = true;
addButton.textContent = "저장 중...";
try {
const { error } = await db
.from("transactions")
.insert([{
user_id: currentUser.id,
date: date,
type: type,
category: category,
description: memo,
amount: amount
}]);
if (error) throw error;
await loadTransactions();
contentInput.value = "";
amountInput.value = "";
contentInput.focus();
} catch (error) {
alert("내역을 추가하는 중 오류가 발생했습니다: " + error.message);
} finally {
addButton.disabled = false;
addButton.textContent = originalButtonText;
}
});
// 개별 내역 삭제 (id 기준)
async function deleteTransaction(id) {
if (!currentUser) {
alert("로그인이 필요합니다.");
return;
}
try {
const { error } = await db
.from("transactions")
.delete()
.eq("id", id);
if (error) throw error;
await loadTransactions();
} catch (error) {
alert("내역을 삭제하는 중 오류가 발생했습니다: " + error.message);
}
}
// 전체 내역 삭제 (현재 로그인한 사용자의 내역만 삭제)
deleteAllButton.addEventListener("click", async function() {
if (!currentUser) {
alert("로그인이 필요합니다.");
return;
}
if (transactions.length === 0) {
alert("삭제할 내역이 없습니다.");
return;
}
if (!confirm("모든 내역을 삭제하시겠습니까?")) return;
deleteAllButton.disabled = true;
deleteAllButton.textContent = "삭제 중...";
try {
const { error } = await db
.from("transactions")
.delete()
.eq("user_id", currentUser.id);
if (error) throw error;
await loadTransactions();
alert("모든 내역이 삭제되었습니다.");
} catch (error) {
alert("전체 내역을 삭제하는 중 오류가 발생했습니다: " + error.message);
} finally {
deleteAllButton.disabled = false;
deleteAllButton.textContent = "전체 지우기";
}
});
/* 12. 초기 로그인 상태 확인 */
async function checkLoginSession() {
const { data, error } = await db.auth.getSession();
if (error) {
console.error("로그인 상태 확인 오류:", error.message);
showLoginScreen();
return;
}
if (data.session) showAppScreen(data.session.user);
else showLoginScreen();
}
checkLoginSession();