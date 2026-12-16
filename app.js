/* =========================================================
   NEXUS INVENTORY PRO
   COMPLETE FRONTEND APPLICATION
   Products | Inventory | Sales | Suppliers | POS
   Dashboard | Analytics | Reports | Low-stock Alerts
========================================================= */

"use strict";

/* =========================================================
   1. APPLICATION DATA
========================================================= */

let products = [
    { id: 1, name: "HP EliteBook 840", sku: "HP840", category: "Electronics", price: 65000, quantity: 12, minimum: 5 },
    { id: 2, name: "Dell Latitude 5420", sku: "DL5420", category: "Electronics", price: 58000, quantity: 8, minimum: 5 },
    { id: 3, name: "Wireless Mouse", sku: "WM001", category: "Accessories", price: 1200, quantity: 25, minimum: 10 },
    { id: 4, name: "Mechanical Keyboard", sku: "MK001", category: "Accessories", price: 4500, quantity: 4, minimum: 5 },
    { id: 5, name: "Office Chair", sku: "OC001", category: "Furniture", price: 9500, quantity: 15, minimum: 5 },
    { id: 6, name: "A4 Printing Paper", sku: "PP001", category: "Stationery", price: 750, quantity: 3, minimum: 10 }
];

let sales = [
    { id: 1001, productId: 1, name: "HP EliteBook 840", quantity: 1, price: 65000, total: 65000, date: new Date().toISOString(), paymentMethod: "M-Pesa" },
    { id: 1002, productId: 3, name: "Wireless Mouse", quantity: 2, price: 1200, total: 2400, date: new Date().toISOString(), paymentMethod: "Cash" },
    { id: 1003, productId: 5, name: "Office Chair", quantity: 1, price: 9500, total: 9500, date: new Date().toISOString(), paymentMethod: "Card" }
];

let movements = [
    { id: 1, productName: "HP EliteBook 840", type: "Stock In", quantity: 12, date: new Date().toISOString() },
    { id: 2, productName: "Dell Latitude 5420", type: "Stock In", quantity: 8, date: new Date().toISOString() },
    { id: 3, productName: "Wireless Mouse", type: "Stock In", quantity: 25, date: new Date().toISOString() }
];

let suppliers = [
    { id: 1, name: "Tech Distributors Ltd", contact: "0712345678", email: "sales@techdistributors.com", products: "Electronics" },
    { id: 2, name: "Office Supplies Kenya", contact: "0723456789", email: "info@officesupplies.co.ke", products: "Stationery" }
];

let cart = [];

let nextProductId = Math.max(0, ...products.map(p => p.id)) + 1;
let nextSaleId = Math.max(0, ...sales.map(s => s.id)) + 1;
let nextMovementId = Math.max(0, ...movements.map(m => m.id)) + 1;
let nextSupplierId = Math.max(0, ...suppliers.map(s => s.id)) + 1;

let revenueChart = null;
let categoryChart = null;
let salesChart = null;
let inventoryChart = null;


/* =========================================================
   2. GENERAL HELPERS
========================================================= */

