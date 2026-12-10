const defaultProducts = [
    { id: 1, name: "Campus Hoodie", category: "Apparel", price: 24900, stock: 18, icon: "🧥", sold: 0, color: "#e9edf5", tag: "Campus favourite" },
    { id: 2, name: "KBTU Classic Tee", category: "Apparel", price: 11900, stock: 28, icon: "👕", sold: 0, color: "#eaf0f8", tag: "Everyday essential" },
    { id: 3, name: "Varsity Cap", category: "Apparel", price: 8900, stock: 14, icon: "🧢", sold: 0, color: "#f1eee7", tag: "New" },
    { id: 4, name: "Campus Tote", category: "Accessories", price: 6900, stock: 22, icon: "👜", sold: 0, color: "#f4eee4", tag: "Made for class" },
    { id: 5, name: "KBTU Bottle", category: "Accessories", price: 7900, stock: 6, icon: "🧴", sold: 0, color: "#e8f0f0", tag: "Low stock" },
    { id: 6, name: "Campus Lanyard", category: "Accessories", price: 2900, stock: 35, icon: "🔑", sold: 0, color: "#f0edf6", tag: "Campus essential" },
    { id: 7, name: "Study Notes Set", category: "Stationery", price: 3900, stock: 25, icon: "📓", sold: 0, color: "#f4f0e7", tag: "Study edit" },
    { id: 8, name: "KBTU Notebook", category: "Stationery", price: 3200, stock: 30, icon: "📔", sold: 0, color: "#e9eef7", tag: "Daily notes" },
    { id: 9, name: "Blue Campus Mug", category: "Accessories", price: 5900, stock: 12, icon: "☕", sold: 0, color: "#edf1f5", tag: "Study break" }
];

const legacyDemoNames = ["Wireless Headphones", "Smart Watch", "Laptop Backpack", "Wireless Mouse", "Keyboard", "Portable Speaker"];
const storedProducts = readStore("products", null);
const isOldDemo = Array.isArray(storedProducts) && storedProducts.length > 0 &&
    storedProducts.every(product => legacyDemoNames.includes(product.name) && !product.category);
let products = !storedProducts || isOldDemo ? structuredClone(defaultProducts) : storedProducts.map(product => ({
    ...product,
    category: product.category || "Accessories",
    color: product.color || "#edf1f7",
    tag: product.tag || "KBTU collection"
}));
let orders = readStore("orders", []);
let cart = [];
let activeCategory = "All items";
let databaseConnected = false;
let activeProductId = null;
let pickupScannerStream = null;
let pickupScannerFrame = null;
let myOrders = readStore("myOrders", []);
let myOrderCodes = readStore("myOrderCodes", []);
let adminAuthenticated = false;
let searchRequestNumber = 0;
let currentLanguage = localStorage.getItem("language") === "ru" ? "ru" : "en";

