
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ========================================
// IMAGE UPLOAD CONFIGURATION
// ========================================

const uploadDirectory = path.join(__dirname, "../uploads");

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const filename =
            Date.now() + "-" + Math.round(Math.random() * 1e9) + extension;

        cb(null, filename);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("Only image files are allowed."));
        }

        cb(null, true);
    }
});

// ========================================
// GET ALL ITEMS
// ========================================

router.get("/", (req, res) => {
    const sql = `
        SELECT
            items.item_id,
            items.user_id,
            items.title,
            items.description,
            items.category,
            items.location,
            items.item_date,
            items.image_url,
            items.type,
            items.status,
            users.name AS contact_name,
            users.email AS contact_email
        FROM items
        INNER JOIN users
            ON items.user_id = users.user_id
        ORDER BY items.item_id DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.log("Fetch Items Error:", err);

            return res.status(500).json({
                message: "Unable to fetch items"
            });
        }

        res.status(200).json(results);
    });
});

// ========================================
// CREATE LOST OR FOUND POST
// ========================================

router.post("/", (req, res, next) => {
    upload.single("image")(req, res, (uploadError) => {
        if (uploadError) {
            return next(uploadError);
        }

        const {
            user_id,
            title,
            description,
            category,
            location,
            item_date,
            type
        } = req.body;

        // VALIDATE REQUIRED FIELDS

        if (
            !user_id ||
            !title ||
            !description ||
            !category ||
            !location ||
            !item_date ||
            !type
        ) {
            if (req.file) {
                fs.unlink(req.file.path, () => {});
            }

            return res.status(400).json({
                message: "Please fill all required fields."
            });
        }

        // VALIDATE LOST / FOUND TYPE

        if (!["Lost", "Found"].includes(type)) {
            if (req.file) {
                fs.unlink(req.file.path, () => {});
            }

            return res.status(400).json({
                message: "Invalid item type."
            });
        }

        // KEEP THE COMPLETE LOCATION AS ENTERED

        const exactLocation = location.trim();

        const imageUrl = req.file
            ? `/uploads/${req.file.filename}`
            : null;

        const sql = `
            INSERT INTO items
            (
                user_id,
                title,
                description,
                category,
                location,
                item_date,
                image_url,
                type,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            user_id,
            title.trim(),
            description.trim(),
            category,
            exactLocation,
            item_date,
            imageUrl,
            type,
            "Active"
        ];

        db.query(sql, values, (err, result) => {
            if (err) {
                console.log("Item Insert Error:", err);

                if (req.file) {
                    fs.unlink(req.file.path, () => {});
                }

                return res.status(500).json({
                    message: "Unable to publish item."
                });
            }

            res.status(201).json({
                message: type + " item published successfully!",
                item_id: result.insertId,
                location: exactLocation,
                image_url: imageUrl
            });
        });
    });
});

// ========================================
// ROUTE ERROR HANDLER
// ========================================

router.use((err, req, res, next) => {
    console.log("Item Route Error:", err.message);

    if (err instanceof multer.MulterError &&
        err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
            message: "Image size must be less than 5 MB."
        });
    }

    return res.status(400).json({
        message: err.message || "Image upload failed."
    });
});

module.exports = router;
