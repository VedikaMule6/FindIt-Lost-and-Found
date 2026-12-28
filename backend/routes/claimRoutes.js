
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

// ========================================
// PRIVATE EVIDENCE UPLOAD CONFIGURATION
// ========================================

const evidenceFolder = path.join(
    __dirname,
    "../private-claim-evidence"
);

if (!fs.existsSync(evidenceFolder)) {
    fs.mkdirSync(evidenceFolder, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, evidenceFolder);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        cb(
            null,
            `claim-${req.params.claimId}-${Date.now()}${extension}`
        );
    }
});

const evidenceUpload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed."));
        }
    }
});

// ========================================
// SUBMIT A CLAIM
// ========================================

router.post("/", (req, res) => {
    const {
        item_id,
        claimant_id,
        message,
        verification_details
    } = req.body;

    if (!item_id || !claimant_id || !message || !message.trim()) {
        return res.status(400).json({
            message: "Please provide all required claim details."
        });
    }

    const checkSql = `
        SELECT item_id, user_id, status, type
        FROM items
        WHERE item_id = ?
    `;

    db.query(checkSql, [item_id], (err, items) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to verify item."
            });
        }

        if (items.length === 0) {
            return res.status(404).json({
                message: "Item not found."
            });
        }

        const item = items[0];

        if (item.type !== "Found" || item.status !== "Active") {
            return res.status(400).json({
                message: "This item is not available for claims."
            });
        }

        if (Number(item.user_id) === Number(claimant_id)) {
            return res.status(400).json({
                message: "You cannot claim your own item."
            });
        }

        const duplicateSql = `
            SELECT claim_id
            FROM claims
            WHERE item_id = ?
            AND claimant_id = ?
            AND status = 'Pending'
        `;

        db.query(
            duplicateSql,
            [item_id, claimant_id],
            (duplicateError, existing) => {
                if (duplicateError) {
                    console.error(duplicateError);
                    return res.status(500).json({
                        message: "Unable to check existing claims."
                    });
                }

                if (existing.length > 0) {
                    return res.status(409).json({
                        message: "You already have a pending claim for this item."
                    });
                }

                const insertSql = `
                    INSERT INTO claims
                    (
                        item_id,
                        claimant_id,
                        message,
                        verification_details,
                        status,
                        verification_status
                    )
                    VALUES (?, ?, ?, ?, 'Pending', 'Pending')
                `;

                db.query(
                    insertSql,
                    [
                        item_id,
                        claimant_id,
                        message.trim(),
                        verification_details
                            ? verification_details.trim()
                            : null
                    ],
                    (insertError, result) => {
                        if (insertError) {
                            console.error(insertError);
                            return res.status(500).json({
                                message: "Unable to submit claim."
                            });
                        }

                        const claimId = result.insertId;

                        db.query(
                            `
                            INSERT INTO notifications
                            (user_id, message, type, related_claim_id)
                            VALUES (?, ?, ?, ?)
                            `,
                            [
                                item.user_id,
                                "Someone has submitted a claim for your item.",
                                "New Claim",
                                claimId
                            ],
                            (notificationError) => {
                                if (notificationError) {
                                    console.error(notificationError);
                                }

                                return res.status(201).json({
                                    message: "Claim submitted successfully!",
                                    claim_id: claimId,
                                    status: "Pending",
                                    verification_status: "Pending"
                                });
                            }
                        );
                    }
                );
            }
        );
    });
});

// ========================================
// GET CLAIMS RECEIVED BY REPORTER
// ========================================

router.get("/reporter/:userId", (req, res) => {
    const sql = `
        SELECT
            claims.claim_id,
            claims.item_id,
            claims.claimant_id,
            claims.message,
            claims.verification_details,
            claims.verification_status,
            claims.verification_question,
            claims.verification_answer,
            claims.evidence_filename,
            claims.evidence_requested,
            claims.status,
            items.title AS item_title,
            items.location,
            users.name AS claimant_name,
            users.email AS claimant_email

        FROM claims

        INNER JOIN items
            ON claims.item_id = items.item_id

        INNER JOIN users
            ON claims.claimant_id = users.user_id

        WHERE items.user_id = ?

        ORDER BY claims.claim_id DESC
    `;

    db.query(sql, [req.params.userId], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to fetch received claims."
            });
        }

        res.json(results);
    });
});

// ========================================
// GET CLAIMS SUBMITTED BY CLAIMANT
// FIXED: REPORTER NAME AS owner_name
// ========================================