const $ = id => document.getElementById(id);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatMoney(value) {
    return "KSh " + Number(value || 0).toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(value) {
    return new Date(value).toLocaleString("en-KE", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function showToast(message) {
    let toast = $("toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.style.cssText = `
            position:fixed;
            bottom:25px;
            right:25px;
            z-index:99999;
            background:#00c8d7;
            color:#071421;
            padding:14px 22px;
            border-radius:9px;
            font-weight:600;
            box-shadow:0 5px 20px rgba(0,0,0,.3);
            transition:opacity .2s;
        `;
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.display = "block";
    toast.style.opacity = "1";

    clearTimeout(toast._timer);

    toast._timer = setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.style.display = "none", 250);
    }, 2800);
}

function openModal(id) {
    const modal = $(id);
    if (!modal) return;

    modal.style.display = "flex";
    modal.classList.add("active");
}

function closeModal(id) {
    const modal = $(id);
    if (!modal) return;

    modal.style.display = "none";
    modal.classList.remove("active");
}

function closeAllModals() {
    ["product-modal", "stock-modal", "sale-modal"].forEach(closeModal);
}

function addMovement(productName, type, quantity) {
    movements.unshift({
        id: nextMovementId++,
        productName,
        type,
        quantity: Number(quantity),
        date: new Date().toISOString()
    });
}


/* =========================================================
   3. NAVIGATION
========================================================= */

function navigateTo(page) {
    document.querySelectorAll(".page-section").forEach(section => {
        section.style.display = section.id === page ? "block" : "none";
        section.classList.toggle("active", section.id === page);
    });

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.page === page);
    });

    if (page === "analytics") drawAnalytics();
    if (page === "pos") {
        renderPOSProducts();
        renderCart();
    }
    if (page === "suppliers") renderSuppliers();

    const heading = $(page + "-title");
    if (heading) heading.textContent = page.charAt(0).toUpperCase() + page.slice(1);
}


/* =========================================================
   4. PRODUCT MANAGEMENT
========================================================= */

function openProductModal(id = null) {
    const form = $("product-form");
    if (!form) return;

    form.reset();

    if ($("product-id")) $("product-id").value = "";

    if (id !== null) {
        const product = products.find(p => p.id === Number(id));
        if (!product) return;

        $("product-id").value = product.id;
        $("product-name").value = product.name;
        $("product-sku").value = product.sku;
        $("product-category").value = product.category;
        $("product-price").value = product.price;
        $("product-quantity").value = product.quantity;
        $("product-minimum").value = product.minimum;
    }

    openModal("product-modal");
}

function editProduct(id) {
    openProductModal(id);
}

function deleteProduct(id) {
    const product = products.find(p => p.id === Number(id));
    if (!product) return;

    const hasSales = sales.some(s => s.productId === product.id);

    if (hasSales) {
        showToast("This product has sales history and cannot be deleted.");
        return;
    }

    if (!confirm(`Delete ${product.name}?`)) return;

    products = products.filter(p => p.id !== product.id);

    refreshUI();
    showToast("Product deleted successfully.");
}

function saveProduct(event) {
    event.preventDefault();

    const id = Number($("product-id")?.value || 0);
    const name = $("product-name").value.trim();
    const sku = $("product-sku").value.trim();
    const category = $("product-category").value;
    const price = Number($("product-price").value);
    const quantity = Number($("product-quantity").value);
    const minimum = Number($("product-minimum").value);

    if (!name || !sku || !category) {
        showToast("Please complete all product fields.");
        return;
    }

    if (![price, quantity, minimum].every(Number.isFinite) ||
        price < 0 || quantity < 0 || minimum < 0) {
        showToast("Enter valid product numbers.");
        return;
    }

    const duplicateSKU = products.some(p =>
        p.sku.toLowerCase() === sku.toLowerCase() && p.id !== id
    );

    if (duplicateSKU) {
        showToast("This SKU already exists.");
        return;
    }

    if (id) {
        const product = products.find(p => p.id === id);
        if (!product) return;

        const oldQuantity = product.quantity;

        Object.assign(product, {
            name, sku, category, price, quantity, minimum
        });

        if (oldQuantity !== quantity) {
            addMovement(
                name,
                quantity > oldQuantity ? "Stock In" : "Stock Out",
                Math.abs(quantity - oldQuantity)
            );
        }

        showToast("Product updated successfully.");
    } else {
        products.push({
            id: nextProductId++,
            name,
            sku,
            category,
            price,
            quantity,
            minimum
        });

        addMovement(name, "Stock In", quantity);
        showToast("Product added successfully.");
    }

    closeModal("product-modal");
    refreshUI();
}


/* =========================================================
   5. PRODUCT TABLES
========================================================= */

function renderProducts() {
    const table = $("products-table");
    if (!table) return;

    if (!products.length) {
        table.innerHTML = `<tr><td colspan="8">No products found.</td></tr>`;
        return;
    }

    table.innerHTML = products.map(product => `
        <tr>
            <td>${escapeHTML(product.name)}</td>
            <td>${escapeHTML(product.sku)}</td>
            <td>${escapeHTML(product.category)}</td>
            <td>${formatMoney(product.price)}</td>
            <td>${product.quantity}</td>
            <td>${product.minimum}</td>
            <td>
                <span class="${product.quantity <= product.minimum ? "status-low" : "status-good"}">
                    ${product.quantity <= product.minimum ? "Low Stock" : "In Stock"}
                </span>
            </td>
            <td>
                <button onclick="editProduct(${product.id})">Edit</button>
                <button onclick="deleteProduct(${product.id})">Delete</button>
            </td>
        </tr>
    `).join("");

    const recent = $("recent-products");

    if (recent) {
        recent.innerHTML = products.slice(-5).reverse().map(product => `
            <tr>
                <td>${escapeHTML(product.name)}</td>
                <td>${escapeHTML(product.category)}</td>
                <td>${product.quantity}</td>
                <td>${formatMoney(product.price)}</td>
            </tr>
        `).join("");
    }
}


/* =========================================================
   6. INVENTORY AND STOCK OPERATIONS
========================================================= */

function openStockModal() {
    const form = $("stock-form");
    if (form) form.reset();

    const select = $("stock-product");

    if (select) {
        select.innerHTML = products.map(p => `
            <option value="${p.id}">${escapeHTML(p.name)} — ${p.quantity} available</option>
        `).join("");
    }

    openModal("stock-modal");
}

function saveStockOperation(event) {
    event.preventDefault();

    const productId = Number($("stock-product").value);
    const type = $("stock-type").value;
    const quantity = Number($("stock-quantity").value);

    const product = products.find(p => p.id === productId);

    if (!product || !Number.isInteger(quantity) || quantity <= 0) {
        showToast("Enter a valid stock operation.");
        return;
    }

    const isOut = String(type).toLowerCase().includes("out");

    if (isOut && quantity > product.quantity) {
        showToast("Not enough stock available.");
        return;
    }

    product.quantity += isOut ? -quantity : quantity;

    addMovement(
        product.name,
        isOut ? "Stock Out" : "Stock In",
        quantity
    );

    closeModal("stock-modal");
    refreshUI();

    showToast("Stock operation completed.");
}

function renderInventory() {
    const table = $("movements-table");
    if (!table) return;

    table.innerHTML = movements.map(movement => `
        <tr>
            <td>${escapeHTML(movement.productName)}</td>
            <td>${escapeHTML(movement.type)}</td>
            <td>${movement.quantity}</td>
            <td>${formatDate(movement.date)}</td>
        </tr>
    `).join("");
}


/* =========================================================
   7. LOW STOCK ALERTS
========================================================= */

function getLowStockProducts() {
    return products.filter(product =>
        Number(product.quantity) <= Number(product.minimum)
    );
}

function checkLowStock() {
    const alerts = getLowStockProducts();
    const container = $("lowStockAlerts");

    if (container) {
        container.innerHTML = alerts.length
            ? alerts.map(product => `
                <div class="low-stock-item">
                    <strong>⚠ ${escapeHTML(product.name)}</strong>
                    <span>Only ${product.quantity} units remaining.</span>
                    <small>Minimum level: ${product.minimum}</small>
                </div>
            `).join("")
            : `<p>All products have sufficient stock.</p>`;
    }

    return alerts;
}


/* =========================================================
   8. SALES MANAGEMENT
========================================================= */

function openSaleModal() {
    const form = $("sale-form");
    if (form) form.reset();

    const select = $("sale-product");

    if (select) {
        select.innerHTML = products
            .filter(p => p.quantity > 0)
            .map(p => `
                <option value="${p.id}">
                    ${escapeHTML(p.name)} — ${p.quantity} available
                </option>
            `).join("");
    }

    openModal("sale-modal");
}

function saveSale(event) {
    event.preventDefault();

    const productId = Number($("sale-product").value);
    const quantity = Number($("sale-quantity").value);

    const product = products.find(p => p.id === productId);

    if (!product || !Number.isInteger(quantity) || quantity <= 0) {
        showToast("Enter a valid sale quantity.");
        return;
    }

    if (quantity > product.quantity) {
        showToast("Insufficient stock.");
        return;
    }

    product.quantity -= quantity;

    const total = product.price * quantity;

    sales.push({
        id: nextSaleId++,
        productId: product.id,
        name: product.name,
        quantity,
        price: product.price,
        total,
        date: new Date().toISOString(),
        paymentMethod: "Cash"
    });

    addMovement(product.name, "Stock Out", quantity);

    closeModal("sale-modal");
    refreshUI();

    showToast("Sale recorded successfully.");
}

function renderSales() {
    const table = $("sales-table");
    if (!table) return;

    table.innerHTML = sales.slice().reverse().map(sale => `
        <tr>
            <td>#${sale.id}</td>
            <td>${escapeHTML(sale.name)}</td>
            <td>${sale.quantity}</td>
            <td>${formatMoney(sale.price)}</td>
            <td>${formatMoney(sale.total)}</td>
            <td>${formatDate(sale.date)}</td>
        </tr>
    `).join("");
}


/* =========================================================
   9. SUPPLIER MANAGEMENT
========================================================= */

function showSupplierModal() {
    const name = prompt("Enter supplier name:");
    if (!name || !name.trim()) return;

    const contact = prompt("Enter supplier phone number:") || "N/A";
    const email = prompt("Enter supplier email:") || "N/A";
    const suppliedProducts = prompt("Enter products supplied:") || "N/A";

    suppliers.push({
        id: nextSupplierId++,
        name: name.trim(),
        contact: contact.trim(),
        email: email.trim(),
        products: suppliedProducts.trim()
    });

    renderSuppliers();
    showToast("Supplier added successfully.");
}

function renderSuppliers() {
    const table = $("suppliersTable");
    if (!table) return;

    if (!suppliers.length) {
        table.innerHTML = `<tr><td colspan="5">No suppliers registered.</td></tr>`;
        return;
    }

    table.innerHTML = suppliers.map(supplier => `
        <tr>
            <td>${escapeHTML(supplier.name)}</td>
            <td>${escapeHTML(supplier.contact)}</td>
            <td>${escapeHTML(supplier.email)}</td>
            <td>${escapeHTML(supplier.products)}</td>
            <td>
                <button onclick="editSupplier(${supplier.id})">Edit</button>
                <button onclick="deleteSupplier(${supplier.id})">Delete</button>
            </td>
        </tr>
    `).join("");
}

function editSupplier(id) {
    const supplier = suppliers.find(s => s.id === Number(id));
    if (!supplier) return;

    const name = prompt("Supplier name:", supplier.name);
    if (!name || !name.trim()) return;

    supplier.name = name.trim();
    supplier.contact = prompt("Phone number:", supplier.contact) ?? supplier.contact;
    supplier.email = prompt("Email:", supplier.email) ?? supplier.email;
    supplier.products = prompt("Products supplied:", supplier.products) ?? supplier.products;

    renderSuppliers();
    showToast("Supplier updated.");
}

function deleteSupplier(id) {
    if (!confirm("Delete this supplier?")) return;

    suppliers = suppliers.filter(s => s.id !== Number(id));

    renderSuppliers();
    showToast("Supplier deleted.");
}


/* =========================================================
   10. POINT OF SALE — PRODUCT DISPLAY
========================================================= */

function renderPOSProducts() {
    const container = $("posProducts");
    if (!container) return;

    const search = ($("posSearch")?.value || "").toLowerCase().trim();

    const filtered = products.filter(product =>
        product.quantity > 0 &&
        (
            product.name.toLowerCase().includes(search) ||
            product.sku.toLowerCase().includes(search) ||
            product.category.toLowerCase().includes(search)
        )
    );

    if (!filtered.length) {
        container.innerHTML = `<p>No available products found.</p>`;
        return;
    }

    container.innerHTML = filtered.map(product => `
        <div class="pos-product-card">
            <h3>${escapeHTML(product.name)}</h3>
            <p>${escapeHTML(product.category)}</p>
            <strong>${formatMoney(product.price)}</strong>
            <p>Available: ${product.quantity}</p>
            <button onclick="addToCart(${product.id})">
                Add to Cart
            </button>
        </div>
    `).join("");
}


/* =========================================================
   11. POINT OF SALE — CART
========================================================= */

function addToCart(id) {
    const product = products.find(p => p.id === Number(id));
    if (!product) return;

    const existing = cart.find(item => item.id === product.id);
    const requestedQuantity = existing ? existing.quantity + 1 : 1;

    if (requestedQuantity > product.quantity) {
        showToast("Not enough stock available.");
        return;
    }

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    renderCart();
}

function changeCartQuantity(id, amount) {
    const item = cart.find(i => i.id === Number(id));
    const product = products.find(p => p.id === Number(id));

    if (!item || !product) return;

    const newQuantity = item.quantity + amount;

    if (newQuantity <= 0) {
        cart = cart.filter(i => i.id !== Number(id));
    } else if (newQuantity > product.quantity) {
        showToast("Not enough stock available.");
        return;
    } else {
        item.quantity = newQuantity;
    }

    renderCart();
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== Number(id));
    renderCart();
}

function getCartTotal() {
    return cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );
}

function renderCart() {
    const container = $("cartItems");
    if (!container) return;

    if (!cart.length) {
        container.innerHTML = `<p>Your shopping cart is empty.</p>`;
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-item">
                <strong>${escapeHTML(item.name)}</strong>
                <p>${formatMoney(item.price)} each</p>

                <button onclick="changeCartQuantity(${item.id}, -1)">−</button>
                <span>${item.quantity}</span>
                <button onclick="changeCartQuantity(${item.id}, 1)">+</button>

                <span>${formatMoney(item.price * item.quantity)}</span>

                <button onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        `).join("");
    }

    const totalElement = $("cartTotal");

    if (totalElement) {
        totalElement.textContent = `Total: ${formatMoney(getCartTotal())}`;
    }
}


/* =========================================================
   12. POINT OF SALE — CHECKOUT
========================================================= */

function checkoutPOS() {
    if (!cart.length) {
        showToast("Your cart is empty.");
        return;
    }

    // Validate every item before changing stock.
    for (const item of cart) {
        const product = products.find(p => p.id === item.id);

        if (!product || product.quantity < item.quantity) {
            showToast(`Insufficient stock for ${item.name}.`);
            return;
        }
    }

    const paymentMethod = $("paymentMethod")?.value || "Cash";
    const transactionDate = new Date().toISOString();

    const total = getCartTotal();

    // Deduct stock and record each sold product.
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);

        product.quantity -= item.quantity;

        sales.push({
            id: nextSaleId++,
            productId: product.id,
            name: product.name,
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity,
            date: transactionDate,
            paymentMethod
        });

        addMovement(product.name, "Stock Out", item.quantity);
    });

    cart = [];

    renderCart();
    refreshUI();

    showToast(
        `Sale completed! ${formatMoney(total)} paid via ${paymentMethod}.`
    );
}


