(() => {
    const projectRoot = new URL('../', document.currentScript.src);
    const projectUrl = path => new URL(path.replace(/^\//, ''), projectRoot).href;
    const imageUrl = path => /^(?:data:image\/|https?:)/i.test(path)
        ? path
        : projectUrl((path || 'images/showcase.png').replace(/^\/?products\//, 'images/'));

    async function start() {
        const $ = (selector, root = document) => root.querySelector(selector);
        const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
        const money = amount => 'RM ' + Number(amount).toFixed(2);
        const query = new URLSearchParams(location.search);

        function icons() {
            window.lucide?.createIcons();
        }

        function replaceText(root, values) {
            const replacements = Object.entries(values).sort(([a], [b]) => b.length - a.length);
            const replace = value => replacements.reduce((text, [key, next]) => text.replaceAll(key, () => String(next ?? '')), value);
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                const node = walker.currentNode;
                node.nodeValue = replace(node.nodeValue);
            }
            for (const node of $$('[href], [alt], [aria-label]', root)) {
                for (const attr of ['href', 'alt', 'aria-label']) {
                    if (node.hasAttribute(attr)) node.setAttribute(attr, replace(node.getAttribute(attr)));
                }
            }
        }

        function message(anchor, text, error = true) {
            let notice = $('.demo-message', anchor);
            if (!notice) {
                notice = document.createElement('p');
                notice.className = 'demo-message';
                notice.setAttribute('role', 'status');
                anchor.prepend(notice);
            }
            notice.textContent = text;
            notice.dataset.error = error;
        }

        function action(expression, callback, root = document) {
            for (const element of $$('[data-on-click]', root)) {
                if (expression.test(element.dataset.onClick)) element.addEventListener('click', callback);
            }
        }

        function prepareAuth(form, handler) {
            form.addEventListener('submit', async event => {
                event.preventDefault();
                const submit = $('button[type="submit"]', form);
                submit.disabled = true;
                const fields = Object.fromEntries($$('input[id]', form).map(input => [input.id, input.value]));
                try {
                    await handler(fields);
                } catch (error) {
                    message(form, error.message);
                } finally {
                    submit.disabled = false;
                }
            });
        }

        const storageKey = 'suzzy-royal-portable-v1';
        let database;

        async function loadDatabase() {
            const saved = localStorage.getItem(storageKey);
            if (saved) {
                database = JSON.parse(saved);
            } else if (location.protocol === 'file:') {
                database = structuredClone(window.suzzyDemoData);
            } else {
                const response = await fetch(projectUrl('data/demo.json'));
                if (!response.ok) throw new Error('Unable to load demo data.');
                database = await response.json();
            }
            return database;
        }

        async function changeDatabase(update) {
            const next = structuredClone(database);
            update(next);
            localStorage.setItem(storageKey, JSON.stringify(next));
            Object.assign(database, next);
        }

        const sessionKey = role => storageKey + '-' + role;

        function currentUser(role, data) {
            const id = Number(sessionStorage.getItem(sessionKey(role)));
            return data.users.find(user => user.id === id && user.role === role);
        }

        function signIn(role, data, email, password) {
            const user = data.users.find(entry =>
                entry.role === role && entry.email === email.trim().toLowerCase() && entry.password === password
            );
            if (!user) throw new Error('Email or password is incorrect.');
            sessionStorage.setItem(sessionKey(role), String(user.id));
        }

        function signOut(role) {
            sessionStorage.removeItem(sessionKey(role));
        }

        async function particles(container) {
            if (!container || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            try {
                const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
                const scene = new THREE.Scene();
                const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
                const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
                renderer.setSize(innerWidth, innerHeight);
                renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
                container.append(renderer.domElement);
                const geometry = new THREE.BufferGeometry();
                const positions = new Float32Array(4500);
                const colors = new Float32Array(4500);
                for (let index = 0; index < positions.length; index += 3) {
                    positions[index] = (Math.random() - 0.5) * 15;
                    positions[index + 1] = (Math.random() - 0.5) * 15;
                    positions[index + 2] = (Math.random() - 0.5) * 15;
                    colors[index] = 0.83 + Math.random() * 0.17;
                    colors[index + 1] = 0.68 + Math.random() * 0.12;
                    colors[index + 2] = 0.15 + Math.random() * 0.15;
                }
                geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
                const material = new THREE.PointsMaterial({
                    size: 0.015,
                    vertexColors: true,
                    transparent: true,
                    opacity: 0.6,
                    blending: THREE.AdditiveBlending,
                });
                const points = new THREE.Points(geometry, material);
                scene.add(points);
                camera.position.z = 5;
                let mouseX = 0;
                let mouseY = 0;
                addEventListener('pointermove', event => {
                    mouseX = (event.clientX / innerWidth) * 2 - 1;
                    mouseY = 1 - (event.clientY / innerHeight) * 2;
                });
                addEventListener('resize', () => {
                    camera.aspect = innerWidth / innerHeight;
                    camera.updateProjectionMatrix();
                    renderer.setSize(innerWidth, innerHeight);
                });
                renderer.setAnimationLoop(() => {
                    points.rotation.y += 0.0003;
                    points.rotation.x += 0.0001;
                    camera.position.x += (mouseX * 0.5 - camera.position.x) * 0.05;
                    camera.position.y += (mouseY * 0.5 - camera.position.y) * 0.05;
                    camera.lookAt(scene.position);
                    renderer.render(scene, camera);
                });
            } catch {
                // The original CSS background remains visible if WebGL or the CDN is unavailable.
            }
        }

        function animateSections() {
            const {gsap, ScrollTrigger} = window;
            if (!gsap || !ScrollTrigger) return;
            gsap.registerPlugin(ScrollTrigger);

            const motion = gsap.matchMedia();
            motion.add('(prefers-reduced-motion: no-preference)', () => {
                const reveal = (selector, options = {}) => {
                    gsap.utils.toArray(selector).forEach((element, index) => {
                        gsap.from(element, {
                            opacity: 0,
                            y: 20,
                            duration: 0.68,
                            ease: 'power3.out',
                            delay: Math.min(index, 2) * 0.07,
                            clearProps: 'opacity,transform',
                            scrollTrigger: {
                                trigger: element,
                                start: 'top 94%',
                                once: true,
                            },
                            ...options,
                        });
                    });
                };

                reveal('#products .product-card');
                reveal('.section-header, .lab-badge, .lab-pill');
                reveal('.purchase-card, .feature-card');
                reveal('.video-wrapper, .testimonials-carousel');
                reveal('.showcase-image, .showcase-content > :not(.stats-grid)', {y: 14});
                reveal('.stat-item, .cta-box, .footer-col');

                const formatter = new Intl.NumberFormat('en-MY');
                const counters = gsap.utils.toArray('[data-count]');
                const activeCounters = new Set();
                const counterTrigger = ScrollTrigger.create({
                    trigger: '.stats-grid',
                    start: 'top 93%',
                    once: true,
                    onEnter() {
                        for (const counter of counters) {
                            const target = Number(counter.dataset.count);
                            const output = counter.querySelector('[data-count-value]');
                            const progress = {value: Math.ceil(target * 0.15)};
                            const tween = gsap.to(progress, {
                                value: target,
                                duration: 1.05,
                                ease: 'power2.out',
                                onUpdate() {
                                    output.textContent = formatter.format(Math.round(progress.value));
                                },
                                onComplete() {
                                    output.textContent = formatter.format(target);
                                    activeCounters.delete(tween);
                                },
                            });
                            activeCounters.add(tween);
                        }
                    },
                });

                return () => {
                    counterTrigger.kill();
                    activeCounters.forEach(tween => tween.kill());
                    counters.forEach(counter => {
                        counter.querySelector('[data-count-value]').textContent = formatter.format(Number(counter.dataset.count));
                    });
                };
            });
        }

        const page = document.body.dataset.page;
        const data = await loadDatabase();
        const user = currentUser('customer', data);
        const privatePages = ['profile', 'complete-profile', 'my-orders', 'my-orders/detail'];
        if (!user && privatePages.includes(page)) {
            location.replace(projectUrl('/customer/login.html'));
        } else {
            setupNavigation();
            setupCart();
            setupPage();
            icons();
            particles($('[data-component$="backdrop.html"] > div:last-child'));
        }

        function setupNavigation() {
            const template = $('#navbar-account-template');
            if (user) {
                const contents = template.content.cloneNode(true);
                replaceText(contents, {'Demo Customer':user.name, 'customer@suzzyroyal.test':user.email});
                template.parentElement.replaceChildren(contents);
                const account = $('.navbar-account-button');
                const dropdown = $('.navbar-account-dropdown');
                function setAccount(open) {
                    account.setAttribute('aria-expanded', open);
                    account.classList.toggle('active', open);
                    dropdown.hidden = !open;
                }
                setAccount(false);
                account.addEventListener('click', () => setAccount(dropdown.hidden));
                document.addEventListener('click', event => {
                    if (!event.target.closest('.navbar-account')) setAccount(false);
                });
                action(/^handleLogout$/, () => {
                    signOut('customer');
                    location.href = projectUrl('/index.html');
                });
            } else {
                template.remove();
            }
            const menu = $('.mobile-menu');
            const hamburger = $('.hamburger');
            function setMenu(open) {
                menu.classList.toggle('active', open);
                hamburger.classList.toggle('active', open);
                hamburger.setAttribute('aria-expanded', open);
            }
            hamburger.addEventListener('click', () => setMenu(!menu.classList.contains('active')));
            for (const selector of ['.navbar-link-button', '.mobile-nav-link']) {
                $$(selector).forEach((button, index) => button.addEventListener('click', () => {
                    setMenu(false);
                    scrollToSection(['home', 'features', 'about'][index]);
                }));
            }
            action(/handleOpenCart/, () => {
                setMenu(false);
                openCart(true);
            });
            document.addEventListener('keydown', event => {
                if (event.key === 'Escape') {
                    setMenu(false);
                    openCart(false);
                }
            });
        }

        function scrollToSection(id) {
            const target = document.getElementById(id);
            if (target) target.scrollIntoView({behavior:'smooth'});
            else location.href = projectUrl('/index.html#' + id);
        }

        function cart() {
            const entries = JSON.parse(localStorage.getItem('suzzy-cart') || '[]');
            return entries.flatMap(entry => {
                const product = data.products.find(item => item.id === entry.id && item.status === 'active' && item.stock_quantity > 0);
                return product ? [{...product, quantity: Math.min(product.stock_quantity, entry.quantity)}] : [];
            });
        }
        function setCart(entries) {
            localStorage.setItem('suzzy-cart', JSON.stringify(entries.map(({id, quantity}) => ({id, quantity}))));
        }
        function openCart(open) {
            $$('.cart-overlay, .cart-drawer').forEach(node => {
                node.classList.toggle('active', open);
                node.inert = !open;
            });
            document.body.classList.toggle('demo-cart-open', open);
            if (open) $('.cart-close-button')?.focus({preventScroll: true});
        }
        function setupCart() {
            const items = $('.cart-items');
            const row = $('.cart-item', items).cloneNode(true);
            function renderCart() {
                const entries = cart();
                items.replaceChildren();
                for (const item of entries) {
                    const clone = row.cloneNode(true);
                    replaceText(clone, {'Suzzy Aroma Javadhu':item.name, '18.90':item.price.toFixed(2)});
                    $('img', clone).src = imageUrl(item.image_url || '/products/showcase.png');
                    $('.cart-item-bottom > strong', clone).textContent = money(item.price * item.quantity);
                    $('.cart-quantity span', clone).textContent = item.quantity;
                    for (const [handler, delta] of [['increaseQuantity', 1], ['decreaseQuantity', -1], ['removeFromCart', 0]]) {
                        action(new RegExp(handler), () => {
                            const next = cart();
                            const entry = next.find(product => product.id === item.id);
                            entry.quantity = delta ? Math.min(entry.stock_quantity, entry.quantity + delta) : 0;
                            setCart(next.filter(product => product.quantity > 0));
                            renderCart();
                        }, clone);
                    }
                    items.append(clone);
                }
                if (!entries.length) {
                    const empty = document.createElement('p');
                    empty.className = 'cart-empty';
                    empty.textContent = 'Your cart is empty.';
                    items.append(empty);
                }
                const amount = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
                $('.cart-subtotal strong').textContent = money(amount);
                $('.cart-checkout-button').disabled = !entries.length;
                for (const button of $$('.navbar-cart-button, .mobile-cart-button')) {
                    const count = entries.reduce((sum, item) => sum + item.quantity, 0);
                    $('.demo-cart-count', button)?.remove();
                    if (count) {
                        const badge = document.createElement('span');
                        badge.className = 'demo-cart-count';
                        badge.textContent = count;
                        button.append(badge);
                    }
                }
                icons();
            }
            action(/^closeCart$/, () => openCart(false));
            action(/^clearCart$/, () => {setCart([]); renderCart();});
            action(/^handleCheckout$/, () => {location.href = projectUrl('/customer/checkout.html');});
            openCart(false);
            renderCart();
            const list = $('[data-products]');
            if (!list) return;
            const template = $('#product-card-template');
            for (const product of data.products.filter(item => item.status === 'active')) {
                const card = template.content.cloneNode(true);
                const image = $('img', card);
                image.src = imageUrl(product.image_url || '/products/showcase.png');
                image.alt = product.name;
                $('.product-card-name', card).textContent = product.name;
                $('.product-card-description', card).textContent = product.description;
                $('.product-card-price strong', card).textContent = money(product.price);
                const compare = $('.product-card-price span', card);
                compare.hidden = !(product.compare_price > product.price);
                compare.textContent = money(product.compare_price);
                const button = $('.product-card-button', card);
                button.setAttribute('aria-label', 'Add ' + product.name + ' to cart');
                button.disabled = !product.stock_quantity;
                if (button.disabled) button.textContent = 'Sold Out';
                button.addEventListener('click', () => {
                    const entries = cart();
                    const entry = entries.find(item => item.id === product.id);
                    if (entry) entry.quantity = Math.min(entry.quantity + 1, entry.stock_quantity);
                    else entries.push({...product, quantity:1});
                    setCart(entries);
                    renderCart();
                    openCart(true);
                });
                list.append(card);
            }
        }

        function setupPage() {
            if (page === 'home') setupHome();
            if (page === 'login' || page === 'register') setupAuth();
            if (page === 'profile' || page === 'complete-profile') setupProfile();
            if (page === 'checkout') setupCheckout();
            if (page === 'my-orders') setupOrders();
            if (['my-orders/detail', 'order/detail', 'o/detail'].includes(page)) setupOrderDetail();
            if (page === 'payment/return') setupPaymentReturn();
            action(/router\.push\(\s*'\/#products'/, () => scrollToSection('products'));
        }

        function setupAuth() {
            if (user) {
                location.replace(projectUrl('/index.html'));
                return;
            }
            for (const button of $$('.customer-password-toggle')) {
                button.addEventListener('click', () => {
                    const input = $('input', button.parentElement);
                    input.type = input.type === 'password' ? 'text' : 'password';
                    button.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
                });
            }
            prepareAuth($('.customer-auth-form'), async fields => {
                const email = fields.email.trim().toLowerCase();
                if (page === 'register') {
                    if (!fields.name.trim()) throw new Error('Enter your full name.');
                    if (fields.password.length < 8) throw new Error('Use at least 8 characters.');
                    if (fields.password !== fields.passwordConfirmation) throw new Error('Passwords do not match.');
                    await changeDatabase(next => {
                        if (next.users.some(account => account.email === email)) throw new Error('This email is already registered.');
                        next.users.push({id:Date.now(), role:'customer', email, name:fields.name.trim(), password:fields.password});
                    });
                }
                signIn('customer', data, email, fields.password);
                location.href = projectUrl(page === 'register' ? '/customer/complete-profile.html' : '/index.html');
            });
        }

        function setupProfile() {
            const form = $('main form');
            const fields = {
                'profile-name':'name', 'profile-phone':'phone', 'address-label':'label',
                'recipient-name':'recipient_name', 'address-phone':'address_phone',
                'address-line-1':'address_line_1', 'address-line-2':'address_line_2',
                postcode:'postcode', city:'city', state:'state',
            };
            for (const [id, field] of Object.entries(fields)) {
                const input = document.getElementById(id);
                if (input) input.value = user[field] || (field === 'recipient_name' ? user.name : input.value);
            }
            for (const input of $$('input[type="email"]', form)) input.value = user.email;
            form.addEventListener('submit', async event => {
                event.preventDefault();
                const submit = $('button[type="submit"]', form);
                submit.disabled = true;
                try {
                    const details = Object.fromEntries(Object.entries(fields).flatMap(([id, key]) => {
                        const input = document.getElementById(id);
                        return input ? [[key, input.value.trim()]] : [];
                    }));
                    await changeDatabase(next => Object.assign(next.users.find(entry => entry.id === user.id), details));
                    if (page === 'complete-profile') location.href = projectUrl('/index.html');
                    else message(form, 'Profile saved.', false);
                } catch (error) {
                    message(form, error.message);
                } finally {
                    submit.disabled = false;
                }
            });
        }

        function setupCheckout() {
            const entries = cart();
            const container = $('.checkout-summary-items');
            const itemTemplate = container.firstElementChild;
            $('.checkout-page').classList.add('checkout-ready');
            container.replaceChildren();
            const shipping = 7;
            const subtotal = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
            const button = $('.checkout-payment-button');
            if (!entries.length) {
                message(container, 'Your cart is empty.');
                button.disabled = true;
                return;
            }
            for (const item of entries) {
                const row = itemTemplate.cloneNode(true);
                $('img', row).src = imageUrl(item.image_url || '/products/showcase.png');
                $('img', row).alt = item.name;
                $('.checkout-summary-quantity', row).textContent = item.quantity;
                $('.checkout-summary-product > :first-child', row).textContent = item.name;
                $('.checkout-summary-product > :last-child', row).textContent = money(item.price) + ' × ' + item.quantity;
                $('.checkout-summary-item-total', row).textContent = money(item.price * item.quantity);
                container.append(row);
            }
            $$('.checkout-summary-totals strong')[0].textContent = money(subtotal);
            $$('.checkout-summary-totals strong')[1].textContent = money(shipping);
            $('.checkout-summary-total strong').textContent = money(subtotal + shipping);
            const fields = {
                'customer-name':'name', 'customer-email':'email', 'customer-phone':'phone',
                'shipping-address-1':'address_line_1', 'shipping-address-2':'address_line_2',
                'shipping-postcode':'postcode', 'shipping-city':'city', 'shipping-state':'state',
            };
            for (const [id, key] of Object.entries(fields)) {
                const input = document.getElementById(id);
                if (input && user?.[key]) input.value = user[key];
            }
            button.textContent = 'Place Demo Order';
            $('.checkout-payment-note').textContent = 'Demo checkout. No payment will be collected.';
            button.addEventListener('click', async () => {
                const values = Object.fromEntries(Object.entries(fields).map(([id, key]) => [key, document.getElementById(id).value.trim()]));
                if (Object.values(values).filter(Boolean).length < 7 || !/^\d{5}$/.test(values.postcode) || !$('#customer-email').checkValidity()) {
                    message(container, 'Enter valid contact details and a complete shipping address.');
                    return;
                }
                if (Object.keys(values).some(key => key !== 'address_line_2' && !values[key])) {
                    message(container, 'Complete all required delivery fields.');
                    return;
                }
                button.disabled = true;
                const id = Date.now();
                const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
                const items = entries.map(item => ({
                    id:item.id, product_id:item.id, name:item.name, product_name:item.name, quantity:item.quantity,
                    unit_price:item.price, price:item.price, line_total:item.price*item.quantity, image_url:item.image_url,
                }));
                const order = {
                    id, order_number:'SR-' + id, customer_id:user?.id ?? null, customer_name:values.name,
                    customer_email:values.email, email:values.email, phone:values.phone, customer_phone:values.phone,
                    ...values, status:'processing', order_status:'processing', payment_status:'paid',
                    subtotal, shipping_fee:shipping, total_amount:subtotal+shipping, grand_total:subtotal+shipping,
                    items, public_token:token, tracking_code:token, created_at:new Date().toISOString(),
                    customer_note:$('#customer-note').value.trim(),
                };
                try {
                    await changeDatabase(next => {
                        for (const item of items) {
                            const product = next.products.find(entry => entry.id === item.id);
                            if (!product || product.stock_quantity < item.quantity) throw new Error('One or more items are out of stock.');
                            product.stock_quantity -= item.quantity;
                        }
                        next.orders.unshift(order);
                    });
                    setCart([]);
                    location.href = projectUrl('/customer/payment/return.html?id=' + token);
                } catch (error) {
                    message(container, error.message);
                    button.disabled = false;
                }
            });
        }

        function orderValues(order) {
            return {
                'DEMO-ORDER':order.order_number, 'Demo Customer':order.customer_name,
                'customer@suzzyroyal.test':order.customer_email, '0123456789':order.customer_phone,
                '1 Jalan Demo':order.address_line_1, '50000':order.postcode,
                'Kuala Lumpur':order.city, '25.90':Number(order.total_amount).toFixed(2),
                '18.90':Number(order.subtotal).toFixed(2), '7.00':Number(order.shipping_fee).toFixed(2),
                '01 Dec 2026':new Date(order.created_at).toLocaleDateString('en-MY', {day:'numeric', month:'short', year:'numeric'}),
            };
        }

        function setupOrders() {
            const sample = $('.order-card');
            const list = sample.parentElement;
            const owned = data.orders.filter(order => order.customer_id === user.id);
            const buttons = $$('.orders-filter-button');
            function renderOrders(status = 'all') {
                list.replaceChildren();
                const selected = owned.filter(order => status === 'all' || order.status === status);
                for (const order of selected) {
                    const card = sample.cloneNode(true);
                    replaceText(card, orderValues(order));
                    updateStatusText(card, order);
                    $('.order-card-footer button', card).addEventListener('click', () => {
                        location.href = projectUrl('/customer/my-orders/detail.html?id=' + encodeURIComponent(order.order_number));
                    });
                    list.append(card);
                }
                if (!selected.length) message(list, 'No orders to show.', false);
                icons();
            }
            buttons.forEach((button, index) => {
                button.addEventListener('click', () => {
                    buttons.forEach(entry => entry.classList.toggle('active', entry === button));
                    renderOrders(['all', 'pending', 'processing', 'shipped', 'completed', 'cancelled'][index]);
                });
            });
            renderOrders();
        }

        function updateStatusText(root, order) {
            const badges = $$('[class*="badge"], [class*="status"]', root);
            for (const badge of badges) {
                const text = badge.textContent.trim().toLowerCase();
                if (text !== 'pending' && text !== 'pending payment') continue;
                badge.textContent = /payment/.test(badge.className) ? order.payment_status : order.status;
            }
            const note = $('.order-card-note', root);
            if (note && order.payment_status === 'paid') note.textContent = 'Payment completed';
        }

        function setupOrderDetail() {
            const id = query.get('id');
            const order = data.orders.find(entry => page === 'my-orders/detail'
                ? entry.customer_id === user.id && entry.order_number === id
                : entry.public_token === id || entry.tracking_code === id);
            const main = $('main');
            if (!order) {
                main.replaceChildren();
                message(main, 'Order could not be found.');
                return;
            }
            replaceText(main, orderValues(order));
            updateStatusText(main, order);
            action(/router\.push.*my-orders/, () => {location.href = projectUrl('/customer/my-orders.html');}, main);
            const sample = [...main.querySelectorAll('tr, .order-detail-item, [class*="item-row"], [class*="product-item"]')].find(row => row.textContent.includes('Suzzy Aroma Javadhu'));
            if (sample) {
                for (const item of order.items) {
                    const row = sample.cloneNode(true);
                    replaceText(row, {'Suzzy Aroma Javadhu':item.name || item.product_name});
                    if ($('img', row)) $('img', row).src = imageUrl(item.image_url || '/products/showcase.png');
                    const amount = $('.order-detail-item-total', row);
                    if (amount) amount.textContent = money(item.line_total);
                    const cells = row.cells;
                    if (cells?.length === 4) {
                        cells[1].textContent = item.quantity;
                        cells[2].textContent = money(item.unit_price);
                        cells[3].textContent = money(item.line_total);
                    }
                    sample.before(row);
                }
                sample.remove();
            }
        }

        function setupPaymentReturn() {
            const order = data.orders.find(entry => entry.public_token === query.get('id'));
            $('main h1').textContent = 'Demo Order Confirmed';
            $('.payment-return-description').textContent = order ? 'Your demo order ' + order.order_number + ' is confirmed.' : 'No demo order was found.';
            $('.payment-return-notice p').textContent = 'No money was collected.';
            if (order) $('.payment-return-primary').href = projectUrl('/customer/order/detail.html?id=' + order.public_token);
            else {
                $('.payment-return-primary').hidden = true;
                $('main h1').textContent = 'Demo Order Status';
            }
        }

        function setupHome() {
            action(/scrollToSection/, () => scrollToSection('purchase'));
            const links = ['https://www.tiktok.com/@suzzyaromas?_r=1&_t=ZS-98uEnHFVnXx', null, 'https://api.whatsapp.com/send?phone=60184672725'];
            $$('.purchase-card').forEach((card, index) => card.addEventListener('click', () => {
                if (links[index]) window.open(links[index], '_blank', 'noopener');
                else scrollToSection('products');
            }));
            const video = $('.product-video');
            function toggleVideo() {
                if (video.paused) video.play().catch(() => {});
                else video.pause();
            }
            action(/^togglePlay$/, toggleVideo);
            action(/^toggleMute$/, () => {video.muted = !video.muted;});
            video.addEventListener('play', () => {$('.video-overlay').hidden = true;});
            video.addEventListener('pause', () => {$('.video-overlay').hidden = false;});
            let index = 0;
            const track = $('.testimonials-track');
            const cards = $$('.testimonial-card-wrapper');
            function slide(delta) {
                const visible = innerWidth < 520 ? 1 : innerWidth < 880 ? 2 : 3;
                const positions = Math.max(1, cards.length - visible + 1);
                index = (index + delta + positions) % positions;
                cards.forEach(card => {card.style.flex = '0 0 calc(' + (100 / visible) + '% - 20px)';});
                track.style.transform = 'translateX(-' + (index * 100 / visible) + '%)';
            }
            action(/^handlePrev$/, () => slide(-1));
            action(/^handleNext$/, () => slide(1));
            addEventListener('resize', () => slide(0));
            slide(0);
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => slide(1), 5000);
            animateSections();
            if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
        }
    }

    start().catch(error => {
        console.error(error);
        const notice = document.createElement('p');
        notice.className = 'demo-message';
        notice.setAttribute('role', 'alert');
        notice.textContent = 'Unable to start the demo. Open the extracted folder in a standard browser window.';
        document.body.prepend(notice);
    });
})();
