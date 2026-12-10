const express = require("express");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");
const QRCode = require("qrcode");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const app = express();
const port = Number(process.env.PORT || 3000);
app.use(express.json({ limit: "20kb" }));
const pool = new Pool({
    host: process.env.PGHOST || "localhost",
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || "kbtu_shop",
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD
});

const sessionCookie = "kbtu_admin_session";
const sessionLifetimeSeconds = 4 * 60 * 60;

function equalSecret(left, right) {
    const a = Buffer.from(String(left || ""));
    const b = Buffer.from(String(right || ""));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readAdminSession(req) {
    const cookies = Object.fromEntries(String(req.headers.cookie || "").split(";").map(part => {
        const index = part.indexOf("=");
        return index < 0 ? ["", ""] : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
    }));
    const [encoded, signature] = (cookies[sessionCookie] || "").split(".");
    if (!encoded || !signature || !process.env.SESSION_SECRET) return null;
    const expected = crypto.createHmac("sha256", process.env.SESSION_SECRET).update(encoded).digest("base64url");
    if (!equalSecret(signature, expected)) return null;
    try {
        const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
        return payload.role === "admin" && payload.expires > Date.now() ? payload : null;
    } catch {
        return null;
    }
}

function requireAdmin(req, res, next) {
    if (!req.admin) return res.status(401).json({ error: "Admin sign-in is required." });
    next();
}

app.use((req, res, next) => {
    req.admin = readAdminSession(req);
    next();
});

app.get("/api/auth/session", (req, res) => {
    res.json({ authenticated: Boolean(req.admin), role: req.admin?.role || "visitor" });
});

app.post("/api/auth/login", (req, res) => {
    const { ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET } = process.env;
    if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !SESSION_SECRET || SESSION_SECRET.length < 32) {
        return res.status(503).json({ error: "Configure ADMIN_USERNAME, ADMIN_PASSWORD, and a 32-character SESSION_SECRET in the private .env file." });
    }
    if (!equalSecret(req.body?.username, ADMIN_USERNAME) || !equalSecret(req.body?.password, ADMIN_PASSWORD)) {
        return res.status(401).json({ error: "Incorrect username or password." });
    }
    const encoded = Buffer.from(JSON.stringify({ role: "admin", username: ADMIN_USERNAME, expires: Date.now() + sessionLifetimeSeconds * 1000 })).toString("base64url");
    const signature = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    res.setHeader("Set-Cookie", `${sessionCookie}=${encoded}.${signature}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionLifetimeSeconds}${secure}`);
    res.json({ authenticated: true, role: "admin" });
});

app.post("/api/auth/logout", (req, res) => {
    res.setHeader("Set-Cookie", `${sessionCookie}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
    res.json({ authenticated: false });
});

async function ensureProductFeatures() {
    await pool.query(`
        ALTER TABLE products
            ADD COLUMN IF NOT EXISTS rating NUMERIC(3,2) NOT NULL DEFAULT 0,
            ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0,
            ADD COLUMN IF NOT EXISTS discount_percent INTEGER NOT NULL DEFAULT 0,
            ADD COLUMN IF NOT EXISTS description TEXT,
            ADD COLUMN IF NOT EXISTS product_options JSONB NOT NULL DEFAULT '{}'::jsonb
    `);
    await pool.query(`
        UPDATE products
        SET product_options = CASE
            WHEN name ILIKE '%hoodie%' OR name ILIKE '%tee%' OR name ILIKE '%t-shirt%'
                THEN '{"size":["XS","S","M","L","XL","XXL"],"color":["KBTU Blue","White"]}'::jsonb
            WHEN name ILIKE '%cap%'
                THEN '{"color":["KBTU Blue","White"]}'::jsonb
            WHEN name ILIKE '%bottle%'
                THEN '{"color":["KBTU Blue","White","Sky Blue"]}'::jsonb
            WHEN name ILIKE '%tote%'
                THEN '{"color":["KBTU Blue","Natural"]}'::jsonb
            WHEN name ILIKE '%mug%'
                THEN '{"color":["Campus Blue","White"]}'::jsonb
            WHEN name ILIKE '%lanyard%'
                THEN '{"color":["KBTU Blue","Royal Blue"]}'::jsonb
            WHEN name ILIKE '%notebook%'
                THEN '{"color":["KBTU Blue","White"]}'::jsonb
            ELSE product_options
        END
        WHERE product_options = '{}'::jsonb
    `);
    await pool.query(`
        ALTER TABLE orders
            ADD COLUMN IF NOT EXISTS pickup_date DATE,
            ADD COLUMN IF NOT EXISTS pickup_time TIME,
            ADD COLUMN IF NOT EXISTS pickup_location TEXT,
            ADD COLUMN IF NOT EXISTS pickup_code TEXT
    `);
    await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS orders_pickup_code_unique
        ON orders (pickup_code) WHERE pickup_code IS NOT NULL
    `);
}

app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ status: "ok", database: "connected" });
    } catch (error) {
        console.error("Database health check failed:", error.message);
        res.status(503).json({ status: "error", database: "unavailable" });
    }
});

