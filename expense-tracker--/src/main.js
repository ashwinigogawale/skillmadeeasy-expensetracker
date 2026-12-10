import './style.css'

let transactions = [];
let editingTransactionId = null;
const TRANSACTIONS_STORAGE_KEY = 'expense-tracker-transactions';
const form = document.getElementById('expenseForm');
const formTitle = document.getElementById('form-title');
const submitButton = document.getElementById('submit-transaction');
const cancelEditButton = document.getElementById('cancel-edit');
const searchInput = document.getElementById('search');
const typeFilter = document.getElementById('type-filter');
const categoryFilter = document.getElementById('category-filter');
const currencyButton = document.getElementById('loadcurrency');
const currencyResult = document.getElementById('currencyResult');

form.addEventListener('submit', function (event) {
    event.preventDefault();
    const title = document.getElementById('title').value.trim();
    const amount = Number(document.getElementById('amount').value);
    const type = document.getElementById('type').value;
    const category = document.getElementById('category').value;

    if (!title || !Number.isFinite(amount) || amount <= 0) {
        alert('Please fill in all fields with valid values.');
        return;
    }

    if (editingTransactionId !== null) {
        const transaction = transactions.find(item => item.id === editingTransactionId);
        if (!transaction) {
            throw new Error('The transaction being edited could not be found.');
        }
        Object.assign(transaction, { title, amount, type, category });
    } else {
        transactions.push({
            id: Date.now(),
            title,
            amount,
            type,
            category
        });
    }

    saveTransactions();
    cancelEdit();
    updateDashboard();
});

cancelEditButton.addEventListener('click', cancelEdit);
searchInput.addEventListener('input', updateDashboard);
typeFilter.addEventListener('change', updateDashboard);
categoryFilter.addEventListener('change', updateDashboard);

function updateDashboard() {
    const income = transactions
        .filter(transaction => transaction.type === 'income')
        .reduce((total, transaction) => total + transaction.amount, 0);
    const expenses = transactions
        .filter(transaction => transaction.type === 'expense')
        .reduce((total, transaction) => total + transaction.amount, 0);

    document.getElementById('balance').textContent = `rs ${(income - expenses).toFixed(2)}`;
    document.getElementById('income-amount').textContent = `rs ${income.toFixed(2)}`;
    document.getElementById('expenses-amount').textContent = `rs ${expenses.toFixed(2)}`;

    displayTransactions();
}

function displayTransactions() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedType = typeFilter.value;
    const selectedCategory = categoryFilter.value;
    const visibleTransactions = transactions.filter(transaction =>
        (transaction.title.toLowerCase().includes(searchTerm) ||
            transaction.category.toLowerCase().includes(searchTerm)) &&
        (!selectedType || transaction.type === selectedType) &&
        (!selectedCategory || transaction.category === selectedCategory)
    );
    const transactionList = document.getElementById('transaction');
    transactionList.replaceChildren();

    if (visibleTransactions.length === 0) {
        transactionList.textContent = 'No transactions found.';
        return;
    }

    visibleTransactions.forEach(transaction => {
        const row = document.createElement('div');
        row.className = 'transaction';

        const details = document.createElement('span');
        details.textContent = `${transaction.title} - ${transaction.category}`;

        const amount = document.createElement('span');
        const sign = transaction.type === 'income' ? '+' : '-';
        amount.textContent = `${sign}rs ${transaction.amount.toFixed(2)}`;

        const actions = document.createElement('div');
        actions.className = 'transaction-actions';

        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.textContent = 'Edit';
        editButton.addEventListener('click', function () {
            editTransaction(transaction.id);
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.textContent = 'Delete';
        deleteButton.addEventListener('click', function () {
            window.deleteTransaction(transaction.id);
        });

        actions.append(editButton, deleteButton);
        row.append(details, amount, actions);
        transactionList.append(row);
    });
}

function editTransaction(id) {
    const transaction = transactions.find(item => item.id === id);
    if (!transaction) {
        throw new Error('The transaction to edit could not be found.');
    }

    editingTransactionId = id;
    document.getElementById('title').value = transaction.title;
    document.getElementById('amount').value = transaction.amount;
    document.getElementById('type').value = transaction.type;
    document.getElementById('category').value = transaction.category;
    formTitle.textContent = 'Edit Transaction';
    submitButton.textContent = 'Save Changes';
    cancelEditButton.hidden = false;
    document.getElementById('title').focus();
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function cancelEdit() {
    editingTransactionId = null;
    form.reset();
    formTitle.textContent = 'Add Transaction';
    submitButton.textContent = 'Add Transaction';
    cancelEditButton.hidden = true;
}

function saveTransactions() {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
}

function loadTransactions() {
    const savedTransactions = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (savedTransactions) {
        const parsedTransactions = JSON.parse(savedTransactions);
        if (!Array.isArray(parsedTransactions)) {
            throw new TypeError('Saved transactions must be an array.');
        }
        transactions = parsedTransactions;
    }

    updateDashboard();
}

window.deleteTransaction = function (id) {
    if (editingTransactionId === id) {
        cancelEdit();
    }
    transactions = transactions.filter(transaction => transaction.id !== id);
    saveTransactions();
    updateDashboard();
};

currencyButton.addEventListener('click', async function () {
    currencyResult.textContent = 'Loading currency rates...';
    currencyButton.disabled = true;

    try {
        const response = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR');
        if (!response.ok) {
            throw new Error(`Unable to fetch currency rates. HTTP status: ${response.status}`);
        }
        const data = await response.json();
        currencyResult.textContent = `1 USD = ${data.rates.INR} INR`;
    } catch (error) {
        currencyResult.textContent = `Error loading currency rates: ${error.message}`;
    } finally {
        currencyButton.disabled = false;
    }
});

loadTransactions();
