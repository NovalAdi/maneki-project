const express = require('express');
const router = express.Router();
const db = require('../db');
const mockService = require('../services/mockService');

// GET /api/production/kitchens - Get all kitchens
router.get('/kitchens', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM kitchens');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/production/menus - Get all mock menus
router.get('/menus', (req, res) => {
    const recipes = mockService.getAllRecipes();
    const menus = Object.keys(recipes).map(id => ({
        id: Number(id),
        name: recipes[id].menuName
    }));
    res.json(menus);
});

// POST /api/production/plan/preview - Calculate ingredients without saving (Live Preview)
router.post('/plan/preview', (req, res) => {
    const { menu_id, jumlah_porsi } = req.body;

    if (!menu_id || !jumlah_porsi) {
        return res.status(400).json({ error: "menu_id and jumlah_porsi are required" });
    }

    try {
        const calculation = mockService.calculateProductionRequirements(menu_id, jumlah_porsi);
        res.json(calculation);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// POST /api/production/plan - Create a new production plan
router.post('/plan', async (req, res) => {
    const { menu_id, kitchen_id, jumlah_porsi, tanggal } = req.body;

    if (!menu_id || !kitchen_id || !jumlah_porsi || !tanggal) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // 1. AI Workload Balancing Logic
        // Cek total porsi yang sudah direncanakan untuk dapur ini pada tanggal tersebut
        const [usageRows] = await connection.query(
            `SELECT SUM(jumlah_porsi) as total_used 
       FROM production_plans 
       WHERE kitchen_id = ? AND tanggal = ? AND status != 'Cancelled'`,
            [kitchen_id, tanggal]
        );
        const totalUsed = Number(usageRows[0].total_used || 0);

        // Dapatkan kapasitas dapur terpilih
        const [kitchenRows] = await connection.query('SELECT * FROM kitchens WHERE id = ?', [kitchen_id]);
        if (kitchenRows.length === 0) {
            throw new Error("Kitchen not found");
        }
        const kitchen = kitchenRows[0];
        const capacity = kitchen.kapasitas_porsi_harian;

        if (totalUsed + jumlah_porsi > capacity) {
            // Find recommendation
            const [allKitchens] = await connection.query('SELECT * FROM kitchens WHERE id != ?', [kitchen_id]);
            const recommendations = [];

            for (const k of allKitchens) {
                const [kUsage] = await connection.query(
                    `SELECT SUM(jumlah_porsi) as total_used 
           FROM production_plans 
           WHERE kitchen_id = ? AND tanggal = ? AND status != 'Cancelled'`,
                    [k.id, tanggal]
                );
                const kTotalUsed = Number(kUsage[0].total_used || 0);
                const kAvailable = k.kapasitas_porsi_harian - kTotalUsed;

                if (kAvailable > 0) {
                    recommendations.push({
                        kitchen_id: k.id,
                        nama: k.nama,
                        available_capacity: kAvailable
                    });
                }
            }

            await connection.rollback();
            return res.status(409).json({
                error: "Kapasitas Dapur Tidak Mencukupi",
                requested: jumlah_porsi,
                available: capacity - totalUsed,
                recommendation: "Silakan bagi porsi atau pilih dapur lain yang tersedia.",
                alternative_kitchens: recommendations
            });
        }

        // 2. Kalkulator Produksi
        const ingredientsCalc = mockService.calculateProductionRequirements(menu_id, jumlah_porsi);
        if (!ingredientsCalc.is_sufficient_overall) {
            await connection.rollback();
            return res.status(400).json({
                error: "Stok bahan baku tidak mencukupi untuk jumlah porsi ini",
                details: ingredientsCalc
            });
        }

        // 3. Insert Plan
        const [result] = await connection.query(
            `INSERT INTO production_plans (menu_id, kitchen_id, jumlah_porsi, tanggal, status) 
       VALUES (?, ?, ?, ?, 'Pending')`,
            [menu_id, kitchen_id, jumlah_porsi, tanggal]
        );

        const planId = result.insertId;

        // 4. Insert Log
        await connection.query(
            `INSERT INTO production_logs (plan_id, pesan) VALUES (?, ?)`,
            [planId, `Rencana produksi dibuat untuk ${jumlah_porsi} porsi.`]
        );

        await connection.commit();
        res.status(201).json({
            message: "Production plan created successfully",
            planId,
            ingredientsRequired: ingredientsCalc
        });

    } catch (error) {
        if (connection) await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        if (connection) connection.release();
    }
});

// GET /api/production/dashboard - Get monitoring dashboard
router.get('/dashboard', async (req, res) => {
    // Return kitchens with their daily usage for today
    try {
        const today = new Date().toISOString().split('T')[0];

        // Get all kitchens
        const [kitchens] = await db.query('SELECT * FROM kitchens');

        // Get all plans for today
        const [plans] = await db.query(`
      SELECT p.*, k.nama as kitchen_name
      FROM production_plans p
      JOIN kitchens k ON p.kitchen_id = k.id
      WHERE DATE(p.tanggal) = ?
      ORDER BY p.created_at DESC
    `, [today]);

        // Format data
        const dashboardData = kitchens.map(k => {
            const kitchenPlans = plans.filter(p => p.kitchen_id === k.id);
            const totalUsed = kitchenPlans.reduce((sum, p) => p.status !== 'Cancelled' ? sum + p.jumlah_porsi : sum, 0);

            return {
                ...k,
                total_used_today: totalUsed,
                utilization_percentage: Math.round((totalUsed / k.kapasitas_porsi_harian) * 100),
                active_plans: kitchenPlans
            };
        });

        res.json(dashboardData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT /api/production/plan/:id/qc - Update QC (Ready)
router.put('/plan/:id/qc', async (req, res) => {
    const planId = req.params.id;
    const { suhu_akhir, catatan_qc } = req.body;

    if (!suhu_akhir) {
        return res.status(400).json({ error: "suhu_akhir is required for QC" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // Update Plan
        const [result] = await connection.query(
            `UPDATE production_plans 
       SET status = 'Ready', suhu_akhir = ?, catatan_qc = ? 
       WHERE id = ?`,
            [suhu_akhir, catatan_qc || '', planId]
        );

        if (result.affectedRows === 0) {
            await connection.rollback();
            return res.status(404).json({ error: "Plan not found" });
        }

        // Insert Log
        await connection.query(
            `INSERT INTO production_logs (plan_id, pesan) VALUES (?, ?)`,
            [planId, `QC Passed. Status diperbarui menjadi Ready dengan suhu akhir ${suhu_akhir}°C.`]
        );

        await connection.commit();
        res.json({ message: "QC updated successfully" });
    } catch (error) {
        if (connection) await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        if (connection) connection.release();
    }
});

// PUT /api/production/plan/:id/status - Update Status (Cooking, dll)
router.put('/plan/:id/status', async (req, res) => {
    const planId = req.params.id;
    const { status } = req.body;

    const validStatuses = ['Pending', 'Cooking', 'Cancelled']; // Ready lewat QC
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
    }

    try {
        await db.query(`UPDATE production_plans SET status = ? WHERE id = ?`, [status, planId]);
        await db.query(`INSERT INTO production_logs (plan_id, pesan) VALUES (?, ?)`, [planId, `Status diperbarui menjadi ${status}.`]);
        res.json({ message: "Status updated successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