const englishToRussian = {
    "KBTU Campus Store": "Магазин мерча КБТУ", "KBTU CAMPUS STORE home": "На главную магазина КБТУ",
    "Shop": "Магазин", "My Orders": "Мои заказы", "Inventory": "Управление магазином", "BI Dashboard": "BI-панель", "Bag": "Корзина",
    "MADE FOR THE BLUE & WHITE": "В СИНЕ-БЕЛЫХ ЦВЕТАХ", "Carry your": "Возьми с собой", "campus spirit.": "дух кампуса.",
    "Everyday essentials for the people who make KBTU feel like home.": "Мерч для тех, кто считает КБТУ своим домом.", "Explore the collection": "Посмотреть коллекцию",
    "THE CAMPUS EDIT": "КОЛЛЕКЦИЯ КАМПУСА", "Find your": "Найди свой", "daily uniform.": "образ на каждый день.",
    "Thoughtful goods for lectures, late study sessions": "Вещи для лекций и долгих занятий", "and everywhere campus life takes you.": "и всех маршрутов студенческой жизни.",
    "All items": "Все товары", "Apparel": "Одежда", "Accessories": "Аксессуары", "Stationery": "Канцтовары",
    "Search the collection": "Поиск по товарам, категориям и отзывам", "Search products": "Поиск товаров, категорий и отзывов",
    "Loading the product collection…": "Загружаем каталог…", "No products match your search. Try another name or category.": "Ничего не найдено. Попробуй другое название или категорию.",
    "Connected to the database": "Подключено к базе данных", "Database is not connected yet · showing demo products": "Нет соединения с базой · показаны демо-товары",
    "KBTU collection": "Коллекция КБТУ", "Campus favourite": "Любимый мерч", "Everyday essential": "На каждый день", "Made for class": "Для учёбы", "Low stock": "Мало на складе", "Campus essential": "Для кампуса", "Study edit": "Учёба", "Daily notes": "Для заметок", "Study break": "Перерыв на кофе", "New": "Новинка",
    "Rate this item": "Оценить товар", "View details": "Подробнее", "Choose options": "Выбрать вариант", "Add to bag +": "В корзину +", "Sold out": "Нет в наличии",
    "READY WHEN YOU ARE": "ПОРА ЗАКАЗЫВАТЬ", "Your bag": "Корзина", "KBTU Campus Store · Almaty": "Магазин КБТУ · Алматы", "Your bag is waiting for something blue.": "В корзине пока пусто.", "Total": "Итого",
    "Your name": "Твоё имя", "Email address": "Электронная почта", "Pickup date": "Дата получения", "Pickup time": "Время получения", "Pickup location": "Место получения", "Main Hall": "Главный холл", "Student Office": "Студенческий офис", "Place order": "Оформить заказ",
    "YOUR CAMPUS STORE ACTIVITY": "ТВОИ ЗАКАЗЫ", "Your order history is saved in this browser.": "История заказов сохранена в этом браузере.", "No orders yet. Browse the collection and your purchases will appear here.": "Заказов пока нет. Выбери товары в каталоге.", "Pickup code:": "Код получения:", "Show this QR at the pickup desk": "Покажи QR-код на стойке выдачи",
    "STORE OPERATIONS": "УПРАВЛЕНИЕ МАГАЗИНОМ", "A quick view of stock and customer orders.": "Остатки товаров и заказы покупателей.", "Administrator sign-in": "Вход администратора", "Sign in to manage products, discounts, stock, and pickup orders.": "Войди, чтобы управлять товарами, скидками, остатками и самовывозом.", "Admin username": "Логин администратора", "Admin password": "Пароль администратора", "Sign in": "Войти", "Signed in as administrator": "Вход выполнен как администратор", "Sign out": "Выйти",
    "Total orders": "Всего заказов", "Revenue": "Выручка", "Products": "Товары", "Low stock": "Мало на складе", "STOCK CONTROL": "ОСТАТКИ", "Product inventory": "Склад товаров", "ADD TO THE COLLECTION": "ДОБАВИТЬ В КАТАЛОГ", "New product": "Новый товар", "Product name": "Название товара", "Price (₸)": "Цена (₸)", "Stock": "Количество", "Add product": "Добавить товар", "Discount": "Скидка", "Delete": "Удалить",
    "CAMPUS PICKUP": "САМОВЫВОЗ", "Pickup desk": "Стойка выдачи", "Enter the customer's pickup code to find the order and advance its status.": "Введи код или отсканируй QR-код, чтобы найти заказ и изменить его статус.", "Find order": "Найти заказ", "Scan pickup QR": "Сканировать QR-код", "Stop camera": "Остановить камеру", "Enter a code from the customer's order confirmation.": "Введи код из подтверждения заказа.", "Confirmed → Prepared → Ready for pickup → Collected": "Подтверждён → Собран → Готов к выдаче → Выдан",
    "FULFILMENT": "ЗАКАЗЫ", "Customer orders": "Заказы покупателей", "No customer orders yet.": "Заказов пока нет.", "Next status →": "Следующий статус →", "Mark as Prepared": "Отметить как собранный", "Mark Ready for pickup": "Отметить как готовый к выдаче", "Mark as Collected": "Отметить как выданный", "Order has been collected.": "Заказ уже выдан.", "Current status:": "Текущий статус:",
    "KBTU CAMPUS STORE · BUSINESS INTELLIGENCE": "МАГАЗИН КБТУ · БИЗНЕС-АНАЛИТИКА", "Know your": "Знай", "next move.": "следующий шаг.", "A live view of orders and stock recorded in this browser.": "Сводка по товарам и заказам магазина.", "Reporting period": "Период отчёта", "All time": "Всё время", "Last 30 days": "Последние 30 дней", "Last 7 days": "Последние 7 дней",
    "Gross sales": "Продажи", "For selected period": "За выбранный период", "Orders": "Заказы", "Completed checkouts": "Оформленные заказы", "Average order": "Средний чек", "Sales per order": "Продажи на заказ", "Units in stock": "Единиц на складе", "Across the collection": "По всему каталогу",
    "WHAT'S MOVING": "ПОПУЛЯРНОСТЬ", "Units sold by product": "Продажи по товарам", "Units": "Единицы", "COLLECTION MIX": "КАТЕГОРИИ", "Sales by category": "Продажи по категориям", "SIGNALS TO WATCH": "ОБРАТИ ВНИМАНИЕ", "Store insights": "Обзор магазина", "DECISION SUPPORT": "ПОДДЕРЖКА РЕШЕНИЙ", "Stock planning": "Планирование запасов", "WHAT IF?": "ЧТО ЕСЛИ?", "Adjust expected demand to see which products may need a restock.": "Измени ожидаемый спрос и посмотри, что нужно пополнить.", "Demand increase": "Рост спроса", "About this dashboard": "О панели", "Figures summarize products, orders, and inventory loaded from the local demo database.": "Показатели рассчитаны по товарам, заказам и остаткам из демо-базы.",
    "CAMPUS NOTES": "ОТЗЫВЫ СТУДЕНТОВ", "Student reviews": "Отзывы студентов", "Leave a rating": "Оставить оценку", "No reviews yet. Be the first to share what you think.": "Отзывов пока нет. Оставь первый!", "Choose size": "Выбери размер", "Choose color": "Выбери цвет", "available": "в наличии",
    "Name must be up to 100 characters and comment up to 2000 characters.": "Имя — до 100 символов, комментарий — до 2000.", "Enter your name and a valid email address.": "Введи имя и корректную почту.", "Please choose a pickup date and time.": "Выбери дату и время получения.", "Your bag is empty.": "Корзина пустая.", "Some items are no longer available in that quantity.": "Некоторых товаров больше нет в нужном количестве.", "Pickup code not found.": "Код самовывоза не найден.", "Could not update pickup status.": "Не удалось обновить статус самовывоза.", "Could not update product stock.": "Не удалось обновить остаток товара.", "Could not update product discount.": "Не удалось обновить скидку.", "Product not found or already removed.": "Товар не найден или уже удалён.", "No reviews match this search.": "По этому запросу отзывов не найдено.", "Matching reviews": "Подходящие отзывы", "review for": "отзыв о товаре", "Restock": "Пополнить запас", "Current stock covers projected demand based on recorded sales. New sales will make this estimate more useful.": "Текущего запаса хватает для ожидаемого спроса. Новые продажи уточнят прогноз.",
    "KBTU Blue": "Синий КБТУ", "Campus Blue": "Синий кампуса", "Sky Blue": "Голубой", "Royal Blue": "Ярко-синий", "Natural": "Натуральный", "White": "Белый",
    "A soft, comfortable layer for early lectures, cool evenings and long study sessions. Finished in classic KBTU blue.": "Мягкое худи для лекций, прохладных вечеров и долгих занятий в классическом синем цвете КБТУ.",
    "An easy everyday T-shirt with a clean campus look. Wear it on its own or under your favourite hoodie.": "Удобная футболка на каждый день в стиле кампуса. Её можно носить отдельно или под худи.",
    "A lightweight cap with a curved brim for sunny walks between classes and weekends around Almaty.": "Лёгкая кепка с изогнутым козырьком для прогулок между парами и выходных в Алматы.",
    "A roomy reusable tote for notebooks, a laptop sleeve and all the little things you carry across campus.": "Вместительная сумка для тетрадей, ноутбука и всего, что нужно в кампусе.",
    "A reusable bottle for keeping water close through lectures, library time and the walk home.": "Многоразовая бутылка для воды на лекциях, в библиотеке и по дороге домой.",
    "Keep your student card and keys together with a simple, campus-ready lanyard.": "Держи студенческий пропуск и ключи вместе с удобным шнурком.",
    "A handy stationery set for lecture notes, study plans and quick reminders.": "Набор канцелярии для конспектов, планов и заметок.",
    "A clean, sturdy notebook for class notes, ideas and project planning.": "Прочная тетрадь для конспектов, идей и планирования проектов.",
    "A cheerful mug for coffee, tea or a well-earned break between classes.": "Кружка для кофе, чая и заслуженного перерыва между парами.",
    "Confirmed": "Подтверждён", "Prepared": "Собран", "Ready for pickup": "Готов к выдаче", "Collected": "Выдан", "Processing": "В обработке", "Shipped": "Отправлен", "Delivered": "Доставлен",
    "Point the camera at the customer's QR code.": "Наведи камеру на QR-код покупателя.", "Camera scan is unavailable here. Enter the pickup code above.": "Сканирование здесь недоступно. Введи код самовывоза выше.", "Allow camera access, or enter the pickup code above.": "Разреши доступ к камере или введи код самовывоза выше.", "Could not start camera. Enter the pickup code above.": "Не удалось включить камеру. Введи код самовывоза выше.", "Could not reach the server. Start the app and try again.": "Нет связи с сервером. Запусти сайт и попробуй ещё раз.", "Incorrect username or password.": "Неверный логин или пароль.", "Configure ADMIN_USERNAME, ADMIN_PASSWORD, and a 32-character SESSION_SECRET in the private .env file.": "Добавь ADMIN_USERNAME, ADMIN_PASSWORD и SESSION_SECRET длиной не менее 32 символов в локальный файл .env.", "Your name for the review:": "Твоё имя для отзыва:", "Comment (optional):": "Комментарий (необязательно):", "Enter your name, a rating from 1 to 5, and a comment of up to 2000 characters.": "Введи имя, оценку от 1 до 5 и комментарий до 2000 символов.", "Please enter your name and a valid email address.": "Введи имя и корректную почту.", "Please enter your name and pickup date/time.": "Введи имя и выбери дату/время получения.", "Enter a product name, supported category, positive price and valid stock quantity.": "Введи название, категорию, положительную цену и корректный остаток.", "Remove": "Удалить", "Add products to see sales here.": "Добавь товары, чтобы увидеть продажи.", "No categories to show.": "Нет категорий для отображения.", "Projected demand:": "Ожидаемый спрос:", "All products above low-stock level": "Остатки всех товаров выше минимального уровня",
    "Main navigation": "Главное меню", "Filter by category": "Фильтр по категории", "Close product details": "Закрыть подробности товара", "Close": "Закрыть", "Product details": "Подробности товара", "Blue & white, wherever you go. · Academic project prototype": "Сине-белый стиль, куда бы ты ни пошёл. · Учебный прототип", "Demo products and transactions · © 2026": "Демо-товары и заказы · © 2026", "No reviews yet. Be the first to share what you think.": "Отзывов пока нет. Оставь первый!", "Loved this campus item.": "Мне понравился этот товар КБТУ.", "Your order history is saved in this browser.": "Здесь показаны заказы, сохранённые в этом браузере.", "Could not save your review.": "Не удалось сохранить отзыв.", "Could not save the order.": "Не удалось сохранить заказ.", "Could not load products from the database.": "Не удалось загрузить товары из базы данных.", "Could not load product reviews.": "Не удалось загрузить отзывы.", "Could not update product.": "Не удалось обновить товар.", "Restock attention:": "Нужно пополнить запас:", "Search across products, categories, and reviews.": "Поиск по товарам, категориям и отзывам.", "Remove this product?": "Убрать этот товар?",
    "recorded in the selected period, generating": "за выбранный период, выручка составила", "leads the collection with": "лидирует в каталоге с", "unit sold.": "товаром в продаже.", "units sold.": "товарами в продаже.", "No sales recorded for this period yet. Your first order will reveal what customers like.": "За этот период продаж пока нет. Первые заказы покажут, что нравится покупателям.", "Restock attention:": "Нужно пополнить запас:", "fewer than 5 units left.": "осталось меньше 5 штук.", "Inventory looks healthy:": "С остатками всё хорошо:", "no products are below the 5-unit alert level.": "нет товаров с остатком меньше 5 штук.", "Add to bag": "В корзину", "KBTU student": "Студент КБТУ", "Date not recorded": "Дата не указана", " in stock": " в наличии", " product": " товар", " products": " товаров", "Size ": "Размер ", "Color ": "Цвет ",
    "There is not enough stock for that quantity.": "Не хватает остатка товара для этого количества.", "Could not save the order. Please try again.": "Не удалось сохранить заказ. Попробуй ещё раз.", "Enter a product name, a positive price and a valid stock quantity.": "Введи название товара, положительную цену и корректный остаток.",
    "Admin sign-in is required.": "Сначала войди как администратор.", "Could not add the product.": "Не удалось добавить товар.", "Could not load orders from the database.": "Не удалось загрузить заказы из базы данных.", "Could not load product reviews.": "Не удалось загрузить отзывы.", "Could not load products from the database.": "Не удалось загрузить товары из базы данных.", "Could not load this order.": "Не удалось загрузить заказ.", "Could not look up the pickup code.": "Не удалось найти код самовывоза.", "Could not remove product.": "Не удалось убрать товар из каталога.", "Could not save product review.": "Не удалось сохранить отзыв.", "Could not search product reviews.": "Не удалось найти отзывы.", "Could not update order status.": "Не удалось обновить статус заказа.", "A product ID and a stock change of +1 or -1 are required.": "Нужен номер товара и изменение остатка на +1 или −1.", "A valid order ID and status are required.": "Нужны корректные номер заказа и статус.", "An item is unavailable in the requested quantity. Refresh the catalog and try again.": "Товара в таком количестве нет. Обнови каталог и попробуй снова.", "Choose a discount from 0 to 100 percent and a valid date range.": "Выбери скидку от 0 до 100% и корректный период.", "Enter a name, supported category, positive price and valid stock quantity.": "Введи название, категорию, положительную цену и корректный остаток.", "Enter your contact details, a valid pickup date and time, a pickup location, and at least one item.": "Введи контакты, дату и время получения, место выдачи и хотя бы один товар.", "One or more cart items are invalid.": "Один или несколько товаров в корзине указаны неверно.", "Order status changed. Look up the code again.": "Статус заказа изменился. Найди его по коду ещё раз.", "Product category is missing from the database.": "Категории товара нет в базе данных.", "Product was not found or stock cannot go below zero.": "Товар не найден или остаток не может быть меньше нуля.", "This order has already been collected.": "Этот заказ уже выдан.", "Could not update the discount.": "Не удалось обновить скидку."
};
const russianToEnglish = Object.fromEntries(Object.entries(englishToRussian).map(([english, russian]) => [russian, english]));