app.get("/api/products", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                products.id,
                products.sku,
                products.name,
                products.description,
                products.product_options,
                products.price,
                products.stock,
                products.image_url,
                categories.name AS category,
                COALESCE(review_stats.rating, 0) AS rating,
                COALESCE(review_stats.rating_count, 0) AS rating_count,
                COALESCE(active_discount.discount_percent, 0) AS discount_percent,
                active_discount.discount_start_date,
                active_discount.discount_end_date,
                COALESCE(review_list.reviews, '[]'::json) AS reviews
            FROM products
            JOIN categories ON categories.id = products.category_id
            LEFT JOIN LATERAL (
                SELECT ROUND(AVG(rating)::numeric, 2) AS rating, COUNT(*)::integer AS rating_count
                FROM reviews WHERE product_id = products.id
            ) AS review_stats ON TRUE
            LEFT JOIN LATERAL (
                SELECT discount_percent, start_date AS discount_start_date, end_date AS discount_end_date
                FROM discounts
                WHERE product_id = products.id AND is_active = TRUE
                  AND start_date <= CURRENT_DATE AND end_date >= CURRENT_DATE
                ORDER BY start_date DESC, id DESC
                LIMIT 1
            ) AS active_discount ON TRUE
            LEFT JOIN LATERAL (
                SELECT json_agg(json_build_object(
                    'customer_name', recent.customer_name,
                    'rating', recent.rating,
                    'comment', recent.comment,
                    'created_at', recent.created_at
                ) ORDER BY recent.created_at DESC) AS reviews
                FROM (
                    SELECT customer_name, rating, comment, created_at
                    FROM reviews WHERE product_id = products.id
                    ORDER BY created_at DESC, id DESC LIMIT 2
                ) AS recent
            ) AS review_list ON TRUE
            WHERE products.is_active = TRUE
            ORDER BY products.id
        `);
        res.json(result.rows);
    } catch (error) {
        console.error("Could not read products:", error.message);
        res.status(500).json({ error: "Could not load products from the database." });
    }
});

app.get("/api/reviews/search", async (req, res) => {
    const query = String(req.query.q || "").trim().slice(0, 100);
    if (query.length < 2) return res.json([]);
    try {
        const result = await pool.query(`
            SELECT reviews.product_id, products.name AS product_name,
                   reviews.customer_name, reviews.rating, reviews.comment, reviews.created_at
            FROM reviews JOIN products ON products.id = reviews.product_id
            WHERE products.is_active = TRUE
              AND (reviews.customer_name ILIKE $1 OR COALESCE(reviews.comment, '') ILIKE $1)
            ORDER BY reviews.created_at DESC, reviews.id DESC
            LIMIT 25
        `, [`%${query}%`]);
        res.json(result.rows);
    } catch (error) {
        console.error("Could not search reviews:", error.message);
        res.status(500).json({ error: "Could not search product reviews." });
    }
});

app.get("/api/orders", requireAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                orders.id,
                orders.customer_name AS customer,
                orders.customer_email AS email,
                orders.status,
                orders.total,
                orders.created_at AS date,
                orders.pickup_date,
                orders.pickup_time,
                orders.pickup_location,
                orders.pickup_code,
                COALESCE(
                    json_agg(json_build_object(
                        'name', order_items.product_name,
                        'quantity', order_items.quantity,
                        'price', order_items.unit_price
                    ) ORDER BY order_items.id) FILTER (WHERE order_items.id IS NOT NULL),
                    '[]'::json
                ) AS items
            FROM orders
            LEFT JOIN order_items ON order_items.order_id = orders.id
            GROUP BY orders.id
            ORDER BY orders.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error("Could not read orders:", error.message);
        res.status(500).json({ error: "Could not load orders from the database." });
    }
});

app.get("/api/orders/by-code/:code", async (req, res) => {
    const code = String(req.params.code || "").trim().toUpperCase();
    try {
        const result = await pool.query(`
            SELECT orders.id, orders.customer_name AS customer, orders.status, orders.total,
                   orders.created_at AS date, orders.pickup_date, orders.pickup_time,
                   orders.pickup_location, orders.pickup_code,
                   COALESCE(json_agg(json_build_object(
                       'name', order_items.product_name,
                       'quantity', order_items.quantity,
                       'price', order_items.unit_price
                   ) ORDER BY order_items.id) FILTER (WHERE order_items.id IS NOT NULL), '[]'::json) AS items
            FROM orders LEFT JOIN order_items ON order_items.order_id = orders.id
            WHERE orders.pickup_code = $1
            GROUP BY orders.id
        `, [code]);
        if (!result.rowCount) return res.status(404).json({ error: "Order not found." });
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Could not read customer order:", error.message);
        res.status(500).json({ error: "Could not load this order." });
    }
});

app.post("/api/orders", async (req, res) => {
    const customerName = String(req.body?.customerName || "").trim();
    const customerEmail = String(req.body?.customerEmail || "").trim();
    const pickupDate = String(req.body?.pickupDate || "");
    const pickupTime = String(req.body?.pickupTime || "");
    const pickupLocation = String(req.body?.pickupLocation || "");
    const rawItems = req.body?.items;
    const todayAlmaty = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (!customerName || customerName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(pickupDate) || pickupDate < todayAlmaty || !/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime) ||
        !["Main Hall", "Student Office"].includes(pickupLocation) || !Array.isArray(rawItems) || rawItems.length === 0) {
        return res.status(400).json({ error: "Enter your contact details, a valid pickup date and time, a pickup location, and at least one item." });
    }

    const quantities = new Map();
    for (const item of rawItems) {
        const productId = Number(item.productId);
        const quantity = Number(item.quantity);
        if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0 || quantity > 99) {
            return res.status(400).json({ error: "One or more cart items are invalid." });
        }
        const rawOptions = item.options && typeof item.options === "object" ? item.options : {};
        const options = {};
        for (const key of ["size", "color"]) {
            if (typeof rawOptions[key] === "string" && rawOptions[key].trim().length <= 40) {
                options[key] = rawOptions[key].trim();
            }
        }
        const optionKey = JSON.stringify(options);
        const requested = quantities.get(productId) || { quantity: 0, variants: new Map() };
        requested.quantity += quantity;
        const variant = requested.variants.get(optionKey) || { quantity: 0, options };
        variant.quantity += quantity;
        requested.variants.set(optionKey, variant);
        quantities.set(productId, requested);
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const checkedItems = [];
        let total = 0;
        for (const [productId, requested] of quantities) {
            const productResult = await client.query(
                `SELECT products.id, products.name, products.price, products.stock,
                        COALESCE(active_discount.discount_percent, 0) AS discount_percent
                 FROM products
                 LEFT JOIN LATERAL (
                     SELECT discount_percent FROM discounts
                     WHERE product_id = products.id AND is_active = TRUE
                       AND start_date <= CURRENT_DATE AND end_date >= CURRENT_DATE
                     ORDER BY start_date DESC, id DESC LIMIT 1
                 ) AS active_discount ON TRUE
                 WHERE products.id = $1 AND products.is_active = TRUE
                 FOR UPDATE OF products`,
                [productId]
            );
            const product = productResult.rows[0];
            if (!product || product.stock < requested.quantity) {
                await client.query("ROLLBACK");
                return res.status(409).json({ error: "An item is unavailable in the requested quantity. Refresh the catalog and try again." });
            }
            const price = Math.round(Number(product.price) * (100 - Number(product.discount_percent || 0)) / 100);
            for (const variant of requested.variants.values()) {
                total += price * variant.quantity;
                checkedItems.push({ product, quantity: variant.quantity, price, options: variant.options });
            }
        }

        const orderResult = await client.query(
            `INSERT INTO orders (customer_name, customer_email, total, pickup_date, pickup_time, pickup_location)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, customer_name AS customer, customer_email AS email, status, total, created_at AS date,
                       pickup_date, pickup_time, pickup_location`,
            [customerName, customerEmail, total, pickupDate, pickupTime, pickupLocation]
        );
        const order = orderResult.rows[0];
        order.pickup_code = `KBTU-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
        await client.query("UPDATE orders SET pickup_code = $1 WHERE id = $2", [order.pickup_code, order.id]);
        for (const item of checkedItems) {
            await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [item.quantity, item.product.id]);
            const variantLabel = [item.options.size && `Size ${item.options.size}`, item.options.color && `Color ${item.options.color}`].filter(Boolean).join(", ");
            const productName = variantLabel ? `${item.product.name} (${variantLabel})` : item.product.name;
            await client.query(
                `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price)
                 VALUES ($1, $2, $3, $4, $5)`,
                [order.id, item.product.id, productName, item.quantity, item.price]
            );
        }
        await client.query("COMMIT");
        order.items = checkedItems.map(item => {
            const variantLabel = [item.options.size && `Size ${item.options.size}`, item.options.color && `Color ${item.options.color}`].filter(Boolean).join(", ");
            return { name: variantLabel ? `${item.product.name} (${variantLabel})` : item.product.name, quantity: item.quantity, price: item.price };
        });
        res.status(201).json(order);
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        console.error("Could not place order:", error.message);
        res.status(500).json({ error: "Could not save the order. Please try again." });
    } finally {
        client.release();
    }
});