router.get("/claimant/:userId", (req, res) => {
    const sql = `
        SELECT
            claims.claim_id,
            claims.item_id,
            claims.message,
            claims.verification_details,
            claims.verification_status,
            claims.verification_question,
            claims.verification_answer,
            claims.evidence_filename,
            claims.evidence_requested,
            claims.status,

            items.title AS item_title,
            items.location,
            items.status AS item_status,

            users.name AS owner_name

        FROM claims

        INNER JOIN items
            ON claims.item_id = items.item_id

        INNER JOIN users
            ON items.user_id = users.user_id

        WHERE claims.claimant_id = ?

        ORDER BY claims.claim_id DESC
    `;

    db.query(sql, [req.params.userId], (err, results) => {
        if (err) {
            console.error("Error fetching submitted claims:", err);

            return res.status(500).json({
                message: "Unable to fetch submitted claims."
            });
        }

        res.status(200).json(results);
    });
});

// ========================================
// REPORTER ASKS VERIFICATION QUESTION
// ========================================

router.put("/:claimId/verification-question", (req, res) => {
    const { claimId } = req.params;
    const { owner_id, question, request_evidence } = req.body;

    if (!owner_id || !question || !question.trim()) {
        return res.status(400).json({
            message: "Please provide a verification question."
        });
    }

    const checkSql = `
        SELECT
            claims.claim_id,
            claims.claimant_id,
            claims.status,
            items.user_id AS owner_id,
            items.title
        FROM claims
        INNER JOIN items
            ON claims.item_id = items.item_id
        WHERE claims.claim_id = ?
    `;

    db.query(checkSql, [claimId], (err, results) => {
        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Unable to check claim."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Claim not found."
            });
        }

        const claim = results[0];

        if (Number(claim.owner_id) !== Number(owner_id)) {
            return res.status(403).json({
                message: "You are not allowed to manage this claim."
            });
        }

        if (claim.status !== "Pending") {
            return res.status(400).json({
                message: "This claim has already been reviewed."
            });
        }

        const updateSql = `
            UPDATE claims
            SET verification_question = ?,
                verification_answer = NULL,
                evidence_requested = ?,
                evidence_filename = NULL,
                verification_status = 'Pending'
            WHERE claim_id = ?
        `;

        db.query(
            updateSql,
            [question.trim(), request_evidence ? 1 : 0, claimId],
            (updateError) => {
                if (updateError) {
                    console.error(updateError);
                    return res.status(500).json({
                        message: "Unable to save verification question."
                    });
                }

                db.query(
                    `
                    INSERT INTO notifications
                    (user_id, message, type, related_claim_id)
                    VALUES (?, ?, ?, ?)
                    `,
                    [
                        claim.claimant_id,
                        `The reporter has asked you to verify your claim for "${claim.title}".`,
                        "Verification Question",
                        claimId
                    ],
                    (notificationError) => {
                        if (notificationError) {
                            console.error(notificationError);
                        }

                        res.json({
                            message: "Verification question sent successfully."
                        });
                    }
                );
            }
        );
    });
});

// ========================================
// CLAIMANT SUBMITS ANSWER AND PHOTO
// ========================================