/* =========================================================
   13. DASHBOARD STATISTICS
========================================================= */

function renderDashboardStats() {
    const totalProducts = products.length;

    const totalStock = products.reduce(
        (sum, product) => sum + Number(product.quantity), 0
    );

    const totalRevenue = sales.reduce(
        (sum, sale) => sum + Number(sale.total), 0
    );

    const lowStock = getLowStockProducts().length;

    if ($("stat-products")) $("stat-products").textContent = totalProducts;
    if ($("stat-stock")) $("stat-stock").textContent = totalStock;
    if ($("stat-revenue")) $("stat-revenue").textContent = formatMoney(totalRevenue);
    if ($("stat-low")) $("stat-low").textContent = lowStock;
}


/* =========================================================
   14. CHART HELPERS
========================================================= */

function destroyChart(chart) {
    if (chart && typeof chart.destroy === "function") {
        chart.destroy();
    }
}

function getRevenueByDay() {
    const days = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const key = date.toISOString().slice(0, 10);

        const revenue = sales
            .filter(sale => sale.date.slice(0, 10) === key)
            .reduce((sum, sale) => sum + Number(sale.total), 0);

        days.push({
            label: date.toLocaleDateString("en-KE", { weekday: "short" }),
            revenue
        });
    }

    return days;
}