app.get("/api/pickups/:code", requireAdmin, async (req, res) => {
    const code = String(req.params.code || "").trim().toUpperCase();
    try {
        const result = await pool.query(`
            SELECT orders.id, orders.customer_name AS customer, orders.status, orders.total,
                   orders.pickup_code, orders.pickup_date, orders.pickup_time, orders.pickup_location,
                   COALESCE(json_agg(json_build_object(
                       'name', order_items.product_name,
                       'quantity', order_items.quantity,
                       'price', order_items.unit_price
                   ) ORDER BY order_items.id) FILTER (WHERE order_items.id IS NOT NULL), '[]'::json) AS items
            FROM orders
            LEFT JOIN order_items ON order_items.order_id = orders.id
            WHERE orders.pickup_code = $1
            GROUP BY orders.id
        `, [code]);
        if (!result.rowCount) return res.status(404).json({ error: "Pickup code not found." });
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Could not find pickup order:", error.message);
        res.status(500).json({ error: "Could not look up the pickup code." });
    }
});

app.get("/api/qr/:code.svg", async (req, res) => {
    const code = String(req.params.code || "").trim().toUpperCase();
    if (!/^KBTU-[A-Z0-9-]{3,30}$/.test(code)) return res.status(400).send("Invalid pickup code.");
    try {
        const svg = await QRCode.toString(code, {
            type: "svg", errorCorrectionLevel: "M", margin: 2,
            color: { dark: "#071d49", light: "#ffffff" }
        });
        res.type("image/svg+xml").set("Cache-Control", "no-store").send(svg);
    } catch (error) {
        console.error("Could not create pickup QR:", error.message);
        res.status(500).send("Could not create pickup QR.");
    }
});