router.put(
    "/:claimId/verification-answer",
    (req, res, next) => {
        evidenceUpload.single("evidence")(req, res, (err) => {
            if (err) {
                return res.status(400).json({
                    message: err.message || "Unable to upload evidence."
                });
            }

            next();
        });
    },
    (req, res) => {
        const { claimId } = req.params;
        const { claimant_id, answer } = req.body;

        if (!claimant_id || !answer || !answer.trim()) {
            if (req.file) fs.unlink(req.file.path, () => {});

            return res.status(400).json({
                message: "Please provide your answer."
            });
        }

        const checkSql = `
            SELECT
                claims.claimant_id,
                claims.status,
                claims.verification_question,
                claims.evidence_filename,
                items.user_id AS owner_id,
                items.title
            FROM claims
            INNER JOIN items
                ON claims.item_id = items.item_id
            WHERE claims.claim_id = ?
        `;

        db.query(checkSql, [claimId], (err, results) => {
            if (err) {
                if (req.file) fs.unlink(req.file.path, () => {});
                console.error(err);

                return res.status(500).json({
                    message: "Unable to check claim."
                });
            }

            if (results.length === 0) {
                if (req.file) fs.unlink(req.file.path, () => {});

                return res.status(404).json({
                    message: "Claim not found."
                });
            }

            const claim = results[0];

            if (Number(claim.claimant_id) !== Number(claimant_id)) {
                if (req.file) fs.unlink(req.file.path, () => {});

                return res.status(403).json({
                    message: "You are not allowed to answer this question."
                });
            }

            if (claim.status !== "Pending") {
                if (req.file) fs.unlink(req.file.path, () => {});

                return res.status(400).json({
                    message: "This claim has already been reviewed."
                });
            }

            if (!claim.verification_question) {
                if (req.file) fs.unlink(req.file.path, () => {});

                return res.status(400).json({
                    message: "The reporter has not asked a verification question."
                });
            }

            const evidenceFilename = req.file
                ? req.file.filename
                : claim.evidence_filename;

            const updateSql = `
                UPDATE claims
                SET verification_answer = ?,
                    evidence_filename = ?,
                    verification_status = 'Pending'
                WHERE claim_id = ?
            `;

            db.query(
                updateSql,
                [answer.trim(), evidenceFilename, claimId],
                (updateError) => {
                    if (updateError) {
                        if (req.file) fs.unlink(req.file.path, () => {});
                        console.error(updateError);

                        return res.status(500).json({
                            message: "Unable to submit verification answer."
                        });
                    }

                    db.query(
                        `
                        INSERT INTO notifications
                        (user_id, message, type, related_claim_id)
                        VALUES (?, ?, ?, ?)
                        `,
                        [
                            claim.owner_id,
                            `The claimant has answered your verification question for "${claim.title}".`,
                            "Verification Answer",
                            claimId
                        ],
                        (notificationError) => {
                            if (notificationError) {
                                console.error(notificationError);
                            }

                            res.json({
                                message: "Your verification answer has been submitted successfully.",
                                evidence_filename: evidenceFilename
                            });
                        }
                    );
                }
            );
        });
    }
);

// ========================================
// CLAIMANT UPLOADS REQUESTED PHOTO
// ========================================

router.put(
    "/:claimId/evidence-upload",
    (req, res, next) => {
        evidenceUpload.single("evidence")(req, res, (err) => {
            if (err) {
                return res.status(400).json({
                    message: err.message || "Photo upload failed."
                });
            }

            next();
        });
    },
    (req, res) => {
        const { claimId } = req.params;
        const { claimant_id } = req.body;

        if (!claimant_id || !req.file) {
            if (req.file) fs.unlink(req.file.path, () => {});

            return res.status(400).json({
                message: "Please select a photo to upload."
            });
        }

        const checkSql = `
            SELECT
                claims.claimant_id,
                claims.status,
                claims.evidence_requested,
                claims.evidence_filename,
                items.user_id AS owner_id,
                items.title
            FROM claims
            INNER JOIN items
                ON claims.item_id = items.item_id
            WHERE claims.claim_id = ?
        `;

        db.query(checkSql, [claimId], (err, results) => {
            if (err) {
                fs.unlink(req.file.path, () => {});
                console.error(err);

                return res.status(500).json({
                    message: "Unable to check claim."
                });
            }

            if (results.length === 0) {
                fs.unlink(req.file.path, () => {});

                return res.status(404).json({
                    message: "Claim not found."
                });
            }

            const claim = results[0];

            if (Number(claim.claimant_id) !== Number(claimant_id)) {
                fs.unlink(req.file.path, () => {});

                return res.status(403).json({
                    message: "You are not allowed to upload evidence for this claim."
                });
            }

            if (claim.status !== "Pending") {
                fs.unlink(req.file.path, () => {});

                return res.status(400).json({
                    message: "This claim has already been reviewed."
                });
            }

            if (!claim.evidence_requested) {
                fs.unlink(req.file.path, () => {});

                return res.status(400).json({
                    message: "The reporter has not requested photo evidence."
                });
            }

            db.query(
                `
                UPDATE claims
                SET evidence_filename = ?,
                    verification_status = 'Pending'
                WHERE claim_id = ?
                `,
                [req.file.filename, claimId],
                (updateError) => {
                    if (updateError) {
                        fs.unlink(req.file.path, () => {});
                        console.error(updateError);

                        return res.status(500).json({
                            message: "Unable to save photo evidence."
                        });
                    }

                    if (
                        claim.evidence_filename &&
                        claim.evidence_filename !== req.file.filename
                    ) {
                        const oldPath = path.join(
                            evidenceFolder,
                            path.basename(claim.evidence_filename)
                        );

                        fs.unlink(oldPath, () => {});
                    }

                    db.query(
                        `
                        INSERT INTO notifications
                        (user_id, message, type, related_claim_id)
                        VALUES (?, ?, ?, ?)
                        `,
                        [
                            claim.owner_id,
                            `The claimant has uploaded photo evidence for "${claim.title}".`,
                            "Verification Evidence",
                            claimId
                        ],
                        (notificationError) => {
                            if (notificationError) {
                                console.error(notificationError);
                            }

                            res.json({
                                message: "Photo evidence uploaded successfully!",
                                evidence_filename: req.file.filename
                            });
                        }
                    );
                }
            );
        });
    }
);

