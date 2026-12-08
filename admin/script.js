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


        const page = document.body.dataset.page;
        const data = await loadDatabase();
        const user = currentUser('admin', data);
        const base = '/admin/dashboard';
        const id = Number(query.get('id'));

        if (page === 'login') {
            if (user) location.replace(projectUrl(base + '.html'));
            else prepareAuth($('form'), ({email, password}) => {
                signIn('admin', data, email, password);
                location.href = projectUrl(base + '.html');
            });
        } else if (!user) {
            location.replace(projectUrl('/admin/login.html'));
        } else {
            sidebar();
            if (page === 'dashboard') dashboard();
            if (page === 'dashboard/products') products();
            if (page === 'dashboard/orders') orders();
            if (['dashboard/products/new','dashboard/products/edit'].includes(page)) productForm();
            if (page === 'dashboard/orders/detail') orderDetail();
            if (page === 'dashboard/orders/waybill') waybill();
        }
        icons();

        function sidebar() {
            const panel = $('[data-component$="sidebar.html"] aside');
            action(/^onMenuClick$/, () => panel.classList.remove('-translate-x-full'));
            action(/^onClose$/, () => panel.classList.add('-translate-x-full'));
            action(/^handleLogout$/, () => {
                signOut('admin');
                location.href = projectUrl('/admin/login.html');
            });
            $$('nav button', panel).forEach(button => {
                const menu = button.nextElementSibling;
                if (!menu) {
                    button.setAttribute('aria-expanded', 'false');
                    button.addEventListener('click', () => message($('main'), 'Finance is not available in this demo.', false));
                    return;
                }
                button.setAttribute('aria-expanded', 'true');
                button.addEventListener('click', () => {
                    menu.hidden = !menu.hidden;
                    button.setAttribute('aria-expanded', !menu.hidden);
                    $('svg:last-child', button)?.classList.toggle('rotate-180');
                });
            });
            for (const link of $$('nav a', panel)) {
                if (![base+'.html',base+'/orders.html',base+'/products.html',base+'/products/new.html'].some(path => projectUrl(path) === link.href)) {
                    link.setAttribute('aria-disabled', 'true');
                    link.href = '#';
                    link.addEventListener('click', event => {
                        event.preventDefault();
                        message($('main'), link.textContent.trim() + ' is not available in this demo.', false);
                    });
                } else if (new URL(link.href).pathname === location.pathname) {
                    link.classList.add('bg-amber-50','text-amber-700','font-medium');
                    link.setAttribute('aria-current','page');
                } else {
                    link.classList.remove('bg-amber-50','text-amber-700','font-medium');
                }
            }
            replaceText($('header'), {'Demo Admin':user.name});
            $('header input')?.addEventListener('keydown', event => {
                if (event.key === 'Enter') location.href = projectUrl(base + '/products.html?q=' + encodeURIComponent(event.target.value));
            });
        }

        function dashboard() {
            const orderCount = status => data.orders.filter(order => order.status === status).length;
            const productCount = status => data.products.filter(product => product.status === status).length;
            const totalSales = data.orders.filter(order => order.payment_status === 'paid').reduce((sum, order) => sum + order.total_amount, 0);
            const counts = [
                orderCount('pending'), orderCount('processing'), orderCount('completed'), data.orders.length,
                money(totalSales), data.orders.length, data.users.filter(account => account.role === 'customer').length, data.products.length,
                productCount('active'), data.products.filter(product => product.stock_quantity > 0 && product.stock_quantity <= 5).length,
                data.products.filter(product => !product.stock_quantity).length, productCount('draft'),
            ];
            const targets = $$('main p.text-2xl, main p.text-xl, main span.text-sm.font-semibold.text-gray-950');
            targets.forEach((target,index) => {target.textContent = counts[index] ?? '0';});
            const view = $$('main button').find(button => button.textContent.includes('View all'));
            view?.addEventListener('click', () => {location.href = projectUrl(base + '/orders.html');});
        }

        function blankTable(body, columns, text) {
            const cell = body.insertRow().insertCell();
            cell.colSpan = columns;
            cell.className = 'px-5 py-8 text-center text-sm text-gray-500';
            cell.textContent = text;
        }

        function badge(element, status) {
            element.textContent = status;
            element.classList.remove('bg-green-50','text-green-700','bg-amber-50','text-amber-700');
            const tone = ['active','paid','completed'].includes(status) ? ['bg-green-50','text-green-700'] : status === 'pending' ? ['bg-amber-50','text-amber-700'] : ['bg-gray-100','text-gray-700'];
            element.classList.add(...tone);
        }

        function products() {
            const tbody = $('tbody');
            const sample = $('tr', tbody);
            const search = $('main input[type="search"]');
            const counter = $('main .sm\\:ml-auto > span');
            const filters = ['all','active','inactive','draft'];
            const buttons = $$('main button[data-on-click="onClick"]');
            let status = 'all';
            search.value = query.get('q') ?? '';
            function render() {
                const term = search.value.trim().toLowerCase();
                const results = data.products.filter(product =>
                    (status === 'all' || product.status === status) &&
                    (product.name + ' ' + product.sku).toLowerCase().includes(term)
                );
                tbody.replaceChildren();
                for (const product of results) {
                    const row = sample.cloneNode(true);
                    replaceText(row, {'Suzzy Aroma Javadhu':product.name, '93117':product.id, 'SR-JAV':product.sku});
                    const cells = [...row.cells];
                    $('img', row).src = imageUrl(product.image_url || '/products/showcase.png');
                    const prices = $$('p', cells[2]);
                    prices[0].textContent = money(product.price);
                    prices[1].textContent = product.compare_price > product.price ? money(product.compare_price) : '';
                    $('span', cells[3]).textContent = product.stock_quantity;
                    badge($('span', cells[4]), product.status);
                    $('button', row).addEventListener('click', async () => {
                        if (!confirm('Delete ' + product.name + '?')) return;
                        try {
                            await changeDatabase(next => {next.products = next.products.filter(entry => entry.id !== product.id);});
                            render();
                        } catch (error) {
                            message($('main'), error.message);
                        }
                    });
                    tbody.append(row);
                }
                if (!results.length) blankTable(tbody, 6, 'No products found.');
                counter.textContent = results.length + (results.length === 1 ? ' product' : ' products');
                buttons.forEach((button, index) => {
                    const key = filters[index];
                    $('span', button).textContent = data.products.filter(product => key === 'all' || product.status === key).length;
                    button.classList.toggle('demo-tab-active', key === status);
                    button.setAttribute('aria-pressed', key === status);
                });
                icons();
            }
            search.addEventListener('input', render);
            buttons.forEach((button, index) => button.addEventListener('click', () => {
                status = filters[index];
                render();
            }));
            action(/loadProducts/, async () => {await loadDatabase(); location.reload();});
            render();
        }

        function productForm() {
            const main = $('main');
            const existing = page.endsWith('/edit') ? data.products.find(product => product.id === id) : undefined;
            if (page.endsWith('/edit') && !existing) {
                main.replaceChildren();
                message(main, 'Product not found.');
                return;
            }
            action(/router\.push/, () => {location.href = projectUrl(base + '/products.html');}, main);
            const [name, slug, sku] = $$('input[type="text"]', main);
            const [price, compare, stock] = $$('input[type="number"]', main);
            const description = $('textarea', main);
            const file = $('input[type="file"]', main);
            const upload = $('button[data-on-click*="fileInputRef"]', main);
            const statusButtons = $$('button[data-on-click="onSelect"]', main);
            let status = existing?.status ?? 'active';
            let customSlug = Boolean(existing);
            let image = existing?.image_url || '/products/showcase.png';
            if (existing) {
                $('h1', main).textContent = 'Edit Product';
                $('h1', main).nextElementSibling.textContent = 'Update product information, pricing and inventory.';
                const primary = $('button[data-on-click*="isEdit"]', main);
                primary.lastChild.textContent = ' Save Changes';
                const preview = document.createElement('img');
                preview.className = 'demo-product-preview';
                preview.src = imageUrl(image);
                preview.alt = 'Product preview';
                upload.replaceChildren(preview);
                upload.setAttribute('aria-label', 'Change product image');
                for (const [field, value] of [[name,existing.name],[slug,existing.slug],[sku,existing.sku],[price,existing.price],[compare,existing.compare_price],[stock,existing.stock_quantity],[description,existing.description]]) {
                    field.value = value ?? '';
                }
            }
            function drawStatus() {
                for (const button of statusButtons) {
                    const selected = $('.block.text-sm', button).textContent.trim().toLowerCase() === status;
                    button.classList.toggle('demo-status-active', selected);
                    button.setAttribute('aria-pressed', selected);
                }
            }
            drawStatus();
            statusButtons.forEach(button => button.addEventListener('click', () => {
                status = $('.block.text-sm', button).textContent.trim().toLowerCase();
                drawStatus();
            }));
            name.addEventListener('input', () => {
                if (!customSlug) slug.value = name.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
            });
            slug.addEventListener('input', () => {customSlug = Boolean(slug.value);});
            if (file) {
                action(/fileInputRef/, () => file.click(), main);
                file.addEventListener('change', () => {
                    const selected = file.files[0];
                    if (!selected) return;
                    if (!['image/jpeg','image/png','image/webp'].includes(selected.type) || selected.size > 1_000_000) {
                        message(main, 'Choose a JPG, PNG or WebP image up to 1 MB.');
                        return;
                    }
                    const reader = new FileReader();
                    reader.addEventListener('load', () => {
                        image = reader.result;
                        let preview = $('img', main);
                        if (!preview && upload) {
                            preview = document.createElement('img');
                            preview.className = 'demo-product-preview';
                            upload.replaceChildren(preview);
                        }
                        if (preview) {
                            preview.src = imageUrl(image);
                            preview.alt = 'Product preview';
                        }
                    });
                    reader.readAsDataURL(selected);
                });
            }
            const saveButtons = $$('button[data-on-click*="saveProduct"]', main);
            for (const button of saveButtons) {
                button.addEventListener('click', async () => {
                    if (!name.value.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.value.trim()) || !sku.value.trim() || !price.value || ![price,compare,stock].every(field => field.checkValidity())) {
                        message(main, 'Enter a name, valid slug, SKU, price and stock quantity.');
                        return;
                    }
                    saveButtons.forEach(entry => {entry.disabled = true;});
                    const product = {
                        id:existing?.id ?? Date.now(), name:name.value.trim(), slug:slug.value.trim(), sku:sku.value.trim(),
                        price:Number(price.value), compare_price:compare.value ? Number(compare.value) : null,
                        stock_quantity:Number(stock.value), description:description.value.trim(), image_url:image,
                        status:button.dataset.onClick.includes("'draft'") ? 'draft' : status,
                    };
                    try {
                        await changeDatabase(next => {
                            if (next.products.some(entry => entry.id !== product.id && (entry.slug === product.slug || entry.sku.toLowerCase() === product.sku.toLowerCase()))) throw new Error('SKU and slug must be unique.');
                            const index = next.products.findIndex(entry => entry.id === product.id);
                            if (index >= 0) next.products[index] = product;
                            else next.products.unshift(product);
                        });
                        location.href = projectUrl(base + '/products.html');
                    } catch (error) {
                        message(main, error.message);
                        saveButtons.forEach(entry => {entry.disabled = false;});
                    }
                });
            }
        }

        function orders() {
            const body = $('tbody');
            const sample = body.firstElementChild;
            const search = $('main input');
            const filter = $('main select');
            const refresh = $('main button[data-on-click*="loadOrders"]');
            function render() {
                const keyword = search.value.trim().toLowerCase();
                const results = data.orders.filter(order =>
                    (filter.value === 'all' || filter.value === order.status) &&
                    [order.order_number, order.customer_name, order.customer_email].some(value => value.toLowerCase().includes(keyword))
                );
                body.replaceChildren();
                for (const order of results) {
                    const row = sample.cloneNode(true);
                    replaceText(row, orderValues(order));
                    row.cells[2].textContent = new Date(order.created_at).toLocaleString('en-MY');
                    badge($('span', row.cells[3]), order.payment_status);
                    badge($('span', row.cells[4]), order.status);
                    row.cells[5].textContent = money(order.total_amount);
                    const open = () => {location.href = projectUrl(base + '/orders/detail.html?id=' + order.id);};
                    row.tabIndex = 0;
                    row.addEventListener('click', open);
                    row.addEventListener('keydown', event => {if (event.key === 'Enter') open();});
                    body.append(row);
                }
                if (!results.length) blankTable(body, 7, 'No orders found.');
                refresh.previousElementSibling.textContent = results.length + (results.length === 1 ? ' order' : ' orders');
                icons();
            }
            search.addEventListener('input', render);
            filter.addEventListener('change', render);
            refresh.addEventListener('click', () => location.reload());
            render();
        }

        function orderValues(order) {
            return {
                '93117':order.id, 'DEMO-ORDER':order.order_number, 'Demo Customer':order.customer_name,
                'customer@suzzyroyal.test':order.customer_email, '0123456789':order.customer_phone,
                '1 Jalan Demo':order.address_line_1, '50000':order.postcode, 'Kuala Lumpur':order.city,
                '25.90':Number(order.total_amount).toFixed(2), '18.90':Number(order.subtotal).toFixed(2), '7.00':Number(order.shipping_fee).toFixed(2),
            };
        }

        function orderDetail() {
            const main = $('main');
            const order = data.orders.find(entry => entry.id === id);
            if (!order) {
                main.replaceChildren();
                message(main, 'Order not found.');
                return;
            }
            replaceText(main, orderValues(order));
            action(/router\.push/, () => {location.href = projectUrl(base + '/orders.html');}, main);
            action(/onPrintWaybill/, () => {location.href = projectUrl(base + '/orders/waybill.html?id=' + id);}, main);
            const statusLabels = $$('main span').filter(element => element.textContent.trim() === 'pending');
            statusLabels.forEach((label,index) => badge(label, index === statusLabels.length - 1 ? order.payment_status : order.status));
            const itemPreview = $$('main p').find(element => element.textContent.trim() === 'Suzzy Aroma Javadhu');
            if (itemPreview) {
                const itemRow = itemPreview.closest('.flex.items-start') || itemPreview.closest('.flex');
                if (itemRow) {
                    for (const item of order.items) {
                        const clone = itemRow.cloneNode(true);
                        const [name, sku, amount, total] = $$('p', clone);
                        name.textContent = item.name;
                        sku.hidden = true;
                        amount.textContent = money(item.unit_price) + ' × ' + item.quantity;
                        total.textContent = money(item.line_total);
                        itemRow.before(clone);
                    }
                    itemRow.remove();
                }
            }
            const [advance, cancel] = $$('main button[data-on-click="onClick"]');
            const nextStatus = {pending:'processing',processing:'shipped',shipped:'completed'}[order.status];
            advance.hidden = !nextStatus;
            if (nextStatus) advance.textContent = {processing:'Start Processing',shipped:'Mark Shipped',completed:'Mark Completed'}[nextStatus];
            cancel.hidden = !['pending','processing'].includes(order.status);
            async function move(status) {
                try {
                    await changeDatabase(next => {
                        const entry = next.orders.find(candidate => candidate.id === order.id);
                        entry.status = status;
                        entry.order_status = status;
                    });
                    location.reload();
                } catch (error) {
                    message(main, error.message);
                }
            }
            advance.addEventListener('click', () => move(nextStatus));
            cancel.addEventListener('click', () => {if (confirm('Cancel this demo order?')) move('cancelled');});
        }

        function waybill() {
            const order = data.orders.find(entry => entry.id === id);
            const label = $('#waybill-label');
            if (!order) {
                label.textContent = 'Order not found.';
                return;
            }
            $('[data-order-number]', label).textContent = order.order_number;
            $('[data-recipient]', label).textContent = order.customer_name;
            $('[data-phone]', label).textContent = order.customer_phone;
            $('[data-address]', label).textContent = [order.address_line_1, order.address_line_2, order.postcode, order.city, order.state].filter(Boolean).join(', ');
            $('#print-label').addEventListener('click', () => print());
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