app.patch("/api/pickups/:code/advance", requireAdmin, async (req, res) => {
    const code = String(req.params.code || "").trim().toUpperCase();
    const nextStatus = {
        Confirmed: "Prepared",
        Prepared: "Ready for pickup",
        "Ready for pickup": "Collected"
    };
    try {
        const currentResult = await pool.query("SELECT id, status FROM orders WHERE pickup_code = $1", [code]);
        if (!currentResult.rowCount) return res.status(404).json({ error: "Pickup code not found." });
        const current = currentResult.rows[0];
        const next = nextStatus[current.status];
        if (!next) return res.status(409).json({ error: "This order has already been collected." });
        const updateResult = await pool.query(
            "UPDATE orders SET status = $1 WHERE id = $2 AND status = $3 RETURNING id, pickup_code, status",
            [next, current.id, current.status]
        );
        if (!updateResult.rowCount) return res.status(409).json({ error: "Order status changed. Look up the code again." });
        res.json(updateResult.rows[0]);
    } catch (error) {
        console.error("Could not advance pickup status:", error.message);
        res.status(500).json({ error: "Could not update pickup status." });
    }
});

app.post("/api/products", requireAdmin, async (req, res) => {
    const name = String(req.body?.name || "").trim();
    const category = String(req.body?.category || "");
    const price = Number(req.body?.price);
    const stock = Number(req.body?.stock);
    if (!name || name.length > 160 || !["Apparel", "Accessories", "Stationery"].includes(category) || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({ error: "Enter a name, supported category, positive price and valid stock quantity." });
    }
    try {
        const result = await pool.query(
            `INSERT INTO products (sku, name, category_id, price, stock)
             SELECT $1, $2, categories.id, $3, $4
             FROM categories WHERE categories.name = $5
             RETURNING id, sku, name, price, stock`,
            [`KBTU-${Date.now()}`, name, price, stock, category]
        );
        if (!result.rowCount) return res.status(400).json({ error: "Product category is missing from the database." });
        res.status(201).json({ ...result.rows[0], category });
    } catch (error) {
        console.error("Could not add product:", error.message);
        res.status(500).json({ error: "Could not add the product." });
    }
});