function drawDashboardCharts() {
    if (typeof Chart === "undefined") return;

    const revenueCanvas = $("revenueChart");
    const categoryCanvas = $("categoryChart");

    if (revenueCanvas) {
        destroyChart(revenueChart);

        const data = getRevenueByDay();

        revenueChart = new Chart(revenueCanvas, {
            type: "line",
            data: {
                labels: data.map(item => item.label),
                datasets: [{
                    label: "Revenue",
                    data: data.map(item => item.revenue),
                    borderColor: "#00c8d7",
                    backgroundColor: "rgba(0,200,215,.12)",
                    fill: true,
                    tension: .4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: "#cbd5e1" } }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8" } },
                    y: { ticks: { color: "#94a3b8" }, beginAtZero: true }
                }
            }
        });
    }

    if (categoryCanvas) {
        destroyChart(categoryChart);

        const categories = {};

        products.forEach(product => {
            categories[product.category] =
                (categories[product.category] || 0) + product.quantity;
        });

        categoryChart = new Chart(categoryCanvas, {
            type: "doughnut",
            data: {
                labels: Object.keys(categories),
                datasets: [{
                    data: Object.values(categories),
                    backgroundColor: [
                        "#00c8d7",
                        "#3978e8",
                        "#9b72cf",
                        "#f0ad4e",
                        "#35b779",
                        "#e66b83"
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: "#cbd5e1" } }
                }
            }
        });
    }
}

