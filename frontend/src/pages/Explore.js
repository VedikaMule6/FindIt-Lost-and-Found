
import React, { useEffect, useState } from "react";

function Explore({ user, searchQuery = "" }) {
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState(searchQuery);
    const [selectedType, setSelectedType] = useState("All");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Claim states
    const [selectedItem, setSelectedItem] = useState(null);
    const [claimMessage, setClaimMessage] = useState("");
    const [claimLoading, setClaimLoading] = useState(false);
    const [claimFeedback, setClaimFeedback] = useState("");
    const [claimSuccess, setClaimSuccess] = useState(false);
    const [claimStatus, setClaimStatus] = useState("");

    // Image preview state
    const [selectedImage, setSelectedImage] = useState(null);

    useEffect(() => {
        fetchItems();
    }, []);

    useEffect(() => {
        setSearch(searchQuery);
    }, [searchQuery]);

    // Close image preview using Escape
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setSelectedImage(null);
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, []);

    // Fetch all posts
    const fetchItems = async () => {
        try {
            setLoading(true);

            const response = await fetch(
                "http://localhost:5000/api/items"
            );

            if (!response.ok) {
                throw new Error("Unable to fetch items.");
            }

            const data = await response.json();

            setItems(
                Array.isArray(data) ? data : data.items || []
            );

            setError("");
        } catch (err) {
            console.error("Explore error:", err);
            setError(
                "Could not load posts. Please check your backend server."
            );
        } finally {
            setLoading(false);
        }
    };

    // Categories
    const categories = [
        "All",
        "Electronics",
        "Bags",
        "Wallets",
        "Keys",
        "Books",
        "Accessories",
        "Others"
    ];

    // Search and filters
    const filteredItems = items.filter((item) => {
        const keyword = search.trim().toLowerCase();

        const matchesSearch =
            (item.title || "").toLowerCase().includes(keyword) ||
            (item.category || "").toLowerCase().includes(keyword) ||
            (item.location || "").toLowerCase().includes(keyword) ||
            (item.description || "").toLowerCase().includes(keyword);

        const matchesType =
            selectedType === "All" ||
            item.type === selectedType;

        const matchesCategory =
            selectedCategory === "All" ||
            item.category === selectedCategory;

        return matchesSearch && matchesType && matchesCategory;
    });

    // Image URL
    const getImageUrl = (image) => {
        if (!image) return "";

        return image.startsWith("http")
            ? image
            : `http://localhost:5000/${image.replace(/^\/+/, "")}`;
    };

    // Open image preview
    const openImagePreview = (item) => {
        setSelectedImage({
            src: getImageUrl(item.image_url),
            alt: item.title || "Item image"
        });
    };

    // Open claim form
    const openClaimForm = (item) => {
        if (item.status !== "Active") return;

        setSelectedItem(item);
        setClaimMessage("");
        setClaimFeedback("");
        setClaimSuccess(false);
        setClaimStatus("");
    };

    // Close claim form
    const closeClaimForm = () => {
        if (claimLoading) return;

        setSelectedItem(null);
        setClaimMessage("");
        setClaimFeedback("");
        setClaimSuccess(false);
        setClaimStatus("");
    };

    // Submit claim
    const handleClaimSubmit = async (e) => {
        e.preventDefault();

        if (!user?.user_id) {
            setClaimFeedback("Please log in again.");
            return;
        }

        if (!claimMessage.trim()) {
            setClaimFeedback("Please enter a claim message.");
            return;
        }

        setClaimLoading(true);
        setClaimFeedback("");

        try {
            const response = await fetch(
                "http://localhost:5000/api/claims",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        item_id: selectedItem.item_id,
                        claimant_id: user.user_id,
                        message: claimMessage.trim()
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to submit claim."
                );
            }

            setClaimSuccess(true);
            setClaimFeedback(
                data.message || "Claim submitted successfully!"
            );
            setClaimStatus(data.status || "Pending");
            setClaimMessage("");

            await fetchItems();

        } catch (err) {
            setClaimSuccess(false);
            setClaimFeedback(
                err.message || "Something went wrong."
            );
        } finally {
            setClaimLoading(false);
        }
    };

    // Status badge style
    const getStatusStyle = (status) => {
        if (status === "Resolved") {
            return {
                background: "#e8f7ee",
                color: "#16845b"
            };
        }

        return {
            background: "#fff3cd",
            color: "#856404"
        };
    };

    return (
        <div style={{
            padding: "25px",
            color: "#172033"
        }}>

            <h2 style={{ marginBottom: "8px" }}>
                Explore Items
            </h2>

            <p style={{
                color: "#718096",
                marginBottom: "25px"
            }}>
                Discover lost and found items reported across Maharashtra.
            </p>

            {/* Search */}
            <input
                type="text"
                placeholder="Search by item, category or location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                    width: "100%",
                    padding: "13px",
                    border: "1px solid #dce3ed",
                    borderRadius: "8px",
                    marginBottom: "20px",
                    fontSize: "14px"
                }}
            />

            {/* Type filters */}
            <div style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap",
                marginBottom: "20px"
            }}>
                {["All", "Lost", "Found"].map((type) => (
                    <button
                        key={type}
                        onClick={() => setSelectedType(type)}
                        style={{
                            padding: "9px 18px",
                            border: "1px solid #2563eb",
                            borderRadius: "7px",
                            background:
                                selectedType === type
                                    ? "#2563eb"
                                    : "white",
                            color:
                                selectedType === type
                                    ? "white"
                                    : "#2563eb",
                            cursor: "pointer"
                        }}
                    >
                        {type}
                    </button>
                ))}
            </div>

            {/* Category filter */}
            <select
                value={selectedCategory}
                onChange={(e) =>
                    setSelectedCategory(e.target.value)
                }
                style={{
                    padding: "11px",
                    border: "1px solid #dce3ed",
                    borderRadius: "7px",
                    marginBottom: "25px"
                }}
            >
                {categories.map((category) => (
                    <option key={category} value={category}>
                        {category}
                    </option>
                ))}
            </select>

            {loading && <p>Loading items...</p>}

            {error && (
                <p style={{ color: "red" }}>
                    {error}
                </p>
            )}

            {!loading && !error && (
                <>
                    <h3 style={{ marginBottom: "18px" }}>
                        Available Posts ({filteredItems.length})
                    </h3>

                    {filteredItems.length === 0 ? (
                        <p>No matching items found.</p>
                    ) : (
                        <div style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(auto-fill, minmax(250px, 1fr))",
                            gap: "20px"
                        }}>
                            {filteredItems.map((item) => {
                                const isOwnPost =
                                    Number(item.user_id) ===
                                    Number(user?.user_id);

                                const isResolved =
                                    item.status === "Resolved";

                                const canClaim =
                                    item.type === "Found" &&
                                    item.status === "Active" &&
                                    !isOwnPost;

                                return (
                                    <div
                                        key={item.item_id}
                                        style={{
                                            background: "white",
                                            border: "1px solid #e5eaf2",
                                            borderRadius: "10px",
                                            overflow: "hidden",
                                            padding: "15px",
                                            boxShadow:
                                                "0 2px 8px rgba(0,0,0,0.04)"
                                        }}
                                    >

                                        {/* ITEM IMAGE */}
                                        {item.image_url && (
                                            <button
                                                type="button"
                                                className="image-preview-trigger explore-image-trigger"
                                                onClick={() =>
                                                    openImagePreview(item)
                                                }
                                                aria-label={`View image of ${item.title}`}
                                            >
                                                <img
                                                    src={getImageUrl(item.image_url)}
                                                    alt={item.title || "Item image"}
                                                    className="explore-item-image"
                                                />

                                                <span className="image-view-hint">
                                                    Click to enlarge
                                                </span>
                                            </button>
                                        )}

                                        {!item.image_url && (
                                            <div className="post-image-placeholder">
                                                📦
                                                <span>No image available</span>
                                            </div>
                                        )}

                                        {/* ITEM STATUS */}
                                        <div style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "8px",
                                            flexWrap: "wrap"
                                        }}>
                                            <span style={{
                                                color:
                                                    item.type === "Lost"
                                                        ? "#dc513b"
                                                        : "#16845b",
                                                fontWeight: "600",
                                                fontSize: "13px"
                                            }}>
                                                {item.type}
                                            </span>

                                            {isResolved && (
                                                <span style={{
                                                    ...getStatusStyle("Resolved"),
                                                    padding: "5px 10px",
                                                    borderRadius: "20px",
                                                    fontSize: "12px",
                                                    fontWeight: "600"
                                                }}>
                                                    Resolved
                                                </span>
                                            )}
                                        </div>

                                        <h3 style={{
                                            margin: "10px 0"
                                        }}>
                                            {item.title}
                                        </h3>

                                        <p style={{
                                            color: "#718096",
                                            fontSize: "13px"
                                        }}>
                                            {item.description}
                                        </p>

                                        <p style={{
                                            marginTop: "12px",
                                            fontSize: "13px"
                                        }}>
                                            <strong>Category:</strong>{" "}
                                            {item.category}
                                        </p>

                                        <p style={{
                                            marginTop: "7px",
                                            fontSize: "13px"
                                        }}>
                                            <strong>Location:</strong>{" "}
                                            {item.location}
                                        </p>

                                        <p style={{
                                            marginTop: "7px",
                                            fontSize: "13px"
                                        }}>
                                            <strong>Reported by:</strong>{" "}
                                            {item.contact_name || "User"}
                                        </p>

                                        {/* CLAIM BUTTON */}
                                        {item.type === "Found" && (
                                            <button
                                                onClick={() =>
                                                    openClaimForm(item)
                                                }
                                                disabled={!canClaim}
                                                style={{
                                                    width: "100%",
                                                    marginTop: "15px",
                                                    padding: "11px",
                                                    border: "none",
                                                    borderRadius: "7px",
                                                    background: canClaim
                                                        ? "#2563eb"
                                                        : "#cbd5e1",
                                                    color: "white",
                                                    fontWeight: "600",
                                                    cursor: canClaim
                                                        ? "pointer"
                                                        : "not-allowed"
                                                }}
                                            >
                                                {isResolved
                                                    ? "Item Resolved"
                                                    : isOwnPost
                                                        ? "Your Own Post"
                                                        : "Claim This Item"}
                                            </button>
                                        )}

                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {/* CLAIM FORM MODAL */}
            {selectedItem && (
                <div style={{
                    position: "fixed",
                    inset: 0,
                    background: "rgba(0,0,0,0.5)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "20px",
                    zIndex: 1000
                }}>
                    <div style={{
                        background: "white",
                        padding: "25px",
                        borderRadius: "12px",
                        width: "100%",
                        maxWidth: "450px"
                    }}>
                        <h2 style={{ marginBottom: "10px" }}>
                            Claim Found Item
                        </h2>

                        <p style={{
                            color: "#718096",
                            marginBottom: "15px"
                        }}>
                            Item: <strong>{selectedItem.title}</strong>
                        </p>

                        {claimSuccess ? (
                            <div>
                                <div style={{
                                    background: "#eaf7ef",
                                    padding: "15px",
                                    borderRadius: "8px",
                                    marginBottom: "15px"
                                }}>
                                    <p style={{
                                        color: "#16845b",
                                        fontWeight: "600",
                                        marginBottom: "12px"
                                    }}>
                                        ✓ {claimFeedback}
                                    </p>

                                    <div style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px"
                                    }}>
                                        <strong style={{
                                            fontSize: "13px"
                                        }}>
                                            Claim Status:
                                        </strong>

                                        <span style={{
                                            background: "#fff3cd",
                                            color: "#856404",
                                            padding: "6px 12px",
                                            borderRadius: "20px",
                                            fontSize: "12px",
                                            fontWeight: "700"
                                        }}>
                                            {claimStatus}
                                        </span>
                                    </div>

                                    <p style={{
                                        color: "#718096",
                                        fontSize: "12px",
                                        marginTop: "10px"
                                    }}>
                                        Your claim is waiting for the item reporter's response.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={closeClaimForm}
                                    style={{
                                        width: "100%",
                                        padding: "11px",
                                        border: "none",
                                        borderRadius: "7px",
                                        background: "#2563eb",
                                        color: "white",
                                        cursor: "pointer"
                                    }}
                                >
                                    Done
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleClaimSubmit}>
                                <label style={{
                                    display: "block",
                                    marginBottom: "8px",
                                    fontWeight: "600"
                                }}>
                                    Why do you believe this item belongs to you?
                                </label>

                                <textarea
                                    value={claimMessage}
                                    onChange={(e) =>
                                        setClaimMessage(e.target.value)
                                    }
                                    placeholder="Describe identifying details to help verify your ownership..."
                                    rows="5"
                                    required
                                    disabled={claimLoading}
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        border: "1px solid #dce3ed",
                                        borderRadius: "8px",
                                        resize: "vertical",
                                        fontFamily: "inherit",
                                        marginBottom: "12px"
                                    }}
                                />

                                {claimFeedback && (
                                    <p style={{
                                        color: "#dc513b",
                                        marginBottom: "12px",
                                        fontSize: "14px"
                                    }}>
                                        {claimFeedback}
                                    </p>
                                )}

                                <div style={{
                                    display: "flex",
                                    gap: "10px"
                                }}>
                                    <button
                                        type="submit"
                                        disabled={claimLoading}
                                        style={{
                                            flex: 1,
                                            padding: "11px",
                                            border: "none",
                                            borderRadius: "7px",
                                            background: "#2563eb",
                                            color: "white",
                                            cursor: "pointer"
                                        }}
                                    >
                                        {claimLoading
                                            ? "Submitting..."
                                            : "Submit Claim"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={closeClaimForm}
                                        disabled={claimLoading}
                                        style={{
                                            flex: 1,
                                            padding: "11px",
                                            border: "1px solid #dce3ed",
                                            borderRadius: "7px",
                                            background: "white",
                                            color: "#344563",
                                            cursor: "pointer"
                                        }}
                                    >
                                        Close
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* IMAGE PREVIEW MODAL */}
            {selectedImage && (
                <div
                    className="image-modal-overlay"
                    onClick={() => setSelectedImage(null)}
                >
                    <div
                        className="image-modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="image-modal-close"
                            onClick={() => setSelectedImage(null)}
                            aria-label="Close image preview"
                        >
                            ×
                        </button>

                        <img
                            src={selectedImage.src}
                            alt={selectedImage.alt}
                            className="image-modal-full"
                        />

                        <p>{selectedImage.alt}</p>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Explore;