function translateText(value) {
    const dictionary = currentLanguage === "ru" ? englishToRussian : russianToEnglish;
    const trimmed = value.trim();
    let translated = dictionary[trimmed];
    if (translated === undefined && currentLanguage === "ru") {
        let match = trimmed.match(/^(\d+) available$/);
        if (match) translated = `В наличии: ${match[1]}`;
        match = trimmed.match(/^(\d+(?:\.\d+)?) · (\d+) ratings?$/);
        if (match) translated = `${match[1]} · оценок: ${match[2]}`;
        match = trimmed.match(/^(\d+) reviews?$/);
        if (match) translated = `Отзывов: ${match[1]}`;
        match = trimmed.match(/^Connected to the database · (\d+) products loaded$/);
        if (match) translated = `Подключено к базе данных · товаров: ${match[1]}`;
        match = trimmed.match(/^(\d+) sold$/);
        if (match) translated = `Продано: ${match[1]}`;
        match = trimmed.match(/^Order #(\d+)$/);
        if (match) translated = `Заказ №${match[1]}`;
        match = trimmed.match(/^Pickup: (.+)$/);
        if (match) translated = `Самовывоз: ${match[1]}`;
        match = trimmed.match(/^Rate (.+) ([1-5]) out of 5 stars$/);
        if (match) translated = `Оценить «${match[1]}» на ${match[2]} из 5`;
        match = trimmed.match(/^Write a ([1-5]) star review$/);
        if (match) translated = `Оставить отзыв на ${match[1]} звёзд`;
        match = trimmed.match(/^([\d.]+) out of 5 stars$/);
        if (match) translated = `${match[1]} из 5 звёзд`;
        match = trimmed.match(/^QR code for pickup (.+)$/);
        if (match) translated = `QR-код для получения ${match[1]}`;
        match = trimmed.match(/^(\d+) orders?$/);
        if (match) translated = `Заказов: ${match[1]}`;
        match = trimmed.match(/^(\d+) units in stock$/);
        if (match) translated = `Единиц на складе: ${match[1]}`;
        match = trimmed.match(/^QR found: (.+)$/);
        if (match) translated = `QR найден: ${match[1]}`;
        match = trimmed.match(/^(\d+) product(s?) below 5 units$/);
        if (match) translated = `Товаров с остатком менее 5 штук: ${match[1]}`;
    } else if (translated === undefined && currentLanguage === "en") {
        let match = trimmed.match(/^В наличии: (\d+)$/);
        if (match) translated = `${match[1]} available`;
        match = trimmed.match(/^(\d+(?:\.\d+)?) · оценок: (\d+)$/);
        if (match) translated = `${match[1]} · ${match[2]} ratings`;
        match = trimmed.match(/^Отзывов: (\d+)$/);
        if (match) translated = `${match[1]} reviews`;
        match = trimmed.match(/^Подключено к базе данных · товаров: (\d+)$/);
        if (match) translated = `Connected to the database · ${match[1]} products loaded`;
        match = trimmed.match(/^Продано: (\d+)$/);
        if (match) translated = `${match[1]} sold`;
        match = trimmed.match(/^Заказ №(\d+)$/);
        if (match) translated = `Order #${match[1]}`;
        match = trimmed.match(/^Самовывоз: (.+)$/);
        if (match) translated = `Pickup: ${match[1]}`;
        match = trimmed.match(/^Оценить «(.+)» на ([1-5]) из 5$/);
        if (match) translated = `Rate ${match[1]} ${match[2]} out of 5 stars`;
        match = trimmed.match(/^Оставить отзыв на ([1-5]) звёзд$/);
        if (match) translated = `Write a ${match[1]} star review`;
        match = trimmed.match(/^([\d.]+) из 5 звёзд$/);
        if (match) translated = `${match[1]} out of 5 stars`;
        match = trimmed.match(/^QR-код для получения (.+)$/);
        if (match) translated = `QR code for pickup ${match[1]}`;
        match = trimmed.match(/^Заказов: (\d+)$/);
        if (match) translated = `${match[1]} orders`;
        match = trimmed.match(/^Единиц на складе: (\d+)$/);
        if (match) translated = `${match[1]} units in stock`;
        match = trimmed.match(/^QR найден: (.+)$/);
        if (match) translated = `QR found: ${match[1]}`;
        match = trimmed.match(/^Товаров с остатком менее 5 штук: (\d+)$/);
        if (match) translated = `${match[1]} products below 5 units`;
    }
    if (translated === undefined) return value;
    return value.replace(trimmed, translated);
}

function translateNode(root) {
    if (root.nodeType === Node.TEXT_NODE) {
        root.data = translateText(root.data);
        return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    const elements = root === document ? [document.documentElement, ...document.querySelectorAll("body *")] : [root, ...root.querySelectorAll("*")];
    for (const element of elements) {
        for (const child of element.childNodes) if (child.nodeType === Node.TEXT_NODE) child.data = translateText(child.data);
        for (const attribute of ["placeholder", "aria-label", "title"]) {
            if (element.hasAttribute?.(attribute)) element.setAttribute(attribute, translateText(element.getAttribute(attribute)));
        }
    }
    document.documentElement.lang = currentLanguage;
    document.title = currentLanguage === "ru" ? "Магазин мерча КБТУ" : "KBTU Campus Store";
    const toggle = document.getElementById("language-toggle");
    if (toggle) toggle.textContent = currentLanguage === "ru" ? "EN" : "RU";
}

function toggleLanguage() {
    currentLanguage = currentLanguage === "en" ? "ru" : "en";
    localStorage.setItem("language", currentLanguage);
    translateNode(document);
}

function localizedMessage(message) {
    if (currentLanguage === "en") return russianToEnglish[message] || message;
    return englishToRussian[message] || message;
}

const languageObserver = new MutationObserver(records => {
    if (currentLanguage === "en") return;
    for (const record of records) for (const node of record.addedNodes) translateNode(node);
});
languageObserver.observe(document.body, { childList: true, subtree: true });

function readStore(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value === null ? fallback : value;
    } catch (error) {
        return fallback;
    }
}

function saveData() {
    localStorage.setItem("products", JSON.stringify(products));
    localStorage.setItem("orders", JSON.stringify(orders));
    localStorage.setItem("myOrders", JSON.stringify(myOrders));
    localStorage.setItem("myOrderCodes", JSON.stringify(myOrderCodes));
}

function rememberCustomerOrder(order) {
    if (!order?.pickup_code) return;
    myOrderCodes = [order.pickup_code, ...myOrderCodes.filter(code => code !== order.pickup_code)].slice(0, 50);
    myOrders = [order, ...myOrders.filter(saved => saved.pickup_code !== order.pickup_code)];
    saveData();
}

function money(value) {
    return Math.round(Number(value) || 0).toLocaleString(currentLanguage === "ru" ? "ru-KZ" : "en-US");
}

function currentPrice(product) {
    const discount = Number(product.discount_percent || 0);
    return Math.round(Number(product.price) * (100 - discount) / 100);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[character]));
}

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => page.classList.toggle("active", page.id === pageId));
    document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.page === pageId));
    if (pageId === "orders") {
        renderOrders();
        loadMyOrdersFromDatabase();
    }
    if (pageId === "admin") loadAdminSession();
    if (pageId === "dashboard") renderDashboard();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderCategoryFilters() {
    const categories = ["All items", ...new Set(products.map(product => product.category || "Accessories"))];
    if (!categories.includes(activeCategory)) activeCategory = "All items";
    const container = document.getElementById("category-filters");
    container.innerHTML = categories.map(category => `
        <button class="filter-chip ${category === activeCategory ? "active" : ""}" data-category="${escapeHtml(category)}">${escapeHtml(category)}</button>
    `).join("");
    container.querySelectorAll("[data-category]").forEach(button => {
        button.addEventListener("click", () => setCategory(button.dataset.category));
    });
}