function drawAnalytics() {
    if (typeof Chart === "undefined") return;

    const salesCanvas = $("salesChart");
    const inventoryCanvas = $("inventoryChart");

    if (salesCanvas) {
        destroyChart(salesChart);

        const data = getRevenueByDay();

        salesChart = new Chart(salesCanvas, {
            type: "bar",
            data: {
                labels: data.map(item => item.label),
                datasets: [{
                    label: "Sales Revenue",
                    data: data.map(item => item.revenue),
                    backgroundColor: "#00c8d7",
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: "#cbd5e1" } }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8" } },
                    y: { ticks: { color: "#94a3b8" }, beginAtZero: true }
                }
            }
        });
    }

    if (inventoryCanvas) {
        destroyChart(inventoryChart);

        inventoryChart = new Chart(inventoryCanvas, {
            type: "bar",
            data: {
                labels: products.map(p => p.name),
                datasets: [{
                    label: "Available Stock",
                    data: products.map(p => p.quantity),
                    backgroundColor: "#3978e8",
                    borderRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: "y",
                plugins: {
                    legend: { labels: { color: "#cbd5e1" } }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8" }, beginAtZero: true },
                    y: { ticks: { color: "#94a3b8" } }
                }
            }
        });
    }
}


/* =========================================================
   15. REPORTS AND CSV EXPORTS
========================================================= */

function downloadCSV(filename, rows) {
    if (!rows.length) {
        showToast("There is no data to export.");
        return;
    }

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
}

function exportProducts() {
    const rows = [
        ["Name", "SKU", "Category", "Price", "Quantity", "Minimum Stock"],
        ...products.map(p => [
            p.name, p.sku, p.category, p.price, p.quantity, p.minimum
        ])
    ];

    downloadCSV("nexus-products.csv", rows);
}

function exportSales() {
    const rows = [
        ["Sale ID", "Product", "Quantity", "Unit Price", "Total", "Date", "Payment"],
        ...sales.map(s => [
            s.id, s.name, s.quantity, s.price, s.total, s.date,
            s.paymentMethod || "Cash"
        ])
    ];

    downloadCSV("nexus-sales.csv", rows);
}

function renderReports() {
    const revenue = sales.reduce((sum, s) => sum + Number(s.total), 0);
    const stockValue = products.reduce(
        (sum, p) => sum + Number(p.price) * Number(p.quantity), 0
    );

    if ($("report-revenue")) $("report-revenue").textContent = formatMoney(revenue);
    if ($("report-stock-value")) $("report-stock-value").textContent = formatMoney(stockValue);
    if ($("report-products")) $("report-products").textContent = products.length;
    if ($("report-low-stock")) $("report-low-stock").textContent = getLowStockProducts().length;
}


/* =========================================================
   16. REFRESH ALL APPLICATION VIEWS
========================================================= */

function refreshUI() {
    renderProducts();
    renderInventory();
    renderSales();
    renderSuppliers();
    renderDashboardStats();
    renderReports();
    checkLowStock();

    drawDashboardCharts();

    // Keep POS in sync with inventory changes.
    renderPOSProducts();
    renderCart();
}


/* =========================================================
   17. EVENT LISTENERS
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    // Navigation
    document.querySelectorAll(".nav-item[data-page]").forEach(button => {
        button.addEventListener("click", () => {
            navigateTo(button.dataset.page);
        });
    });

    // Forms
    $("product-form")?.addEventListener("submit", saveProduct);
    $("stock-form")?.addEventListener("submit", saveStockOperation);
    $("sale-form")?.addEventListener("submit", saveSale);

    // Modal close buttons
    document.querySelectorAll("[data-close-modal]").forEach(button => {
        button.addEventListener("click", () => {
            closeModal(button.dataset.closeModal);
        });
    });

    document.querySelectorAll(".modal").forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) {
                closeModal(modal.id);
            }
        });
    });

    // Initial rendering
    refreshUI();

    // Start on dashboard
    navigateTo("dashboard");

    console.log("NEXUS INVENTORY PRO initialized successfully.");
});
