
import React, { useEffect, useState } from "react";

function MyPosts({ user }) {
    const [items, setItems] = useState([]);
    const [filter, setFilter] = useState("All");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchMyPosts();
    }, []);

    const fetchMyPosts = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/items");

            if (!response.ok) {
                throw new Error("Unable to fetch posts");
            }

            const data = await response.json();
            const allItems = Array.isArray(data) ? data : data.items || [];

            const myItems = allItems.filter(
                (item) => Number(item.user_id) === Number(user?.user_id)
            );

            setItems(myItems);
        } catch (err) {
            setError("Unable to load your posts. Please check the backend.");
        } finally {
            setLoading(false);
        }
    };

    const filteredItems = items.filter((item) => {
        return filter === "All" || item.type === filter;
    });

    const getImageUrl = (image) => {
        if (!image) return "";

        return image.startsWith("http")
            ? image
            : `http://localhost:5000/${image.replace(/^\/+/, "")}`;
    };

    return (
        <div style={{ padding: "25px", color: "#172033" }}>

            <h2>My Posts</h2>

            <p style={{ color: "#718096", margin: "8px 0 25px" }}>
                Manage and view the items you have reported.
            </p>

            <div style={{
                display: "flex",
                gap: "12px",
                marginBottom: "25px"
            }}>
                {["All", "Lost", "Found"].map((type) => (
                    <button
                        key={type}
                        onClick={() => setFilter(type)}
                        style={{
                            padding: "10px 20px",
                            border: "1px solid #2563eb",
                            borderRadius: "7px",
                            background: filter === type ? "#2563eb" : "white",
                            color: filter === type ? "white" : "#2563eb",
                            cursor: "pointer"
                        }}
                    >
                        {type}
                    </button>
                ))}
            </div>

            {loading && <p>Loading your posts...</p>}

            {error && <p style={{ color: "red" }}>{error}</p>}

            {!loading && !error && (
                <>
                    <h3 style={{ marginBottom: "18px" }}>
                        Total Posts: {filteredItems.length}
                    </h3>

                    {filteredItems.length === 0 ? (
                        <p>You haven't created any posts in this category yet.</p>
                    ) : (
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                            gap: "20px"
                        }}>
                            {filteredItems.map((item) => (
                                <div
                                    key={item.item_id}
                                    style={{
                                        background: "white",
                                        padding: "15px",
                                        borderRadius: "10px",
                                        border: "1px solid #e5eaf2",
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
                                    }}
                                >
                                    {item.image_url && (
                                        <img
                                            src={getImageUrl(item.image_url)}
                                            alt={item.title}
                                            style={{
                                                width: "100%",
                                                height: "170px",
                                                objectFit: "cover",
                                                borderRadius: "7px",
                                                marginBottom: "12px"
                                            }}
                                        />
                                    )}

                                    <span style={{
                                        color: item.type === "Lost" ? "#dc513b" : "#16845b",
                                        fontWeight: "600",
                                        fontSize: "13px"
                                    }}>
                                        {item.type}
                                    </span>

                                    <h3 style={{ margin: "10px 0" }}>
                                        {item.title}
                                    </h3>

                                    <p style={{ color: "#718096", fontSize: "13px" }}>
                                        {item.description}
                                    </p>

                                    <p style={{ marginTop: "12px", fontSize: "13px" }}>
                                        <strong>Category:</strong> {item.category}
                                    </p>

                                    <p style={{ marginTop: "7px", fontSize: "13px" }}>
                                        <strong>Location:</strong> {item.location}
                                    </p>

                                    <p style={{ marginTop: "7px", fontSize: "13px" }}>
                                        <strong>Date:</strong> {item.item_date || "Not specified"}
                                    </p>

                                    <p style={{ marginTop: "7px", fontSize: "13px" }}>
                                        <strong>Status:</strong> {item.status || "Active"}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default MyPosts;