function setCategory(category) {
    activeCategory = category;
    renderCategoryFilters();
    renderProducts();
}

function renderProducts() {
    const search = document.getElementById("search").value.trim().toLowerCase();
    const categoryTerm = { "одежда": "apparel", "аксессуары": "accessories", "канцтовары": "stationery", "все товары": "all items" }[search] || search;
    const filtered = products.filter(product =>
        (activeCategory === "All items" || product.category === activeCategory) &&
        `${product.name} ${product.category}`.toLowerCase().includes(categoryTerm)
    );
    document.getElementById("products").innerHTML = filtered.map(product => {
        const rating = Number(product.rating || 0);
        const ratingCount = Number(product.rating_count || 0);
        const discount = Number(product.discount_percent || 0);
        return `
        <article class="product-card">
            <div class="product-image" style="--product-bg:${escapeHtml(product.color || "#edf1f7")}">
                <span class="product-tag">${escapeHtml(product.tag || product.category)}</span>
                ${discount ? `<span class="discount-tag">-${discount}%</span>` : ""}
                ${product.imageUrl ? `<img class="product-photo" src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}">` : `<span class="product-emoji" aria-hidden="true">${escapeHtml(product.icon || "🎓")}</span>`}
            </div>
            <div class="product-meta"><div><h3>${escapeHtml(product.name)}</h3><p class="category-label">${escapeHtml(product.category || "Accessories")}</p>
                <div class="product-rating" aria-label="${ratingCount ? `${rating} out of 5 stars` : "Rate this product"}">
                    <div class="rating-stars">${[1, 2, 3, 4, 5].map(star => `<button class="rating-star ${star <= Math.round(rating) ? "filled" : ""}" type="button" aria-label="Rate ${escapeHtml(product.name)} ${star} out of 5 stars" title="Rate ${star} out of 5" onclick="submitRating(${Number(product.id)}, ${star})">★</button>`).join("")}</div>
                    <span>${ratingCount ? `${rating.toFixed(1)} · ${ratingCount} rating${ratingCount === 1 ? "" : "s"}` : "Rate this item"}</span>
                </div></div>
                <div class="product-price-wrap">${discount ? `<s class="original-price">${money(product.price)} ₸</s>` : ""}<span class="product-price">${money(currentPrice(product))} ₸</span></div></div>
            <button class="details-link" type="button" onclick="openProductDetails(${Number(product.id)})">View details <span>↗</span></button>
            <div class="product-bottom"><span class="stock-label ${product.stock < 5 ? "low" : ""}">${product.stock > 0 ? `${product.stock} available` : "Sold out"}</span>
                <button class="add-btn" onclick="${hasProductOptions(product) ? `openProductDetails(${Number(product.id)})` : `addToCart(${Number(product.id)})`}" ${product.stock <= 0 ? "disabled" : ""}>${hasProductOptions(product) ? "Choose options" : "Add to bag +"}</button></div>
        </article>
        `;
    }).join("") || '<p class="empty-state">No products match your search. Try another name or category.</p>';
    if (!search) {
        document.getElementById("search-extra-results").innerHTML = "";
        return;
    }
    const localReviews = products.flatMap(product => (product.reviews || []).filter(review => `${review.customer_name || ""} ${review.comment || ""}`.toLowerCase().includes(search)).map(review => ({ ...review, product_id: product.id, product_name: product.name })));
    renderReviewSearchResults(localReviews, search);
    if (databaseConnected && search.length >= 2) {
        const requestNumber = ++searchRequestNumber;
        fetch(`/api/reviews/search?q=${encodeURIComponent(search)}`).then(response => response.ok ? response.json() : []).then(reviews => {
            if (requestNumber === searchRequestNumber && document.getElementById("search").value.trim().toLowerCase() === search) renderReviewSearchResults(reviews, search);
        }).catch(() => {});
    }
}

function renderReviewSearchResults(reviews, search) {
    const container = document.getElementById("search-extra-results");
    const matches = reviews.slice(0, 8);
    container.innerHTML = matches.length ? `<h3>Matching reviews</h3><div class="search-review-grid">${matches.map(review => `
        <article class="search-review"><div class="search-review-heading"><b>${escapeHtml(review.product_name)}</b><span>${"★".repeat(Number(review.rating))}${"☆".repeat(5 - Number(review.rating))}</span></div>
            <p>${escapeHtml(review.comment || "Loved this campus item.")}</p><small>${escapeHtml(review.customer_name || "KBTU student")}</small>
            <button class="details-link" type="button" onclick="openProductDetails(${Number(review.product_id)})">View details ↗</button></article>`).join("")}</div>`
        : (search.length >= 2 ? '<p class="search-no-reviews">No reviews match this search.</p>' : "");
}

function productDescription(product) {
    const descriptions = {
        "Campus Hoodie": "A soft, comfortable layer for early lectures, cool evenings and long study sessions. Finished in classic KBTU blue.",
        "KBTU Classic Tee": "An easy everyday T-shirt with a clean campus look. Wear it on its own or under your favourite hoodie.",
        "Varsity Cap": "A lightweight cap with a curved brim for sunny walks between classes and weekends around Almaty.",
        "Campus Tote": "A roomy reusable tote for notebooks, a laptop sleeve and all the little things you carry across campus.",
        "KBTU Bottle": "A reusable bottle for keeping water close through lectures, library time and the walk home.",
        "Campus Lanyard": "Keep your student card and keys together with a simple, campus-ready lanyard.",
        "Study Notes Set": "A handy stationery set for lecture notes, study plans and quick reminders.",
        "KBTU Notebook": "A clean, sturdy notebook for class notes, ideas and project planning.",
        "Blue Campus Mug": "A cheerful mug for coffee, tea or a well-earned break between classes."
    };
    return product.description || descriptions[product.name] || `A ${String(product.category || "campus").toLowerCase()} essential from the KBTU Campus Store.`;
}

function productOptions(product) {
    if (product.product_options && typeof product.product_options === "object" && Object.keys(product.product_options).length) {
        return product.product_options;
    }
    const name = product.name.toLowerCase();
    if (name.includes("hoodie") || name.includes("tee") || name.includes("t-shirt")) {
        return { size: ["XS", "S", "M", "L", "XL", "XXL"], color: ["KBTU Blue", "White"] };
    }
    if (name.includes("cap")) return { color: ["KBTU Blue", "White"] };
    if (name.includes("bottle")) return { color: ["KBTU Blue", "White", "Sky Blue"] };
    if (name.includes("tote")) return { color: ["KBTU Blue", "Natural"] };
    if (name.includes("mug")) return { color: ["Campus Blue", "White"] };
    if (name.includes("lanyard")) return { color: ["KBTU Blue", "Royal Blue"] };
    if (name.includes("notebook")) return { color: ["KBTU Blue", "White"] };
    return {};
}

function hasProductOptions(product) {
    return Object.keys(productOptions(product)).length > 0;
}

async function openProductDetails(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    activeProductId = id;
    renderProductDetails(product);
    document.getElementById("product-modal").hidden = false;
    document.body.classList.add("modal-open");
    if (databaseConnected) {
        try {
            const response = await fetch(`/api/products/${id}/reviews`);
            if (response.ok && activeProductId === id) {
                product.reviews = await response.json();
                renderProductDetails(product);
            }
        } catch (error) {
            console.error("Could not load product reviews:", error);
        }
    }
}

function renderProductDetails(product) {
    const options = productOptions(product);
    const reviewList = Array.isArray(product.reviews) ? product.reviews : [];
    const optionSelect = (key, label) => options[key] ? `
        <label class="detail-option">${label}
            <select id="detail-${key}">${options[key].map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}</select>
        </label>` : "";
    const rating = Number(product.rating || 0);
    document.getElementById("product-detail-content").innerHTML = `
        <div class="detail-visual" style="--product-bg:${escapeHtml(product.color || "#edf1f7")}">
            ${product.imageUrl ? `<img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}">` : `<span>${escapeHtml(product.icon || "🎓")}</span>`}
            <small>KBTU CAMPUS STORE</small>
        </div>
        <div class="detail-copy">
            <p class="eyebrow">${escapeHtml(product.category || "CAMPUS COLLECTION")}</p>
            <h2>${escapeHtml(product.name)}</h2>
            <div class="detail-rating"><span>${"★".repeat(Math.round(rating))}${"☆".repeat(5 - Math.round(rating))}</span><b>${rating ? rating.toFixed(1) : "New"}</b><small>${Number(product.rating_count || 0)} reviews</small></div>
            <p class="detail-description">${escapeHtml(productDescription(product))}</p>
            <div class="detail-price">${product.discount_percent ? `<s>${money(product.price)} ₸</s>` : ""}<b>${money(currentPrice(product))} ₸</b></div>
            <div class="detail-options">${optionSelect("size", "Choose size")}${optionSelect("color", "Choose color")}</div>
            <p class="detail-stock">${product.stock > 0 ? `${product.stock} available` : "Sold out"}</p>
            <button class="primary-btn detail-add" onclick="addToCart(${Number(product.id)}, true)" ${product.stock <= 0 ? "disabled" : ""}>Add to bag <span>→</span></button>
            <section class="detail-reviews"><div class="detail-reviews-heading"><div><p class="eyebrow">CAMPUS NOTES</p><h3>Student reviews</h3></div><div class="detail-write"><small>Leave a rating</small><span>${[1, 2, 3, 4, 5].map(star => `<button class="rating-star" type="button" aria-label="Write a ${star} star review" onclick="submitRating(${Number(product.id)}, ${star})">★</button>`).join("")}</span></div></div>
                ${reviewList.length ? `<div class="detail-review-list">${reviewList.map(review => `<article class="detail-review"><div><b>${escapeHtml(review.customer_name || "KBTU student")}</b><span>${"★".repeat(Number(review.rating))}${"☆".repeat(5 - Number(review.rating))}</span></div><p>${escapeHtml(review.comment || "Loved this campus item.")}</p></article>`).join("")}</div>` : `<p class="review-empty">No reviews yet. Be the first to share what you think.</p>`}
            </section>
        </div>`;
}

function closeProductDetails() {
    activeProductId = null;
    document.getElementById("product-modal").hidden = true;
    document.body.classList.remove("modal-open");
}

async function loadProductsFromDatabase() {
    const status = document.getElementById("connection-status");
    try {
        const response = await fetch("/api/products");
        if (!response.ok) throw new Error("API response was not successful");
        const rows = await response.json();
        databaseConnected = true;
        products = rows.map(row => {
            const category = row.category || "Accessories";
            const categoryStyle = {
                Apparel: { icon: "🎓", color: "#e9edf5" },
                Accessories: { icon: "🎒", color: "#edf1f5" },
                Stationery: { icon: "📓", color: "#f4f0e7" }
            }[category] || { icon: "🎓", color: "#edf1f7" };
            return {
                id: Number(row.id), name: row.name, category,
                description: row.description || "",
                product_options: row.product_options || {},
                price: Number(row.price), stock: Number(row.stock), sold: 0,
                rating: Number(row.rating || 0), rating_count: Number(row.rating_count || 0),
                discount_percent: Number(row.discount_percent || 0),
                discount_start_date: row.discount_start_date || "",
                discount_end_date: row.discount_end_date || "",
                reviews: Array.isArray(row.reviews) ? row.reviews : [],
                icon: categoryStyle.icon, color: categoryStyle.color,
                tag: "KBTU collection", imageUrl: row.image_url || ""
            };
        });
        status.textContent = `Connected to the database · ${products.length} products loaded`;
        status.className = "connection-status connected";
        renderCategoryFilters();
        renderProducts();
        await loadMyOrdersFromDatabase();
        if (adminAuthenticated) await loadOrdersFromDatabase();
        if (document.getElementById("dashboard").classList.contains("active")) renderDashboard();
    } catch (error) {
        status.textContent = "Database is not connected yet · showing demo products";
        status.className = "connection-status offline";
    }
}

async function submitRating(id, value) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    const customerName = (prompt(localizedMessage("Your name for the review:")) || "").trim();
    if (!customerName) return;
    const comment = (prompt(localizedMessage("Comment (optional):")) || "").trim();
    if (customerName.length > 100 || comment.length > 2000) {
        alert(localizedMessage("Name must be up to 100 characters and comment up to 2000 characters."));
        return;
    }
    if (databaseConnected) {
        try {
            const response = await fetch(`/api/products/${id}/reviews`, {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rating: value, customerName, comment })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not save your review.");
            product.rating = Number(result.rating);
            product.rating_count = Number(result.rating_count);
            product.reviews = [result.review, ...(product.reviews || [])].slice(0, 30);
        } catch (error) {
            alert(localizedMessage(error.message));
            return;
        }
    } else {
        const count = Number(product.rating_count || 0);
        product.rating = ((Number(product.rating || 0) * count) + value) / (count + 1);
        product.rating_count = count + 1;
        product.reviews = [{ customer_name: customerName, rating: value, comment }, ...(product.reviews || [])].slice(0, 2);
    }
    // Keep demo/offline reviews across refreshes; when PostgreSQL is connected,
    // its review rows remain authoritative and are reloaded by loadProductsFromDatabase.
    saveData();
    renderProducts();
    if (activeProductId === id) renderProductDetails(product);
}

async function loadOrdersFromDatabase() {
    if (!adminAuthenticated) return;
    try {
        const response = await fetch("/api/orders");
        if (!response.ok) throw new Error("Could not load orders");
        orders = await response.json();
        if (document.getElementById("admin").classList.contains("active")) renderAdmin();
        if (document.getElementById("dashboard").classList.contains("active")) renderDashboard();
    } catch (error) {
        console.error(error);
    }
}

async function loadMyOrdersFromDatabase() {
    if (!databaseConnected) return;
    const codes = [...new Set(readStore("myOrderCodes", myOrderCodes))];
    if (!codes.length) return;
    const loaded = await Promise.all(codes.map(async code => {
        try {
            const response = await fetch(`/api/orders/by-code/${encodeURIComponent(code)}`);
            return response.ok ? await response.json() : null;
        } catch { return null; }
    }));
    myOrders = loaded.filter(Boolean);
    saveData();
    if (document.getElementById("orders").classList.contains("active")) renderOrders();
}

async function loadAdminSession() {
    const loginPanel = document.getElementById("admin-login-panel");
    const workspace = document.getElementById("admin-workspace");
    const message = document.getElementById("admin-login-message");
    try {
        const response = await fetch("/api/auth/session");
        const session = await response.json();
        adminAuthenticated = Boolean(response.ok && session.authenticated && session.role === "admin");
    } catch {
        adminAuthenticated = false;
        message.textContent = "Could not reach the server. Start the app and try again.";
    }
    loginPanel.hidden = adminAuthenticated;
    workspace.hidden = !adminAuthenticated;
    if (adminAuthenticated) {
        message.textContent = "";
        if (databaseConnected) await loadOrdersFromDatabase();
        renderAdmin();
    }
}

async function submitAdminLogin(event) {
    event.preventDefault();
    const message = document.getElementById("admin-login-message");
    message.textContent = "";
    try {
        const response = await fetch("/api/auth/login", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: document.getElementById("admin-username").value, password: document.getElementById("admin-password").value })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not sign in.");
        adminAuthenticated = true;
        document.getElementById("admin-password").value = "";
        await loadAdminSession();
    } catch (error) {
        message.textContent = error.message;
    }
}

async function adminLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    adminAuthenticated = false;
    orders = [];
    document.getElementById("admin-workspace").hidden = true;
    document.getElementById("admin-login-panel").hidden = false;
    document.getElementById("admin-password").value = "";
}

function addToCart(id, fromDetails = false) {
    const product = products.find(item => item.id === id);
    if (!product) return;
    const options = {};
    if (fromDetails) {
        if (document.getElementById("detail-size")) options.size = document.getElementById("detail-size").value;
        if (document.getElementById("detail-color")) options.color = document.getElementById("detail-color").value;
    }
    const optionKey = JSON.stringify(options);
    const cartItem = cart.find(item => item.id === id && JSON.stringify(item.options || {}) === optionKey);
    const totalForProduct = cart.filter(item => item.id === id).reduce((sum, item) => sum + item.quantity, 0);
    if (totalForProduct >= product.stock) {
        alert(localizedMessage("There is not enough stock for that quantity."));
        return;
    }
    if (cartItem) cartItem.quantity++;
    else cart.push({ id, quantity: 1, options });
    renderCart();
    if (fromDetails) closeProductDetails();
}

function renderCart() {
    const container = document.getElementById("cart-items");
    let total = 0;
    let count = 0;
    const lines = cart.map((item, index) => {
        const product = products.find(entry => entry.id === item.id);
        if (!product) return "";
        total += currentPrice(product) * item.quantity;
        count += item.quantity;
        const selected = [item.options?.size && `Size ${item.options.size}`, item.options?.color && `Color ${item.options.color}`].filter(Boolean).join(" · ");
        return `<div class="cart-item"><div><b>${escapeHtml(product.name)} × ${item.quantity}</b><p>${selected ? `${escapeHtml(selected)} · ` : ""}${escapeHtml(product.category)}${product.discount_percent ? ` · ${product.discount_percent}% off` : ""}</p></div><b>${money(currentPrice(product) * item.quantity)} ₸</b><button class="remove-btn" onclick="removeCartItem(${index})">Remove</button></div>`;
    });
    container.innerHTML = lines.join("") || '<p class="empty-panel">Your bag is waiting for something blue.</p>';
    document.getElementById("cart-total").textContent = money(total);
    document.getElementById("cart-count").textContent = count;
}

function removeFromCart(id) {
    cart = cart.filter(item => item.id !== id);
    renderCart();
}

function removeCartItem(index) {
    cart.splice(index, 1);
    renderCart();
}

async function checkout() {
    const name = document.getElementById("customer-name").value.trim();
    const email = document.getElementById("customer-email").value.trim();
    const pickupDate = document.getElementById("pickup-date").value;
    const pickupTime = document.getElementById("pickup-time").value;
    const pickupLocation = document.getElementById("pickup-location").value;
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert(localizedMessage("Please enter your name and a valid email address."));
        return;
    }
    if (!pickupDate || !pickupTime) {
        alert(localizedMessage("Please choose a pickup date and time."));
        return;
    }
    if (!cart.length) {
        alert(localizedMessage("Your bag is empty."));
        return;
    }
    const requestedByProduct = new Map();
    for (const item of cart) requestedByProduct.set(item.id, (requestedByProduct.get(item.id) || 0) + item.quantity);
    for (const [productId, quantity] of requestedByProduct) {
        const product = products.find(entry => entry.id === productId);
        if (!product || product.stock < quantity) {
            alert(localizedMessage("Some items are no longer available in that quantity."));
            return;
        }
    }
    if (databaseConnected) {
        try {
            const response = await fetch("/api/orders", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ customerName: name, customerEmail: email, pickupDate, pickupTime, pickupLocation, items: cart.map(item => ({ productId: item.id, quantity: item.quantity, options: item.options || {} })) })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not place the order.");
            cart = [];
            renderCart();
            rememberCustomerOrder(result);
            document.getElementById("customer-name").value = "";
            document.getElementById("customer-email").value = "";
            document.getElementById("pickup-date").value = "";
            document.getElementById("pickup-time").value = "";
            await loadProductsFromDatabase();
            alert(currentLanguage === "ru" ? `Заказ сохранён! Код получения: ${result.pickup_code}` : `Order saved! Pickup code: ${result.pickup_code}`);
            showPage("orders");
            return;
        } catch (error) {
            alert(localizedMessage(error.message || "Could not save the order."));
            return;
        }
    }
    let total = 0;
    const orderItems = cart.map(item => {
        const product = products.find(entry => entry.id === item.id);
        product.stock -= item.quantity;
        product.sold = (product.sold || 0) + item.quantity;
        total += currentPrice(product) * item.quantity;
        const variant = [item.options?.size && `Size ${item.options.size}`, item.options?.color && `Color ${item.options.color}`].filter(Boolean).join(", ");
        return { name: variant ? `${product.name} (${variant})` : product.name, category: product.category, quantity: item.quantity, price: currentPrice(product) };
    });
    const localCode = `KBTU-${Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
    const order = {
        id: Date.now(), customer: name, email, items: orderItems, total,
        status: "Confirmed", date: new Date().toISOString(), pickup_date: pickupDate,
        pickup_time: pickupTime, pickup_location: pickupLocation,
        pickup_code: localCode
    };
    orders.push(order);
    cart = [];
    saveData();
    renderCart();
    renderProducts();
    document.getElementById("customer-name").value = "";
    document.getElementById("customer-email").value = "";
    document.getElementById("pickup-date").value = "";
    document.getElementById("pickup-time").value = "";
    alert(currentLanguage === "ru" ? `Заказ оформлен! Код получения: ${order.pickup_code}` : `Order placed! Pickup code: ${order.pickup_code}`);
    showPage("orders");
}

function displayDate(date) {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? String(date || "Date not recorded") : parsed.toLocaleDateString(currentLanguage === "ru" ? "ru-KZ" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function renderOrders() {
    const container = document.getElementById("order-list");
    const visibleOrders = databaseConnected ? myOrders : orders;
    if (!visibleOrders.length) {
        container.innerHTML = '<p class="empty-panel">No orders yet. Browse the collection and your purchases will appear here.</p>';
        return;
    }
    container.innerHTML = [...visibleOrders].map(order => `
        <div class="order-item"><div><h3>Order #${escapeHtml(order.id)}</h3><p>${escapeHtml(displayDate(order.date))} · ${escapeHtml(order.customer)}</p><p>${(order.items || []).map(item => `${escapeHtml(item.name)} × ${Number(item.quantity)}`).join(", ")}</p><p class="status">${escapeHtml(order.status)}</p>${order.pickup_code ? `<p class="pickup-code">Pickup code: <b>${escapeHtml(order.pickup_code)}</b></p><p>Collect on ${escapeHtml(displayDate(order.pickup_date))} at ${escapeHtml(String(order.pickup_time || "").slice(0, 5))} · ${escapeHtml(order.pickup_location)}</p><div class="order-qr"><img src="/api/qr/${encodeURIComponent(order.pickup_code)}.svg" alt="QR code for pickup ${escapeHtml(order.pickup_code)}"><small>Show this QR at the pickup desk</small></div>` : ""}</div><b class="order-total">${money(order.total)} ₸</b></div>
    `).join("");
}

function renderAdmin() {
    if (!adminAuthenticated) return;
    const revenue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    document.getElementById("admin-orders").textContent = orders.length;
    document.getElementById("admin-revenue").textContent = money(revenue) + " ₸";
    document.getElementById("admin-products").textContent = products.length;
    document.getElementById("admin-low-stock").textContent = products.filter(product => product.stock < 5).length;
    document.getElementById("inventory-list").innerHTML = products.map(product => `
        <div class="inventory-item"><div><b>${escapeHtml(product.name)}</b><p>${escapeHtml(product.category)} · ${product.stock} in stock</p><label class="discount-control">Discount <select aria-label="Discount for ${escapeHtml(product.name)}" onchange="changeDiscount(${Number(product.id)}, this.value)">${[0, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80].map(value => `<option value="${value}" ${Number(product.discount_percent || 0) === value ? "selected" : ""}>${value}%</option>`).join("")}</select></label></div><div class="stock-controls"><button aria-label="Add one ${escapeHtml(product.name)}" onclick="changeStock(${Number(product.id)}, 1)">+1</button><button aria-label="Remove one ${escapeHtml(product.name)}" onclick="changeStock(${Number(product.id)}, -1)">−1</button><button class="remove-btn" onclick="removeProduct(${Number(product.id)})">Delete</button></div></div>
    `).join("");
    document.getElementById("admin-order-list").innerHTML = orders.length ? [...orders].reverse().map(order => `
        <div class="order-item"><div><b>${escapeHtml(order.customer)}</b><p>Order #${escapeHtml(order.id)} · ${escapeHtml(displayDate(order.date))}</p><p>${money(order.total)} ₸</p>${order.pickup_code ? `<p>Pickup: <b>${escapeHtml(order.pickup_code)}</b> · ${escapeHtml(displayDate(order.pickup_date))} ${escapeHtml(String(order.pickup_time || "").slice(0, 5))} · ${escapeHtml(order.pickup_location)}</p>` : ""}</div><div class="stock-controls"><span class="status-badge">${escapeHtml(order.status)}</span>${order.pickup_code ? "" : `<button class="status-btn" onclick="changeStatus(${Number(order.id)})">Next status →</button>`}</div></div>
    `).join("") : '<p class="empty-panel">No customer orders yet.</p>';
}

async function findPickupOrder() {
    const input = document.getElementById("pickup-code-input");
    const resultBox = document.getElementById("pickup-lookup-result");
    const code = input.value.trim().toUpperCase();
    if (!code) {
        resultBox.innerHTML = '<p class="empty-panel">Enter the pickup code first.</p>';
        return;
    }
    try {
        const response = await fetch(`/api/pickups/${encodeURIComponent(code)}`);
        const order = await response.json();
        if (!response.ok) throw new Error(order.error || "Pickup order not found.");
        showPickupOrder(order);
    } catch (error) {
        resultBox.innerHTML = `<p class="pickup-error">${escapeHtml(error.message)}</p>`;
    }
}

async function startPickupScanner() {
    const status = document.getElementById("pickup-scanner-status");
    const scanner = document.getElementById("pickup-scanner");
    const video = document.getElementById("pickup-scanner-video");
    if (!navigator.mediaDevices?.getUserMedia || typeof window.jsQR !== "function") {
        status.textContent = "Camera scan is unavailable here. Enter the pickup code above.";
        return;
    }
    try {
        pickupScannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        video.srcObject = pickupScannerStream;
        scanner.hidden = false;
        document.getElementById("pickup-scanner-start").hidden = true;
        document.getElementById("pickup-scanner-stop").hidden = false;
        status.textContent = "Point the camera at the customer's QR code.";
        await video.play();
        scanPickupFrame();
    } catch (error) {
        stopPickupScanner();
        status.textContent = error.name === "NotAllowedError" ? "Allow camera access, or enter the pickup code above." : "Could not start camera. Enter the pickup code above.";
    }
}

function scanPickupFrame() {
    if (!pickupScannerStream) return;
    const video = document.getElementById("pickup-scanner-video");
    const canvas = document.getElementById("pickup-scanner-canvas");
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const result = window.jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
        const code = result?.data?.trim().toUpperCase();
        if (code && /^KBTU-[A-Z0-9-]{3,30}$/.test(code)) {
            document.getElementById("pickup-code-input").value = code;
            stopPickupScanner();
            document.getElementById("pickup-scanner-status").textContent = `QR found: ${code}`;
            findPickupOrder();
            return;
        }
    }
    pickupScannerFrame = requestAnimationFrame(scanPickupFrame);
}

function stopPickupScanner() {
    if (pickupScannerFrame) cancelAnimationFrame(pickupScannerFrame);
    pickupScannerFrame = null;
    if (pickupScannerStream) pickupScannerStream.getTracks().forEach(track => track.stop());
    pickupScannerStream = null;
    const video = document.getElementById("pickup-scanner-video");
    if (video) video.srcObject = null;
    const scanner = document.getElementById("pickup-scanner");
    if (scanner) scanner.hidden = true;
    const start = document.getElementById("pickup-scanner-start");
    const stop = document.getElementById("pickup-scanner-stop");
    if (start) start.hidden = false;
    if (stop) stop.hidden = true;
}

function showPickupOrder(order) {
    const nextLabels = { Confirmed: "Mark as Prepared", Prepared: "Mark Ready for pickup", "Ready for pickup": "Mark as Collected" };
    const button = nextLabels[order.status]
        ? `<button class="primary-btn" onclick="advancePickupOrder('${escapeHtml(order.pickup_code)}')">${nextLabels[order.status]}</button>`
        : '<p class="status">Order has been collected.</p>';
    document.getElementById("pickup-lookup-result").innerHTML = `
        <div class="pickup-result-card"><div><p><b>${escapeHtml(order.customer)}</b> · Order #${escapeHtml(order.id)}</p>
            <p>${(order.items || []).map(item => `${escapeHtml(item.name)} × ${Number(item.quantity)}`).join(", ")}</p>
            <p>Pickup: ${escapeHtml(displayDate(order.pickup_date))} at ${escapeHtml(String(order.pickup_time || "").slice(0, 5))} · ${escapeHtml(order.pickup_location)}</p>
            <p>Current status: <b>${escapeHtml(order.status)}</b></p></div>${button}</div>`;
}

async function advancePickupOrder(code) {
    try {
        const response = await fetch(`/api/pickups/${encodeURIComponent(code)}/advance`, { method: "PATCH" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not update pickup status.");
        await findPickupOrder();
        await loadOrdersFromDatabase();
    } catch (error) {
        alert(localizedMessage(error.message));
    }
}

async function changeDiscount(id, discountPercent) {
    const product = products.find(entry => entry.id === id);
    const discount = Number(discountPercent);
    if (!product || !Number.isInteger(discount) || discount < 0 || discount > 80) return;
    if (databaseConnected) {
        try {
            const response = await fetch(`/api/products/${id}/discount`, {
                method: "PATCH", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ discountPercent: discount })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not update discount.");
        } catch (error) {
            alert(localizedMessage(error.message));
            renderAdmin();
            return;
        }
    }
    product.discount_percent = discount;
    saveData();
    renderAdmin();
    renderProducts();
    renderCart();
}

async function changeStock(id, amount) {
    const product = products.find(entry => entry.id === id);
    if (product && product.stock + amount >= 0) {
        if (databaseConnected) {
            try {
                const response = await fetch(`/api/products/${id}/stock`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ amount }) });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || "Could not update stock.");
                product.stock = Number(result.stock);
            } catch (error) { alert(localizedMessage(error.message)); return; }
        } else product.stock += amount;
        saveData();
        renderAdmin();
        renderProducts();
        if (document.getElementById("dashboard").classList.contains("active")) renderDashboard();
    }
}

async function addProduct() {
    const name = document.getElementById("new-name").value.trim();
    const category = document.getElementById("new-category").value;
    const price = Number(document.getElementById("new-price").value);
    const stock = Number(document.getElementById("new-stock").value);
    if (!name || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
        alert(localizedMessage("Enter a product name, a positive price and a valid stock quantity."));
        return;
    }
    const palette = { Apparel: "#e9edf5", Accessories: "#edf1f5", Stationery: "#f4f0e7" };
    if (databaseConnected) {
        try {
            const response = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, category, price, stock }) });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not add the product.");
            await loadProductsFromDatabase();
        } catch (error) { alert(localizedMessage(error.message)); return; }
    } else products.push({ id: Date.now(), name, category, price, stock, icon: "🎓", sold: 0, rating: 0, rating_count: 0, discount_percent: 0, color: palette[category], tag: "KBTU collection" });
    saveData();
    document.getElementById("new-name").value = "";
    document.getElementById("new-price").value = "";
    document.getElementById("new-stock").value = "";
    renderAdmin();
    renderCategoryFilters();
    renderProducts();
}

