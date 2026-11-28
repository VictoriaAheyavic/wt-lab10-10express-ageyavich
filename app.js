const pool = require("./db");
const express = require("express");
const app = express();

// === Middleware ===
app.use(express.json());

// === Корневой маршрут ===
app.get("/", (req, res) => {
    res.send("Express работает!");
});

// === Информационный маршрут ===
app.get("/api/info", (req, res) => {
    res.json({
        application: "Web Technologies",
        technology: "Node.js + Express",
        database: "PostgreSQL"
    });
});

// === Тестовый POST-маршрут ===
app.post("/api/test", (req, res) => {
    res.json({
        message: "Данные получены",
        data: req.body
    });
});

// === Проверка подключения к БД ===
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW() AS current_time");
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка подключения к базе данных" });
    }
});

// === 1. Получить список всех товаров ===
app.get("/api/products", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT "Id", "Name", "Category", "Price", "IsAvailable", "CreatedAt", "Description" 
             FROM "Products" 
             ORDER BY "Id"`
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка получения товаров" });
    }
});

// === 2. Получить один товар по ID ===
app.get("/api/products/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const result = await pool.query(
            `SELECT "Id", "Name", "Category", "Price", "IsAvailable", "CreatedAt", "Description" 
             FROM "Products" 
             WHERE "Id" = $1`,
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Товар не найден" });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка получения товара" });
    }
});

// === 3. Создать новый товар (POST) ===
app.post("/api/products", async (req, res) => {
    try {
        const { name, category, price, isAvailable, description } = req.body;

        // Валидация входных данных
        if (!name || !category || price === undefined) {
            return res.status(400).json({ error: "Некорректные данные товара" });
        }

        const result = await pool.query(
            `INSERT INTO "Products" ("Name", "Category", "Price", "IsAvailable", "Description") 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING *`,
            [name, category, price, isAvailable ?? true, description ?? ""]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка создания товара" });
    }
});

// === 4. Изменить товар (PUT) ===
app.put("/api/products/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { name, category, price, isAvailable, description } = req.body;

        const result = await pool.query(
            `UPDATE "Products" 
             SET "Name" = $1, "Category" = $2, "Price" = $3, "IsAvailable" = $4, "Description" = $5 
             WHERE "Id" = $6 
             RETURNING *`,
            [name, category, price, isAvailable, description, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Товар не найден" });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка изменения товара" });
    }
});

// === 5. Удалить товар (DELETE) ===
app.delete("/api/products/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const result = await pool.query(
            `DELETE FROM "Products" WHERE "Id" = $1 RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Товар не найден" });
        }
        res.json({ message: "Товар удалён", product: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка удаления товара" });
    }
});

// === 6. Поиск товаров ===
app.get("/api/products/search", async (req, res) => {
    try {
        const name = req.query.name || "";
        const result = await pool.query(
            `SELECT * FROM "Products" 
             WHERE "Name" ILIKE $1 
             ORDER BY "Id"`,
            [`%${name}%`]
        );
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Ошибка поиска" });
    }
});

// === Обработчик неизвестного маршрута (404) ===
app.use((req, res) => {
    res.status(404).json({ error: "Маршрут не найден" });
});

// === Запуск сервера ===
const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => {
    console.log(`Server started on port ${port}`);
});