app.patch("/api/products/:id/stock", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const amount = Number(req.body?.amount);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(amount) || Math.abs(amount) !== 1) {
        return res.status(400).json({ error: "A product ID and a stock change of +1 or -1 are required." });
    }
    try {
        const result = await pool.query(
            "UPDATE products SET stock = stock + $1 WHERE id = $2 AND stock + $1 >= 0 RETURNING id, stock",
            [amount, id]
        );
        if (!result.rowCount) return res.status(409).json({ error: "Product was not found or stock cannot go below zero." });
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Could not change stock:", error.message);
        res.status(500).json({ error: "Could not update product stock." });
    }
});

app.delete("/api/products/:id", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "Product ID is invalid." });
    try {
        const result = await pool.query(
            "UPDATE products SET is_active = FALSE WHERE id = $1 AND is_active = TRUE RETURNING id",
            [id]
        );
        if (!result.rowCount) return res.status(404).json({ error: "Product not found or already removed." });
        res.json({ id, removed: true });
    } catch (error) {
        console.error("Could not deactivate product:", error.message);
        res.status(500).json({ error: "Could not remove product." });
    }
});

app.patch("/api/products/:id/discount", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const discount = Number(req.body?.discountPercent);
    const startDate = String(req.body?.startDate || "");
    const endDate = String(req.body?.endDate || "");
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(discount) || discount < 0 || discount > 100 ||
        ((startDate || endDate) && (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate))) {
        return res.status(400).json({ error: "Choose a discount from 0 to 100 percent and a valid date range." });
    }
    try {
        const product = await pool.query("SELECT id FROM products WHERE id = $1 AND is_active = TRUE", [id]);
        if (!product.rowCount) return res.status(404).json({ error: "Product not found." });
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            await client.query("UPDATE discounts SET is_active = FALSE WHERE product_id = $1 AND is_active = TRUE", [id]);
            if (discount > 0) {
                await client.query(
                    `INSERT INTO discounts (product_id, discount_percent, start_date, end_date, is_active)
                     VALUES ($1, $2, COALESCE($3::date, CURRENT_DATE),
                             COALESCE($4::date, (CURRENT_DATE + INTERVAL '1 year')::date), TRUE)`,
                    [id, discount, startDate || null, endDate || null]
                );
            }
            await client.query("COMMIT");
        } catch (error) {
            await client.query("ROLLBACK").catch(() => {});
            throw error;
        } finally {
            client.release();
        }
        res.json({ id, discount_percent: discount, start_date: startDate || null, end_date: endDate || null });
    } catch (error) {
        console.error("Could not update discount:", error.message);
        res.status(500).json({ error: "Could not update product discount." });
    }
});