async function removeProduct(id) {
    const product = products.find(item => item.id === id);
    const removalPrompt = currentLanguage === "ru" ? `Убрать ${product?.name || "товар"} из каталога? Запись останется в базе для истории заказов.` : `Remove ${product?.name || "product"} from the active catalog? The database keeps the record for past order history.`;
    if (!product || !confirm(removalPrompt)) return;
    try {
        const response = await fetch(`/api/products/${id}`, { method: "DELETE" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not remove product.");
        await loadProductsFromDatabase();
        renderAdmin();
        renderCategoryFilters();
        renderProducts();
    } catch (error) {
        alert(localizedMessage(error.message));
    }
}

async function changeStatus(id) {
    const order = orders.find(entry => entry.id === id);
    if (!order) return;
    const statuses = ["Confirmed", "Processing", "Shipped", "Delivered"];
    const index = statuses.indexOf(order.status);
    const nextStatus = statuses[(index + 1) % statuses.length];
    if (databaseConnected) {
        try {
            const response = await fetch(`/api/orders/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: nextStatus }) });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not update order status.");
            order.status = result.status;
        } catch (error) { alert(localizedMessage(error.message)); return; }
    } else order.status = nextStatus;
    saveData();
    renderAdmin();
    renderOrders();
}

function selectedOrders() {
    const days = document.getElementById("report-period").value;
    if (days === "all") return orders;
    const cutoff = Date.now() - Number(days) * 24 * 60 * 60 * 1000;
    return orders.filter(order => {
        const date = new Date(order.date).getTime();
        return Number.isFinite(date) && date >= cutoff;
    });
}

function renderDashboard() {
    const periodOrders = selectedOrders();
    const revenue = periodOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const unitsInStock = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
    const average = periodOrders.length ? revenue / periodOrders.length : 0;
    const lowStock = products.filter(product => product.stock < 5);
    document.getElementById("bi-revenue").textContent = money(revenue) + " ₸";
    document.getElementById("bi-orders").textContent = periodOrders.length;
    document.getElementById("bi-average").textContent = money(average) + " ₸";
    document.getElementById("bi-stock").textContent = unitsInStock;
    document.getElementById("bi-low-stock-note").textContent = lowStock.length ? `${lowStock.length} product${lowStock.length === 1 ? "" : "s"} below 5 units` : "All products above low-stock level";

    const soldByName = new Map(products.map(product => [product.name, 0]));
    periodOrders.forEach(order => (order.items || []).forEach(item => {
        soldByName.set(item.name, (soldByName.get(item.name) || 0) + Number(item.quantity || 0));
    }));
    products.forEach(product => {
        if (!orders.some(order => (order.items || []).some(item => item.name === product.name))) {
            soldByName.set(product.name, Number(product.sold || 0));
        }
    });
    const maxSold = Math.max(1, ...soldByName.values());
    const ranked = [...products].sort((a, b) => (soldByName.get(b.name) || 0) - (soldByName.get(a.name) || 0));
    document.getElementById("sales-chart").innerHTML = ranked.length ? ranked.map(product => {
        const sold = soldByName.get(product.name) || 0;
        return `<div class="bar-row"><div class="bar-label"><span>${escapeHtml(product.name)}</span><b>${sold} sold</b></div><div class="bar-bg"><div class="bar" style="width:${sold / maxSold * 100}%"></div></div></div>`;
    }).join("") : '<p class="empty-chart">Add products to see sales here.</p>';

    const categoryUnits = new Map();
    products.forEach(product => categoryUnits.set(product.category, (categoryUnits.get(product.category) || 0) + (soldByName.get(product.name) || 0)));
    const totalCategoryUnits = [...categoryUnits.values()].reduce((sum, value) => sum + value, 0);
    document.getElementById("category-chart").innerHTML = [...categoryUnits].map(([category, units]) => `
        <div class="category-row"><span>${escapeHtml(category)}</span><div class="category-track"><div class="category-fill" style="width:${totalCategoryUnits ? units / totalCategoryUnits * 100 : 0}%"></div></div><b>${units}</b></div>
    `).join("") || '<p class="empty-chart">No categories to show.</p>';

    const topSeller = ranked.find(product => (soldByName.get(product.name) || 0) > 0);
    const insights = [
        `<b>${periodOrders.length} order${periodOrders.length === 1 ? "" : "s"}</b> recorded in the selected period, generating <b>${money(revenue)} ₸</b> in sales.`,
        topSeller ? `<b>${escapeHtml(topSeller.name)}</b> leads the collection with ${soldByName.get(topSeller.name)} unit${soldByName.get(topSeller.name) === 1 ? "" : "s"} sold.` : "No sales recorded for this period yet. Your first order will reveal what customers like.",
        lowStock.length ? `<b>Restock attention:</b> ${lowStock.map(product => escapeHtml(product.name)).join(", ")} ${lowStock.length === 1 ? "has" : "have"} fewer than 5 units left.` : "<b>Inventory looks healthy:</b> no products are below the 5-unit alert level."
    ];
    document.getElementById("insights").innerHTML = `<ul class="insight-list">${insights.map((insight, index) => `<li><span class="insight-icon">${["↗", "✦", "! "][index]}</span><span>${insight}</span></li>`).join("")}</ul>`;
    updateDSS();
}

function updateDSS() {
    const slider = document.getElementById("demand");
    if (!slider) return;
    const demand = Number(slider.value);
    document.getElementById("demand-value").textContent = demand;
    const candidates = products.map(product => {
        const sold = Number(product.sold || 0);
        const projectedNeed = Math.ceil(sold * (1 + demand / 100));
        const suggested = Math.max(0, projectedNeed - product.stock);
        return { product, projectedNeed, suggested };
    }).filter(row => row.suggested > 0).sort((a, b) => b.suggested - a.suggested);
    document.getElementById("dss-result").innerHTML = candidates.length
        ? candidates.slice(0, 5).map(({ product, projectedNeed, suggested }) => `<div class="dss-item"><span><b>${escapeHtml(product.name)}</b><br>Projected demand: ${projectedNeed}</span><span>Restock <b>+${suggested}</b></span></div>`).join("")
        : '<p class="dss-ok">Current stock covers projected demand based on recorded sales. New sales will make this estimate more useful.</p>';
}

renderCategoryFilters();
renderProducts();
renderCart();
loadProductsFromDatabase();
document.getElementById("admin-login-form").addEventListener("submit", submitAdminLogin);
document.getElementById("pickup-date").min = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Almaty", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && activeProductId !== null) closeProductDetails();
});
translateNode(document);
