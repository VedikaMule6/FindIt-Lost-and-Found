
import React, { useEffect, useState, useCallback } from "react";

function Home({ user, onReport }) {

    const [items, setItems] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [selectedType, setSelectedType] = useState("All");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [selectedImage, setSelectedImage] = useState(null);

    // FETCH ITEMS
    const fetchItems = useCallback(async (isRefresh = false) => {

        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const response = await fetch(
                "http://localhost:5000/api/items"
            );

            if (!response.ok) {
                throw new Error("Unable to fetch items");
            }

            const data = await response.json();

            setItems(Array.isArray(data) ? data : []);

        } catch (err) {
            console.error("Fetch Items Error:", err);
            setError("Unable to load items. Please try again.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }

    }, []);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    // CLOSE IMAGE PREVIEW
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

    // IMAGE URL
    const getImageUrl = (image) => {

        if (!image) return "";

        return image.startsWith("http")
            ? image
            : `http://localhost:5000/${image.replace(/^\/+/, "")}`;
    };

    // CATEGORIES
    const categories = [
        { name: "Bags", icon: "🎒" },
        { name: "Electronics", icon: "📱" },
        { name: "Wallets", icon: "👛" },
        { name: "Keys", icon: "🔑" },
        { name: "Books", icon: "📚" },
        { name: "Accessories", icon: "⌚" }
    ];

    // SEARCH AND FILTER
    const filteredItems = items.filter((item) => {

        const searchText = search.trim().toLowerCase();

        const matchesSearch =
            (item.title || "").toLowerCase().includes(searchText) ||
            (item.description || "").toLowerCase().includes(searchText) ||
            (item.category || "").toLowerCase().includes(searchText) ||
            (item.location || "").toLowerCase().includes(searchText) ||
            (item.contact_name || "").toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "All" ||
            (item.category || "").toLowerCase() ===
            selectedCategory.toLowerCase();

        const matchesType =
            selectedType === "All" ||
            item.type === selectedType;

        return matchesSearch && matchesCategory && matchesType;

    });

    // FORMAT DATE
    const formatDate = (value) => {

        if (!value) return "Date unavailable";

        const date = new Date(value);

        return isNaN(date.getTime())
            ? value
            : date.toLocaleDateString("en-IN");
    };

    // STATISTICS
    const totalCount = items.length;

    const activeCount = items.filter(
        item => item.status === "Active"
    ).length;

    const resolvedCount = items.filter(
        item => item.status === "Resolved"
    ).length;

    const lostCount = items.filter(
        item => item.type === "Lost"
    ).length;

    const foundCount = items.filter(
        item => item.type === "Found"
    ).length;

    // CATEGORY SELECTION
    const handleCategory = (category) => {

        setSelectedCategory(previous =>
            previous === category ? "All" : category
        );
    };

    // CLEAR FILTERS
    const clearFilters = () => {
        setSearch("");
        setSelectedCategory("All");
        setSelectedType("All");
    };

    // OPEN IMAGE PREVIEW
    const openImagePreview = (item) => {

        setSelectedImage({
            src: getImageUrl(item.image_url),
            alt: item.title || "Item image"
        });
    };

    return (

        <div className="home-page">

            {/* WELCOME BANNER */}
            <section className="welcome-banner">

                <div className="welcome-text">

                    <span className="welcome-tag">
                        LOST SOMETHING? FOUND SOMETHING?
                    </span>

                    <h1>
                        Lost Something?
                        <br />
                        <span>We'll Help You Find It</span>
                    </h1>

                    <p>
                        Report, discover and reunite with lost belongings
                        from anywhere.
                    </p>

                    <div className="welcome-buttons">

                        <button
                            className="home-primary-btn"
                            onClick={() => onReport("Lost")}
                        >
                            📍 Report Lost Item
                        </button>

                        <button
                            className="home-secondary-btn"
                            onClick={() => onReport("Found")}
                        >
                            ✓ Report Found Item
                        </button>

                    </div>

                </div>

                <div className="welcome-illustration">
                    🎒
                    <span>📱</span>
                    <span>🔑</span>
                </div>

            </section>

            {/* STATISTICS */}
            <section className="home-panel-card">

                <h3>Community Overview</h3>

                <div className="home-statistics-grid">

                    <div className="stat-row">
                        <span>📋</span>
                        <strong>{totalCount}</strong>
                        <small>Total Posts</small>
                    </div>

                    <div className="stat-row">
                        <span>🟢</span>
                        <strong>{activeCount}</strong>
                        <small>Active Posts</small>
                    </div>

                    <div className="stat-row">
                        <span>✅</span>
                        <strong>{resolvedCount}</strong>
                        <small>Resolved Posts</small>
                    </div>

                    <div className="stat-row">
                        <span>🔴</span>
                        <strong>{lostCount}</strong>
                        <small>Lost Items</small>
                    </div>

                    <div className="stat-row">
                        <span>🔵</span>
                        <strong>{foundCount}</strong>
                        <small>Found Items</small>
                    </div>

                </div>

            </section>

            {/* MAIN CONTENT */}
            <div className="home-content-grid">

                {/* COMMUNITY FEED */}
                <section className="home-feed">

                    <div className="feed-heading">

                        <div>
                            <h2>Recent Posts</h2>

                            <p>
                                Latest lost and found reports from the community.
                            </p>
                        </div>

                        <div className="feed-actions">

                            <span className="post-count">
                                {filteredItems.length} Posts
                            </span>

                            <button
                                type="button"
                                onClick={() => fetchItems(true)}
                                disabled={refreshing}
                            >
                                {refreshing ? "Refreshing..." : "↻ Refresh"}
                            </button>

                        </div>

                    </div>

                    {/* SEARCH */}
                    <div className="feed-search">

                        <span>🔍</span>

                        <input
                            type="text"
                            placeholder="Search items, descriptions, categories or locations..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                            >
                                ×
                            </button>
                        )}

                    </div>

                    {/* TYPE FILTERS */}
                    <div className="feed-filters">

                        {["All", "Lost", "Found"].map((type) => (

                            <button
                                key={type}
                                className={
                                    selectedType === type
                                        ? "filter-active"
                                        : ""
                                }
                                onClick={() => setSelectedType(type)}
                            >
                                {type === "All"
                                    ? "All Posts"
                                    : `${type} Items`}
                            </button>

                        ))}

                    </div>

                    {/* LOADING */}
                    {loading && (
                        <div className="home-message">
                            <h3>Loading posts...</h3>
                            <p>Fetching the latest community reports.</p>
                        </div>
                    )}

                    {/* ERROR */}
                    {!loading && error && (
                        <div className="home-message">

                            <h3>Something went wrong</h3>

                            <p>{error}</p>

                            <button onClick={() => fetchItems()}>
                                Try Again
                            </button>

                        </div>
                    )}

                    {/* NO RESULTS */}
                    {!loading && !error && filteredItems.length === 0 && (

                        <div className="home-message">

                            <h3>
                                {items.length === 0
                                    ? "No items reported yet"
                                    : "No matching posts found"}
                            </h3>

                            <p>
                                {items.length === 0
                                    ? "Be the first to report a lost or found item."
                                    : "Try another search term or clear your filters."}
                            </p>

                            {items.length > 0 && (
                                <button onClick={clearFilters}>
                                    Clear Filters
                                </button>
                            )}

                        </div>

                    )}

                    {/* COMMUNITY POSTS */}
                    {!loading && !error && filteredItems.length > 0 && (

                        <div className="community-posts">

                            {filteredItems.map((item) => (

                                <article
                                    className="community-post"
                                    key={item.item_id}
                                >

                                    {/* REPORTER DETAILS */}
                                    <div className="post-user-row">

                                        <div className="post-avatar">
                                            {(item.contact_name || "U")
                                                .charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div className="post-user-info">

                                            <h4>
                                                {item.contact_name || "Community User"}
                                            </h4>

                                            <p>
                                                {item.location} ·{" "}
                                                {formatDate(item.item_date)}
                                            </p>

                                        </div>

                                        <span
                                            className={
                                                item.type === "Lost"
                                                    ? "post-status lost-status"
                                                    : "post-status found-status"
                                            }
                                        >
                                            {item.type}
                                        </span>

                                    </div>

                                    {/* ITEM PHOTO */}
                                    {item.image_url ? (

                                        <button
                                            type="button"
                                            className="image-preview-trigger"
                                            onClick={() => openImagePreview(item)}
                                            aria-label={`View image of ${item.title}`}
                                        >

                                            <img
                                                src={getImageUrl(item.image_url)}
                                                alt={item.title || "Item image"}
                                                className="community-post-image"
                                            />

                                            <span className="image-view-hint">
                                                Click to enlarge
                                            </span>

                                        </button>

                                    ) : (

                                        <div className="post-image-placeholder">
                                            📦
                                            <span>No image available</span>
                                        </div>

                                    )}

                                    {/* ITEM INFORMATION */}
                                    <div className="post-details">

                                        <div className="post-title-row">

                                            <h3>{item.title}</h3>

                                            <span className={
                                                item.status === "Resolved"
                                                    ? "post-status resolved-status"
                                                    : "post-status active-status"
                                            }>
                                                {item.status || "Active"}
                                            </span>

                                        </div>

                                        <p className="post-description">
                                            {item.description}
                                        </p>

                                        <div className="post-meta">

                                            <span>📂 {item.category}</span>

                                            <span>📍 {item.location}</span>

                                            <span>
                                                📅 {formatDate(item.item_date)}
                                            </span>

                                        </div>

                                        {/* CONTACT DETAILS */}
                                        <div className="post-contact">

                                            <strong>Contact Reporter</strong>

                                            <p>
                                                👤 {item.contact_name || "Community User"}
                                            </p>

                                            <p>
                                                ✉️ {item.contact_email || "Email unavailable"}
                                            </p>

                                        </div>

                                    </div>

                                </article>

                            ))}

                        </div>

                    )}

                </section>

                {/* RIGHT SIDEBAR */}
                <aside className="home-right-panel">

                    {/* CATEGORIES */}
                    <div className="home-panel-card">

                        <h3>Categories</h3>

                        <div className="home-category-grid">

                            {categories.map((category) => (

                                <button
                                    key={category.name}
                                    className={
                                        selectedCategory === category.name
                                            ? "home-category selected-home-category"
                                            : "home-category"
                                    }
                                    onClick={() => handleCategory(category.name)}
                                >

                                    <span>{category.icon}</span>

                                    <small>{category.name}</small>

                                </button>

                            ))}

                        </div>

                        <button
                            className="view-categories-btn"
                            onClick={() => setSelectedCategory("All")}
                        >
                            View All Categories →
                        </button>

                    </div>

                    {/* QUICK STATISTICS */}
                    <div className="home-panel-card stats-card">

                        <h3>Quick Statistics</h3>

                        <div className="stat-row">
                            <span>📋</span>
                            <strong>{totalCount}</strong>
                            <small>Total Posts</small>
                        </div>

                        <div className="stat-row">
                            <span>🟢</span>
                            <strong>{foundCount}</strong>
                            <small>Found Items</small>
                        </div>

                        <div className="stat-row">
                            <span>🔴</span>
                            <strong>{lostCount}</strong>
                            <small>Lost Items</small>
                        </div>

                    </div>

                    {/* COMMUNITY MESSAGE */}
                    <div className="home-panel-card help-card">

                        <span>🤝</span>

                        <h3>Help Your Community</h3>

                        <p>
                            Every small effort can help someone
                            reconnect with their belongings.
                        </p>

                    </div>

                </aside>

            </div>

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

export default Home;
