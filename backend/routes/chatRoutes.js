
const express = require("express");
const router = express.Router();
const db = require("../config/db");

// GET USER'S CHAT CONVERSATIONS

router.get("/conversations/:userId", (req, res) => {
    const { userId } = req.params;

    const sql = `
        SELECT
            c.conversation_id,
            c.claim_id,
            c.item_id,
            c.user1_id,
            c.user2_id,
            c.created_at,
            i.title AS item_title,

            CASE
                WHEN c.user1_id = ? THEN u2.name
                ELSE u1.name
            END AS other_user_name,

            CASE
                WHEN c.user1_id = ? THEN c.user2_id
                ELSE c.user1_id
            END AS other_user_id,

            (
                SELECT m.message
                FROM messages m
                WHERE m.conversation_id = c.conversation_id
                ORDER BY m.created_at DESC, m.message_id DESC
                LIMIT 1
            ) AS last_message,

            (
                SELECT COUNT(*)
                FROM messages m
                WHERE m.conversation_id = c.conversation_id
                AND m.sender_id != ?
                AND m.is_read = FALSE
            ) AS unread_count

        FROM conversations c
        INNER JOIN items i ON c.item_id = i.item_id
        INNER JOIN users u1 ON c.user1_id = u1.user_id
        INNER JOIN users u2 ON c.user2_id = u2.user_id

        WHERE c.user1_id = ? OR c.user2_id = ?
        ORDER BY c.created_at DESC
    `;

    db.query(sql, [userId, userId, userId, userId, userId],
        (err, results) => {
            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Unable to fetch conversations"
                });
            }

            res.json(results);
        }
    );
});


// START OR OPEN CHAT

router.post("/start/:claimId", (req, res) => {
    const { claimId } = req.params;
    const { user_id } = req.body;

    if (!user_id) {
        return res.status(400).json({
            message: "User ID is required"
        });
    }

    const sql = `
        SELECT
            claims.claim_id,
            claims.item_id,
            claims.claimant_id,
            claims.status,
            items.user_id AS owner_id
        FROM claims
        INNER JOIN items ON claims.item_id = items.item_id
        WHERE claims.claim_id = ?
    `;

    db.query(sql, [claimId], (err, results) => {
        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Claim not found"
            });
        }

        const claim = results[0];

        if (claim.status !== "Accepted") {
            return res.status(403).json({
                message: "Chat available only after acceptance"
            });
        }

        const isClaimant = Number(user_id) === Number(claim.claimant_id);
        const isOwner = Number(user_id) === Number(claim.owner_id);

        if (!isClaimant && !isOwner) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        db.query(
            "SELECT conversation_id FROM conversations WHERE claim_id = ?",
            [claimId],
            (err, existing) => {
                if (err) {
                    return res.status(500).json({
                        message: "Database error"
                    });
                }

                if (existing.length > 0) {
                    return res.json({
                        conversation_id: existing[0].conversation_id
                    });
                }

                const insertSql = `
                    INSERT INTO conversations
                    (claim_id, item_id, user1_id, user2_id)
                    VALUES (?, ?, ?, ?)
                `;

                db.query(
                    insertSql,
                    [
                        claimId,
                        claim.item_id,
                        claim.claimant_id,
                        claim.owner_id
                    ],
                    (err, result) => {
                        if (err) {
                            return res.status(500).json({
                                message: "Unable to create conversation"
                            });
                        }

                        res.status(201).json({
                            message: "Conversation created",
                            conversation_id: result.insertId
                        });
                    }
                );
            }
        );
    });
});


// GET MESSAGES

router.get("/:conversationId/messages", (req, res) => {
    const { conversationId } = req.params;
    const { user_id } = req.query;

    if (!user_id) {
        return res.status(400).json({
            message: "User ID is required"
        });
    }

    const checkSql = `
        SELECT conversation_id
        FROM conversations
        WHERE conversation_id = ?
        AND (user1_id = ? OR user2_id = ?)
    `;

    db.query(checkSql, [conversationId, user_id, user_id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            if (result.length === 0) {
                return res.status(403).json({
                    message: "Access denied"
                });
            }

            const messageSql = `
                SELECT
                    m.*,
                    u.name AS sender_name
                FROM messages m
                INNER JOIN users u ON m.sender_id = u.user_id
                WHERE m.conversation_id = ?
                ORDER BY m.created_at ASC, m.message_id ASC
            `;

            db.query(messageSql, [conversationId], (err, messages) => {
                if (err) {
                    return res.status(500).json({
                        message: "Unable to fetch messages"
                    });
                }

                db.query(
                    `UPDATE messages
                     SET is_read = TRUE
                     WHERE conversation_id = ?
                     AND sender_id != ?`,
                    [conversationId, user_id],
                    () => {
                        res.json(messages);
                    }
                );
            });
        }
    );
});


// SEND MESSAGE

router.post("/:conversationId/messages", (req, res) => {
    const { conversationId } = req.params;
    const { sender_id, message } = req.body;

    if (!sender_id || !message || !message.trim()) {
        return res.status(400).json({
            message: "Please enter a message"
        });
    }

    const checkSql = `
        SELECT c.conversation_id, cl.status
        FROM conversations c
        INNER JOIN claims cl ON c.claim_id = cl.claim_id
        WHERE c.conversation_id = ?
        AND (c.user1_id = ? OR c.user2_id = ?)
    `;

    db.query(checkSql, [conversationId, sender_id, sender_id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            if (result.length === 0 || result[0].status !== "Accepted") {
                return res.status(403).json({
                    message: "You cannot send messages"
                });
            }

            const insertSql = `
                INSERT INTO messages
                (conversation_id, sender_id, message)
                VALUES (?, ?, ?)
            `;

            db.query(
                insertSql,
                [conversationId, sender_id, message.trim()],
                (err, result) => {
                    if (err) {
                        return res.status(500).json({
                            message: "Unable to send message"
                        });
                    }

                    res.status(201).json({
                        message: "Message sent successfully",
                        message_id: result.insertId
                    });
                }
            );
        }
    );
});

module.exports = router;
