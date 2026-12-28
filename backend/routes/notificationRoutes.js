
const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ========================================
// GET USER NOTIFICATIONS
// ========================================

router.get("/:userId", (req, res) => {
    const { userId } = req.params;

    const sql = `
        SELECT
            notification_id,
            user_id,
            message,
            type,
            related_claim_id,
            is_read,
            created_at
        FROM notifications
        WHERE user_id = ?
        ORDER BY created_at DESC
    `;

    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error("Notification fetch error:", err);

            return res.status(500).json({
                message: "Unable to fetch notifications."
            });
        }

        res.json(results);
    });
});


// ========================================
// MARK NOTIFICATION AS READ
// ========================================

router.put("/:notificationId/read", (req, res) => {
    const { notificationId } = req.params;
    const { user_id } = req.body;

    if (!user_id) {
        return res.status(400).json({
            message: "User ID is required."
        });
    }

    const sql = `
        UPDATE notifications
        SET is_read = TRUE
        WHERE notification_id = ?
        AND user_id = ?
    `;

    db.query(sql, [notificationId, user_id], (err, result) => {
        if (err) {
            console.error("Notification update error:", err);

            return res.status(500).json({
                message: "Unable to update notification."
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Notification not found."
            });
        }

        res.json({
            message: "Notification marked as read."
        });
    });
});

module.exports = router;