// ========================================
// VIEW PRIVATE CLAIM EVIDENCE
// ========================================

router.get("/:claimId/evidence", (req, res) => {
    const { claimId } = req.params;
    const { user_id } = req.query;

    if (!user_id) {
        return res.status(400).json({
            message: "User ID is required."
        });
    }

    const sql = `
        SELECT
            claims.claimant_id,
            claims.evidence_filename,
            items.user_id AS owner_id
        FROM claims
        INNER JOIN items
            ON claims.item_id = items.item_id
        WHERE claims.claim_id = ?
    `;

    db.query(sql, [claimId], (err, results) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                message: "Unable to retrieve evidence."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Claim not found."
            });
        }

        const claim = results[0];

        const isClaimant =
            Number(claim.claimant_id) === Number(user_id);

        const isOwner =
            Number(claim.owner_id) === Number(user_id);

        if (!isClaimant && !isOwner) {
            return res.status(403).json({
                message: "You are not allowed to view this evidence."
            });
        }

        if (!claim.evidence_filename) {
            return res.status(404).json({
                message: "No evidence has been uploaded."
            });
        }

        const safeFilename = path.basename(claim.evidence_filename);
        const filePath = path.join(evidenceFolder, safeFilename);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "Evidence file not found."
            });
        }

        res.sendFile(filePath);
    });
});

// ========================================
// REPORTER MARKS CLAIM VERIFIED OR FAILED
// ========================================

router.put("/:claimId/verify", (req, res) => {
    const { claimId } = req.params;
    const { owner_id, verification_status } = req.body;

    if (
        !owner_id ||
        !["Verified", "Failed"].includes(verification_status)
    ) {
        return res.status(400).json({
            message: "Valid owner ID and verification status are required."
        });
    }

    const checkSql = `
        SELECT
            claims.status,
            claims.verification_question,
            claims.verification_answer,
            claims.evidence_requested,
            claims.evidence_filename,
            items.user_id AS owner_id
        FROM claims
        INNER JOIN items
            ON claims.item_id = items.item_id
        WHERE claims.claim_id = ?
    `;

    db.query(checkSql, [claimId], (err, results) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                message: "Unable to check claim."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Claim not found."
            });
        }

        const claim = results[0];

        if (Number(claim.owner_id) !== Number(owner_id)) {
            return res.status(403).json({
                message: "You are not allowed to verify this claim."
            });
        }

        if (claim.status !== "Pending") {
            return res.status(400).json({
                message: "This claim has already been reviewed."
            });
        }

        if (
            claim.verification_question &&
            !claim.verification_answer
        ) {
            return res.status(400).json({
                message: "Wait for the claimant to answer your question."
            });
        }

        if (claim.evidence_requested && !claim.evidence_filename) {
            return res.status(400).json({
                message: "Wait for the claimant to upload the requested photo evidence."
            });
        }

        db.query(
            `
            UPDATE claims
            SET verification_status = ?
            WHERE claim_id = ?
            `,
            [verification_status, claimId],
            (updateError) => {
                if (updateError) {
                    console.error(updateError);

                    return res.status(500).json({
                        message: "Unable to update verification status."
                    });
                }

                res.json({
                    message:
                        verification_status === "Verified"
                            ? "Claimant marked as verified."
                            : "Claimant verification failed.",
                    verification_status
                });
            }
        );
    });
});

// ========================================
// ACCEPT OR REJECT A CLAIM
// ========================================

