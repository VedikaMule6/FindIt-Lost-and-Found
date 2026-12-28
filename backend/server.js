
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());

// Serve uploaded images
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// Database connection
require("./config/db");

// ========================================
// ROUTES
// ========================================

const authRoutes = require("./routes/authRoutes");
const itemRoutes = require("./routes/itemRoutes");
const claimRoutes = require("./routes/claimRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const chatRoutes = require("./routes/chatRoutes");

// ========================================
// ROUTE REGISTRATION
// ========================================

app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/chat", chatRoutes);

// ========================================
// HOME ROUTE
// ========================================

app.get("/", (req, res) => {
    res.send("FindIt Backend Running Successfully!");
});

// ========================================
// SERVER
// ========================================

const PORT = 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