app.get("/api/products/:id/reviews", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "Product ID is invalid." });
    try {
        const result = await pool.query(
            `SELECT customer_name, rating, comment, created_at
             FROM reviews WHERE product_id = $1
             ORDER BY created_at DESC, id DESC LIMIT 30`,
            [id]
        );
        res.json(result.rows);
    } catch (error) {
        console.error("Could not load product reviews:", error.message);
        res.status(500).json({ error: "Could not load product reviews." });
    }
});

app.post("/api/products/:id/reviews", async (req, res) => {
    const id = Number(req.params.id);
    const rating = Number(req.body?.rating);
    const customerName = String(req.body?.customerName || "").trim();
    const comment = String(req.body?.comment || "").trim();
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        !customerName || customerName.length > 100 || comment.length > 2000) {
        return res.status(400).json({ error: "Enter your name, a rating from 1 to 5, and a comment of up to 2000 characters." });
    }
    try {
        const product = await pool.query("SELECT id FROM products WHERE id = $1 AND is_active = TRUE", [id]);
        if (!product.rowCount) return res.status(404).json({ error: "Product not found." });
        const inserted = await pool.query(
            `INSERT INTO reviews (product_id, customer_name, rating, comment)
             VALUES ($1, $2, $3, $4)
             RETURNING customer_name, rating, comment, created_at`,
            [id, customerName, rating, comment || null]
        );
        const stats = await pool.query(
            "SELECT ROUND(AVG(rating)::numeric, 2) AS rating, COUNT(*)::integer AS rating_count FROM reviews WHERE product_id = $1",
            [id]
        );
        res.status(201).json({ ...stats.rows[0], review: inserted.rows[0] });
    } catch (error) {
        console.error("Could not save review:", error.message);
        res.status(500).json({ error: "Could not save product review." });
    }
});

app.patch("/api/orders/:id/status", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    const status = String(req.body?.status || "");
    if (!Number.isInteger(id) || id <= 0 || !["Confirmed", "Processing", "Shipped", "Delivered"].includes(status)) {
        return res.status(400).json({ error: "A valid order ID and status are required." });
    }
    try {
        const result = await pool.query(
            "UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status",
            [status, id]
        );
        if (!result.rowCount) return res.status(404).json({ error: "Order not found." });
        res.json(result.rows[0]);
    } catch (error) {
        console.error("Could not change order status:", error.message);
        res.status(500).json({ error: "Could not update order status." });
    }
});

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/styles.css", (req, res) => res.sendFile(path.join(__dirname, "styles.css")));
app.get("/app.js", (req, res) => res.sendFile(path.join(__dirname, "app.js")));
app.get("/vendor/jsQR.js", (req, res) => res.sendFile(path.join(__dirname, "..", "node_modules/jsqr/dist/jsQR.js")));

ensureProductFeatures().then(() => {
    app.listen(port, () => {
        console.log(`KBTU Campus Store is running at http://localhost:${port}`);
    });
}).catch(error => {
    console.error("Could not prepare the product features:", error.message);
    process.exit(1);
});