router.put("/:claimId/status", (req, res) => {
    const { claimId } = req.params;
    const { owner_id, status } = req.body;

    if (!owner_id || !["Accepted", "Rejected"].includes(status)) {
        return res.status(400).json({
            message: "Valid owner ID and claim status are required."
        });
    }

    const checkSql = `
        SELECT
            claims.claim_id,
            claims.item_id,
            claims.claimant_id,
            claims.status,
            claims.verification_status,
            items.user_id AS owner_id,
            items.status AS item_status,
            items.title AS item_title
        FROM claims
        INNER JOIN items
            ON claims.item_id = items.item_id
        WHERE claims.claim_id = ?
    `;

    db.query(checkSql, [claimId], (err, results) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                message: "Unable to verify claim."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Claim not found."
            });
        }

        const claim = results[0];

        if (Number(claim.owner_id) !== Number(owner_id)) {
            return res.status(403).json({
                message: "You are not allowed to manage this claim."
            });
        }

        if (claim.status !== "Pending") {
            return res.status(400).json({
                message: "This claim has already been reviewed."
            });
        }

        if (claim.item_status !== "Active") {
            return res.status(400).json({
                message: "This item has already been resolved."
            });
        }

        if (
            status === "Accepted" &&
            claim.verification_status !== "Verified"
        ) {
            return res.status(400).json({
                message: "You must verify the claimant before accepting this claim."
            });
        }

        const updateClaimSql = `
            UPDATE claims
            SET status = ?
            WHERE claim_id = ?
            AND status = 'Pending'
        `;

        db.query(
            updateClaimSql,
            [status, claimId],
            (updateError, result) => {
                if (updateError) {
                    console.error(updateError);

                    return res.status(500).json({
                        message: "Unable to update claim."
                    });
                }

                if (result.affectedRows === 0) {
                    return res.status(409).json({
                        message: "This claim has already been updated."
                    });
                }

                const notifyClaimant = (callback) => {
                    const message =
                        status === "Accepted"
                            ? `Your claim for "${claim.item_title}" has been accepted!`
                            : `Your claim for "${claim.item_title}" has been rejected.`;

                    db.query(
                        `
                        INSERT INTO notifications
                        (user_id, message, type, related_claim_id)
                        VALUES (?, ?, ?, ?)
                        `,
                        [
                            claim.claimant_id,
                            message,
                            status,
                            claimId
                        ],
                        (notificationError) => {
                            if (notificationError) {
                                console.error(notificationError);
                            }

                            callback();
                        }
                    );
                };

                if (status === "Rejected") {
                    return notifyClaimant(() => {
                        res.json({
                            message: "Claim rejected successfully.",
                            status: "Rejected"
                        });
                    });
                }

                const otherClaimsSql = `
                    SELECT claim_id, claimant_id
                    FROM claims
                    WHERE item_id = ?
                    AND claim_id != ?
                    AND status = 'Pending'
                `;

                db.query(
                    otherClaimsSql,
                    [claim.item_id, claimId],
                    (otherError, otherClaims) => {
                        if (otherError) {
                            console.error(otherError);

                            return res.status(500).json({
                                message: "Unable to fetch other pending claims."
                            });
                        }

                        db.query(
                            `
                            UPDATE items
                            SET status = 'Resolved'
                            WHERE item_id = ?
                            AND status = 'Active'
                            `,
                            [claim.item_id],
                            (itemError, itemResult) => {
                                if (itemError) {
                                    console.error(itemError);

                                    return res.status(500).json({
                                        message: "Claim accepted, but item status could not be updated."
                                    });
                                }

                                if (itemResult.affectedRows === 0) {
                                    return res.status(409).json({
                                        message: "The item was already resolved."
                                    });
                                }

                                db.query(
                                    `
                                    UPDATE claims
                                    SET status = 'Rejected'
                                    WHERE item_id = ?
                                    AND claim_id != ?
                                    AND status = 'Pending'
                                    `,
                                    [claim.item_id, claimId],
                                    (rejectError) => {
                                        if (rejectError) {
                                            console.error(rejectError);

                                            return res.status(500).json({
                                                message: "Item resolved, but other pending claims could not be updated."
                                            });
                                        }

                                        notifyClaimant(() => {
                                            otherClaims.forEach((otherClaim) => {
                                                db.query(
                                                    `
                                                    INSERT INTO notifications
                                                    (user_id, message, type, related_claim_id)
                                                    VALUES (?, ?, ?, ?)
                                                    `,
                                                    [
                                                        otherClaim.claimant_id,
                                                        `Your claim for "${claim.item_title}" was rejected because the item has been resolved.`,
                                                        "Rejected",
                                                        otherClaim.claim_id
                                                    ],
                                                    (notificationError) => {
                                                        if (notificationError) {
                                                            console.error(notificationError);
                                                        }
                                                    }
                                                );
                                            });

                                            res.json({
                                                message: "Claim accepted! Item has been marked as Resolved.",
                                                status: "Accepted",
                                                item_status: "Resolved"
                                            });
                                        });
                                    }
                                );
                            }
                        );
                    }
                );
            }
        );
    });
});

// ========================================
// MULTER ERROR HANDLER
// ========================================

router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            message:
                err.code === "LIMIT_FILE_SIZE"
                    ? "Image size must be 5MB or less."
                    : err.message
        });
    }

    if (err) {
        return res.status(400).json({
            message: err.message || "File upload failed."
        });
    }

    next();
});

module.exports = router;
