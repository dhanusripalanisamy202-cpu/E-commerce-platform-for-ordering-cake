// c:\xampp\htdocs\Dhanu_cakes\js\app.js

document.addEventListener("DOMContentLoaded", () => {
    // State
    window.appState = {
        user: null,
        role: null,
        cakes: [],
        currentOrder: null,
        adminOrders: []
    };

    // Elements
    const views = document.querySelectorAll('.spa-section');
    const navLinks = document.getElementById('nav-links');
    const navBar = document.getElementById('navbar');
    const userNameDisplay = document.getElementById('nav-user-name');
    const loader = document.getElementById('loader');

    // Init
    checkSession();

    // DOM Events
    document.getElementById('logout-btn')?.addEventListener('click', logout);
    document.getElementById('go-to-register')?.addEventListener('click', (e) => { e.preventDefault(); navigateTo('register-section'); });
    document.getElementById('go-to-login')?.addEventListener('click', (e) => { e.preventDefault(); navigateTo('login-section'); });
    document.getElementById('back-to-browse')?.addEventListener('click', () => navigateTo('browse-cakes-section'));

    // Modals
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', closeAllModals);
    });

    // Form Submissions
    document.getElementById('login-form')?.addEventListener('submit', handleLogin);
    document.getElementById('register-form')?.addEventListener('submit', handleRegister);
    document.getElementById('custom-cake-form')?.addEventListener('submit', handleCustomCake);

    // Navigation and Routing
    window.navigateTo = function (sectionId) {
        views.forEach(view => {
            view.classList.remove('active-section');
            if (view.id === sectionId) {
                view.classList.add('active-section');
            }
        });

        // Contextual loads
        if (sectionId === 'admin-dashboard-section') loadAdminStats();
        if (sectionId === 'admin-cakes-section') loadAdminCakes();
        if (sectionId === 'admin-orders-section') loadAdminOrders();

        if (sectionId === 'user-dashboard-section') loadUserDashboard();
        if (sectionId === 'browse-cakes-section') loadPublicCakes();
    };

    function updateNav() {
        navBar.classList.remove('hidden');
        navLinks.innerHTML = '';
        if (appState.role === 'admin') {
            userNameDisplay.innerText = "Admin Panel";
            navLinks.innerHTML = `
                <li onclick="navigateTo('admin-dashboard-section')">Dashboard</li>
                <li onclick="navigateTo('admin-cakes-section')">Cakes</li>
                <li onclick="navigateTo('admin-orders-section')">Orders</li>
            `;
        } else if (appState.role === 'user') {
            userNameDisplay.innerText = `Hi, ${appState.user.name}`;
            navLinks.innerHTML = `
                <li onclick="navigateTo('browse-cakes-section')">Browse Cakes</li>
                <li onclick="navigateTo('user-dashboard-section')">My Dashboard</li>
                <li onclick="navigateTo('custom-cakes-section')">Custom Cakes</li>
            `;
        } else {
            navBar.classList.add('hidden');
        }
    }

    // API Helpers
    async function apiCall(url, data = null, isUpload = false, isFormDataObj = false) {
        showLoader();
        try {
            let options = { method: data ? 'POST' : 'GET' };
            if (data) {
                if (isFormDataObj) {
                    options.body = data; // Post FormData exactly as it is
                } else if (isUpload) {
                    let fd = new FormData();
                    for (let k in data) fd.append(k, data[k]);
                    options.body = fd;
                } else {
                    let params = new URLSearchParams(data);
                    options.body = params;
                    options.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
                }
            }
            const res = await fetch(`api/${url}`, options);
            const json = await res.json();
            hideLoader();
            return json;
        } catch (e) {
            hideLoader();
            console.error("API Error", e);
            alert("Network error occurred");
        }
    }

    function showLoader() { loader.classList.remove('hidden'); }
    function hideLoader() { loader.classList.add('hidden'); }

    // Authentication
    async function checkSession() {
        const res = await apiCall('auth.php', { action: 'check_session' });
        if (res && res.status === 'success') {
            appState.role = res.role;
            appState.user = res.user;
            updateNav();
            navigateTo(res.role === 'admin' ? 'admin-dashboard-section' : 'user-dashboard-section');
        } else {
            navigateTo('login-section');
        }
    }

    async function handleLogin(e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const data = Object.fromEntries(fd.entries());
        data.action = 'login';

        const res = await apiCall('auth.php', data);
        if (res.status === 'success') {
            appState.role = res.role;
            appState.user = res.user;
            updateNav();
            navigateTo(res.role === 'admin' ? 'admin-dashboard-section' : 'browse-cakes-section');
            e.target.reset();
        } else {
            alert(res.message);
        }
    }

    async function handleRegister(e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const data = Object.fromEntries(fd.entries());
        data.action = 'register';

        const res = await apiCall('auth.php', data);
        if (res.status === 'success') {
            alert("Registration successful! Please login.");
            navigateTo('login-section');
            e.target.reset();
        } else {
            alert(res.message);
        }
    }

    async function logout() {
        await apiCall('auth.php', { action: 'logout' });
        appState.role = null;
        appState.user = null;
        updateNav();
        navigateTo('login-section');
    }

    // --- User Flow (Cakes & Ordering) ---
    async function loadPublicCakes() {
        const res = await apiCall('cakes.php');
        if (res.status === 'success') {
            appState.cakes = res.cakes;
            renderCakes(res.cakes, 'explore-cakes-grid', true);
        }
    }

    const FALLBACK_CAKE_IMAGE = "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%23f8e8ee' width='400' height='300'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23b56576' font-family='sans-serif' font-size='20'%3ENo Image%3C/text%3E%3C/svg%3E";

    function resolveCakeImage(image) {
        if (!image) return FALLBACK_CAKE_IMAGE;
        return image.replace(/^\.\.\//, '');
    }

    function renderCakes(cakes, containerId, forUser = false) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        if (cakes.length === 0) container.innerHTML = '<p>No cakes found.</p>';

        cakes.forEach(cake => {
            const path = resolveCakeImage(cake.image);
            const html = `
                <div class="cake-card">
                    <img src="${path}" alt="${cake.flavour}" onerror="this.onerror=null;this.src='${FALLBACK_CAKE_IMAGE}';">
                    <div class="cake-info">
                        <h3>${cake.flavour}</h3>
                        <div class="price">₹${cake.price} / kg</div>
                        <p>${truncateString(cake.description, 60)}</p>
                        ${forUser ? `<button class="btn btn-outline w-100" onclick="viewCakeDetails(${cake.cake_id})">View Cake</button>` : ''}
                    </div>
                </div>
            `;
            container.innerHTML += html;
        });
    }

    window.viewCakeDetails = function (id) {
        const cake = appState.cakes.find(c => parseInt(c.cake_id) === id);
        if (!cake) return;

        const container = document.getElementById('cake-details-container');
        const imgPath = resolveCakeImage(cake.image);

        container.innerHTML = `
            <div style="display:flex; flex-wrap:wrap; gap:2rem;">
                <div style="flex:1; min-width:300px;">
                    <img src="${imgPath}" style="width:100%; border-radius:12px; height:auto; max-height:400px; object-fit:cover;" alt="cake" onerror="this.onerror=null;this.src='${FALLBACK_CAKE_IMAGE}';">
                </div>
                <div style="flex:1; min-width:300px; display:flex; flex-direction:column; justify-content:center;">
                    <h2 style="font-size:2rem; color:var(--dark); margin-bottom:1rem;">${cake.flavour}</h2>
                    <p style="color:var(--gray); margin-bottom:1.5rem; font-size:1.1rem; line-height:1.6;">${cake.description}</p>
                    <h3 style="color:var(--primary); font-size:1.8rem; margin-bottom:1.5rem;">₹${cake.price} <span style="font-size:1rem; color:var(--gray);">per kg</span></h3>
                    
                    <div style="display:flex; gap:1rem; margin-bottom:1.5rem;">
                        <div class="form-group" style="flex:1;">
                            <label>Weight in KG</label>
                            <input type="number" id="detail-kg" step="0.5" value="1" min="0.5">
                        </div>
                        <div class="form-group" style="flex:1;">
                            <label>Quantity</label>
                            <input type="number" id="detail-qty" value="1" min="1">
                        </div>
                    </div>
                    <div class="form-group mb-4">
                        <label>Special Message on Cake (optional)</label>
                        <input type="text" id="detail-msg" placeholder="Happy Birthday...">
                    </div>
                    
                    <button class="btn btn-primary btn-large w-100" onclick="initOrder(${cake.cake_id}, ${cake.price}, '${cake.flavour}')">Order Now</button>
                </div>
            </div>
        `;
        navigateTo('cake-details-section');
    };

    window.initOrder = function (cakeId, pricePerKg, flavour) {
        const kg = document.getElementById('detail-kg').value;
        const qty = document.getElementById('detail-qty').value;
        const msg = document.getElementById('detail-msg').value;

        if (parseFloat(kg) <= 0 || parseInt(qty) <= 0 || isNaN(kg) || isNaN(qty)) {
            alert("Please Enter valid Weight and Quantity to place an order.");
            return;
        }

        const totalAmount = parseFloat(kg) * parseFloat(qty) * parseFloat(pricePerKg);

        appState.currentOrder = {
            cake_id: cakeId,
            flavour: flavour,
            kg: kg,
            quantity: qty,
            message: msg,
            price: pricePerKg,
            amount: totalAmount
        };

        const modalBody = document.getElementById('order-modal-body');
        modalBody.innerHTML = `
            <div class="glass-card mb-4" style="background:#f9f9f9; text-align:left;">
                <p><strong>Cake:</strong> ${flavour}</p>
                <p><strong>Weight:</strong> ${kg} KG &times; ${qty} Piece(s)</p>
                <p><strong>Message:</strong> ${msg || 'None'}</p>
                <hr style="margin:1rem 0; border-top:1px solid #ddd;">
                <h3 style="text-align:right;">Total: ₹${totalAmount.toFixed(2)}</h3>
            </div>
            <div class="form-group text-left" style="text-align:left;">
                <label>Confirm Delivery Address</label>
                <textarea id="order-address" rows="3">${appState.user.address}</textarea>
            </div>
            <button class="btn btn-primary w-100" onclick="proceedToPayment()">Proceed to Payment</button>
        `;
        document.getElementById('order-modal').classList.remove('hidden');
    };

    window.proceedToPayment = function () {
        document.getElementById('order-modal').classList.add('hidden');
        document.getElementById('pay-amount-display').innerText = `₹${appState.currentOrder.amount.toFixed(2)}`;
        document.getElementById('payment-btn-amount').innerText = `₹${appState.currentOrder.amount.toFixed(2)}`;
        document.getElementById('payment-modal').classList.remove('hidden');
    };

    // Payment Logic
    let selectedPaymentMethod = "UPI";
    document.querySelectorAll('.pay-method-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.pay-method-btn').forEach(b => b.classList.remove('active'));
            const target = e.currentTarget;
            target.classList.add('active');
            selectedPaymentMethod = target.getAttribute('data-method');

            const upiContainer = document.getElementById('upi-input-container');
            if (selectedPaymentMethod === 'UPI') upiContainer.classList.remove('hidden');
            else upiContainer.classList.add('hidden');
        });
    });

    document.getElementById('confirm-payment-btn').addEventListener('click', async () => {
        if (selectedPaymentMethod === 'UPI' && !document.getElementById('upi-id').value) {
            alert('Please enter your UPI ID'); return;
        }

        // 1. Save order to orders table
        const orderData = {
            action: 'add',
            ...appState.currentOrder
        };
        const orderRes = await apiCall('orders.php', orderData);

        if (orderRes.status === 'success') {
            const order_id = orderRes.order_id;
            // 2. Save payment
            const payRes = await apiCall('payments.php', {
                action: 'pay',
                order_id: order_id,
                amount: appState.currentOrder.amount,
                payment_method: selectedPaymentMethod
            });

            if (payRes.status === 'success') {
                closeAllModals();
                showSuccessSequence(order_id);
            } else {
                alert('Payment integration failed: ' + payRes.message);
            }
        } else {
            alert('Order creation failed: ' + orderRes.message);
        }
    });

    function showSuccessSequence(orderId) {
        navigateTo('order-success-section');
        document.getElementById('success-details').innerHTML = `
            <p><strong>Order ID:</strong> #${orderId}</p>
            <p><strong>Flavour:</strong> ${appState.currentOrder.flavour}</p>
            <p><strong>Amount Paid:</strong> ₹${appState.currentOrder.amount.toFixed(2)}</p>
        `;
        createConfetti();
    }

    async function loadUserDashboard() {
        // Fetch User Orders
        const res = await apiCall('orders.php', { action: 'get' });
        if (res.status === 'success') {
            const orders = res.orders;
            let total = orders.length;
            let pending = orders.filter(o => o.status === 'Pending').length;
            let delivered = orders.filter(o => o.status === 'Delivered').length;

            document.getElementById('user-stats').innerHTML = `
                <div class="stat-card"><h3>Total Orders</h3><div class="value">${total}</div></div>
                <div class="stat-card"><h3>Pending</h3><div class="value">${pending}</div></div>
                <div class="stat-card"><h3>Delivered</h3><div class="value">${delivered}</div></div>
            `;

            const list = document.getElementById('user-orders-list');
            list.innerHTML = '';
            if (orders.length === 0) list.innerHTML = '<p>No orders yet.</p>';

            orders.forEach(o => {
                let badgeClass = o.status.toLowerCase();
                if (badgeClass.includes('delivery')) badgeClass = 'delivery';
                list.innerHTML += `
                    <div class="glass-card mb-4" style="margin-bottom:1rem;">
                        <div class="flex-between">
                            <h4>Order #${o.order_id} - ${o.flavour} <span class="badge ${badgeClass}">${o.status}</span></h4>
                            <span style="font-weight:bold; color:var(--primary);">₹${o.amount}</span>
                        </div>
                        <p style="font-size:0.9rem; color:var(--gray); margin-top:0.5rem;">Date: ${o.order_date} | ${o.kg}KG &times; ${o.quantity}</p>
                        <div style="margin-top:1rem; height:8px; background:#ddd; border-radius:4px; overflow:hidden;">
                            <div style="height:100%; background:var(--primary); width:${o.status === 'Pending' ? 25 : o.status === 'Preparing' ? 50 : o.status.includes('Delivery') ? 75 : 100}%; transition:0.5s;"></div>
                        </div>
                    </div>
                `;
            });
        }
    }

    async function handleCustomCake(e) {
        e.preventDefault();
        const form = e.target;
        const fd = new FormData(form);
        fd.append('action', 'add');

        const res = await apiCall('customization.php', fd, false, true);
        if (res.status === 'success') {
            alert('Custom cake request submitted successfully! Admin will review it.');
            form.reset();
            navigateTo('user-dashboard-section');
        } else {
            alert(res.message);
        }
    }

    // --- Admin Flow ---
    async function loadAdminStats() {
        const res = await apiCall('admin.php?action=dashboard_stats');
        if (res.status === 'success') {
            const s = res.stats;
            document.getElementById('admin-stats').innerHTML = `
                <div class="stat-card"><h3>Total Users</h3><div class="value">${s.total_users}</div></div>
                <div class="stat-card"><h3>Total Cakes</h3><div class="value">${s.total_cakes}</div></div>
                <div class="stat-card"><h3>Total Orders</h3><div class="value">${s.total_orders}</div></div>
                <div class="stat-card"><h3>Pending Orders</h3><div class="value">${s.pending_orders}</div></div>
                <div class="stat-card"><h3>Paid Orders</h3><div class="value">${s.paid_orders}</div></div>
                <div class="stat-card"><h3>Delivered</h3><div class="value">${s.delivered_orders}</div></div>
            `;
        }
    }

    async function loadAdminCakes() {
        const res = await apiCall('cakes.php');
        if (res.status === 'success') {
            appState.cakes = res.cakes;
            const tbody = document.getElementById('admin-cakes-table-body');
            tbody.innerHTML = '';
            res.cakes.forEach(c => {
                const imgSrc = resolveCakeImage(c.image);
                const img = c.image ? `<img src="${imgSrc}" width="50" height="50" style="object-fit:cover;border-radius:8px;" onerror="this.onerror=null;this.src='${FALLBACK_CAKE_IMAGE}';">` : 'No Image';
                tbody.innerHTML += `
                    <tr>
                        <td>${img}</td>
                        <td>${c.flavour}</td>
                        <td>${truncateString(c.description, 30)}</td>
                        <td>₹${c.price}</td>
                        <td>
                            <button class="btn btn-sm btn-outline" onclick="editCake(${c.cake_id})">Edit</button>
                            <button class="btn btn-sm btn-primary" onclick="deleteCake(${c.cake_id})">Delete</button>
                        </td>
                    </tr>
                `;
            });
        }
    }

    async function loadAdminOrders() {
        const res = await apiCall('orders.php?action=get');

        if (res.status === 'success') {
            appState.adminOrders = res.orders;
            const tbody = document.getElementById('admin-orders-table-body');
            tbody.innerHTML = '';
            res.orders.forEach(o => {
                let badgeClass = o.status.toLowerCase();
                if (badgeClass.includes('delivery')) badgeClass = 'delivery';
                tbody.innerHTML += `
                    <tr>
                        <td>#${o.order_id}</td>
                        <td>User ${o.user_id}</td>
                        <td>${o.flavour}</td>
                        <td>${o.kg}KG</td>
                        <td>₹${o.amount}</td>
                        <td><span class="badge ${badgeClass}">${o.status}</span></td>
                        <td>${o.order_date}</td>
                        <td>
                            <button class="btn btn-sm btn-outline w-100" onclick="viewAdminOrder(${o.order_id})" style="margin-bottom:0.5rem;">View Order</button>
                            <select onchange="updateOrderStatus(${o.order_id}, this.value)" style="padding:0.4rem; border-radius:4px; font-size:0.8rem; margin-bottom: 0.5rem; width: 100%;">
                                <option disabled selected>Change Status</option>
                                <option value="Pending">Pending</option>
                                <option value="Preparing">Preparing</option>
                                <option value="Out for Delivery">Out for Delivery</option>
                                <option value="Delivered">Delivered</option>
                            </select>
                        </td>
                    </tr>
                `;
            });
        }
    }



    window.viewAdminOrder = function (id) {
        const order = appState.adminOrders.find(o => parseInt(o.order_id) === id);
        if (!order) return;

        let details = `
            <div class="glass-card mb-4" style="text-align:left; background:#f9f9f9;">
                <h4 style="margin-bottom:0.5rem;">Cake Details</h4>
                <p><strong>Flavour:</strong> ${order.flavour}</p>
                <p><strong>Weight/Qty:</strong> ${order.kg} KG &times; ${order.quantity}</p>
                <p><strong>Message:</strong> ${order.message || 'None'}</p>
                <p><strong>Total Amount:</strong> ₹${order.amount}</p>
                <p><strong>Order Date:</strong> ${order.order_date}</p>
            </div>
            <div class="glass-card mb-4" style="text-align:left; background:#f9f9f9;">
                <h4 style="margin-bottom:0.5rem;">User Details</h4>
                <p><strong>Name:</strong> ${order.user_name || 'N/A'}</p>
                <p><strong>Phone:</strong> ${order.user_phone || 'N/A'}</p>
                <p><strong>Address:</strong> ${order.user_address || 'N/A'}</p>
            </div>
            <button class="btn btn-primary w-100 close-modal-btn" onclick="closeAllModals()">Close Details</button>
        `;
        document.getElementById('admin-order-modal-body').innerHTML = details;
        document.getElementById('admin-order-modal').classList.remove('hidden');
    };

    window.updateOrderStatus = async function (id, status) {
        if (!status) return;
        const res = await apiCall('orders.php', { action: 'update_status', order_id: id, status: status });
        if (res.status === 'success') {
            alert('Status updated');
            loadAdminOrders();
        } else {
            alert('Error updating status');
        }
    };

    // Modal Cake Admin
    const cakeModal = document.getElementById('cake-modal');
    document.getElementById('open-add-cake-modal')?.addEventListener('click', () => {
        document.getElementById('cake-form').reset();
        document.getElementById('cake_form_action').value = 'add';
        document.getElementById('cake-modal-title').innerText = 'Add New Cake';
        cakeModal.classList.remove('hidden');
    });

    document.getElementById('cake-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const action = document.getElementById('cake_form_action').value;
        if (!fd.has('action')) fd.append('action', action);

        const res = await apiCall('cakes.php', fd, false, true);
        if (res.status === 'success') {
            cakeModal.classList.add('hidden');
            loadAdminCakes();
        } else {
            alert(res.message);
        }
    });

    window.deleteCake = async function (id) {
        if (!confirm("Are you sure?")) return;
        const res = await apiCall('cakes.php', { action: 'delete', cake_id: id });
        if (res.status === 'success') loadAdminCakes();
        else alert(res.message);
    };

    window.editCake = function (id) {
        // AppState cakes must have been loaded for loadAdminCakes to run which displays this button
        const cake = appState.cakes.find(c => parseInt(c.cake_id) === id);
        if (!cake) {
            alert("Cake not found in local state. Please wait for cakes to load or refresh.");
            return;
        }

        // Populate Form
        document.getElementById('edit_cake_id').value = cake.cake_id;
        document.getElementById('cake_form_action').value = 'edit';
        document.getElementById('cake_flavour').value = cake.flavour;
        document.getElementById('cake_desc').value = cake.description;
        document.getElementById('cake_price').value = cake.price;
        // NOTE: file input cannot be programmatically populated for security reasons

        document.getElementById('cake-modal-title').innerText = 'Edit Cake';
        cakeModal.classList.remove('hidden');
    };

    // Utils
    function closeAllModals() {
        document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
    }

    function truncateString(str, num) {
        if (str && str.length > num) return str.slice(0, num) + '...';
        return str || '';
    }

    function createConfetti() {
        const container = document.getElementById('confetti');
        container.innerHTML = '';
        for (let i = 0; i < 50; i++) {
            const span = document.createElement('span');
            span.style.left = Math.random() * 100 + '%';
            span.style.animationDelay = Math.random() * 2 + 's';
            span.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 50%)`;
            span.style.width = Math.random() * 10 + 5 + 'px';
            span.style.height = span.style.width;
            span.style.position = 'absolute';
            span.style.top = '-10px';
            span.style.borderRadius = '50%';
            span.style.transform = `rotate(${Math.random() * 360}deg)`;

            span.animate([
                { transform: `translate3d(0,0,0) rotate(0)`, opacity: 1 },
                { transform: `translate3d(${Math.random() * 200 - 100}px, 500px, 0) rotate(${Math.random() * 360}deg)`, opacity: 0 }
            ], {
                duration: Math.random() * 1000 + 1000,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                fill: 'forwards'
            });
            container.appendChild(span);
        }
    }
});
