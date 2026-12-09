
require("dotenv").config();

const { createClient } = require("@libsql/client");

async function testConnection() {
    let db;

    try {
        const url = process.env.DATABASE_URL;
        const token = process.env.TURSO_AUTH_TOKEN;

        if (!url || !token) {
            throw new Error(
                "ไม่พบ DATABASE_URL หรือ TURSO_AUTH_TOKEN ในไฟล์ .env"
            );
        }

        console.log("กำลังทดสอบการเชื่อมต่อ Turso...");

        db = createClient({
            url,
            authToken: token
        });

        // 1. ทดสอบการเชื่อมต่อ
        const result = await db.execute(
            "SELECT 1 AS test"
        );

        console.log("เชื่อมต่อ Turso สำเร็จ!");
        console.log("ผลการทดสอบ:", result.rows[0].test);

        // 2. ตรวจสอบตารางในฐานข้อมูล
        const tables = await db.execute(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            ORDER BY name
        `);

        console.log("\nตารางในฐานข้อมูล:");

        tables.rows.forEach((row) => {
            console.log("-", row.name);
        });

        // 3. ตรวจสอบตาราง SprayingSchedule
        const found = tables.rows.some(
            (row) => row.name === "SprayingSchedule"
        );

        if (!found) {
            console.log(
                "\nยังไม่พบตาราง SprayingSchedule ใน Turso"
            );
            return;
        }

        // 4. ตรวจสอบคอลัมน์
        const columns = await db.execute(
            'PRAGMA table_info("SprayingSchedule")'
        );

        console.log("\nคอลัมน์ SprayingSchedule:");

        columns.rows.forEach((row) => {
            console.log("-", row.name);
        });

        // 5. ตรวจสอบจำนวนข้อมูล
        const count = await db.execute(
            'SELECT COUNT(*) AS total FROM "SprayingSchedule"'
        );

        console.log(
            "\nจำนวนรายการพ่นสารเคมี:",
            count.rows[0].total
        );

    } catch (error) {
        console.error("\nเชื่อมต่อหรืออ่านข้อมูลไม่สำเร็จ");
        console.error("Error:", error.message);
        console.error("Code:", error.code);
        console.error("Cause:", error.cause?.message);
    } finally {
        if (db) {
            db.close();
        }
    }
}

testConnection();
