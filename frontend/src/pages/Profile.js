
import React, { useEffect, useState } from "react";

function Profile({ user }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMyItems();
    }, [user]);

    const fetchMyItems = async () => {
        try {
            const response = await fetch("http://localhost:5000/api/items");

            if (!response.ok) {
                throw new Error("Unable to fetch items");
            }

            const data = await response.json();
            const allItems = Array.isArray(data) ? data : data.items || [];

            const myItems = allItems.filter(
                (item) => Number(item.user_id) === Number(user?.user_id)
            );

            setItems(myItems);
        } catch (error) {
            console.error("Profile items error:", error);
        } finally {
            setLoading(false);
        }
    };

    const lostCount = items.filter(
        (item) => item.type === "Lost"
    ).length;

    const foundCount = items.filter(
        (item) => item.type === "Found"
    ).length;

    const initial = user?.name
        ? user.name.charAt(0).toUpperCase()
        : "U";

    return (
        <div style={{ padding: "25px", color: "#172033" }}>

            <h2>My Profile</h2>

            <p style={{
                color: "#718096",
                marginTop: "8px",
                marginBottom: "25px"
            }}>
                View your account information and activity.
            </p>

            {/* Profile Information */}
            <div style={{
                background: "white",
                padding: "30px",
                borderRadius: "12px",
                border: "1px solid #e5eaf2",
                display: "flex",
                alignItems: "center",
                gap: "20px",
                flexWrap: "wrap",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)"
            }}>

                <div style={{
                    width: "85px",
                    height: "85px",
                    borderRadius: "50%",
                    background: "#2563eb",
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "35px",
                    fontWeight: "bold"
                }}>
                    {initial}
                </div>

                <div>
                    <h2>{user?.name || "User"}</h2>

                    <p style={{
                        color: "#718096",
                        marginTop: "7px"
                    }}>
                        {user?.email || "Email not available"}
                    </p>

                    <span style={{
                        display: "inline-block",
                        marginTop: "10px",
                        padding: "5px 12px",
                        background: "#e8f0ff",
                        color: "#2563eb",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: "600"
                    }}>
                        FindIt Member
                    </span>
                </div>

            </div>

            {/* Account Details */}
            <div style={{
                background: "white",
                padding: "25px",
                borderRadius: "12px",
                border: "1px solid #e5eaf2",
                marginTop: "20px"
            }}>

                <h3 style={{ marginBottom: "20px" }}>
                    Account Information
                </h3>

                <p style={{ marginBottom: "15px" }}>
                    <strong>Full Name:</strong>{" "}
                    {user?.name || "Not available"}
                </p>

                <p style={{ marginBottom: "15px" }}>
                    <strong>Email Address:</strong>{" "}
                    {user?.email || "Not available"}
                </p>

                <p>
                    <strong>User ID:</strong>{" "}
                    {user?.user_id || "Not available"}
                </p>

            </div>

            {/* Activity Statistics */}
            <h3 style={{ marginTop: "25px", marginBottom: "15px" }}>
                My Activity
            </h3>

            {loading ? (
                <p>Loading your activity...</p>
            ) : (

                <div style={{
                    display: "grid",
                    gridTemplateColumns:
                        "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "15px"
                }}>

                    <div style={{
                        background: "white",
                        padding: "22px",
                        borderRadius: "10px",
                        border: "1px solid #e5eaf2"
                    }}>
                        <h2 style={{ color: "#2563eb" }}>
                            {items.length}
                        </h2>
                        <p style={{ color: "#718096", marginTop: "7px" }}>
                            Total Posts
                        </p>
                    </div>

                    <div style={{
                        background: "white",
                        padding: "22px",
                        borderRadius: "10px",
                        border: "1px solid #e5eaf2"
                    }}>
                        <h2 style={{ color: "#dc513b" }}>
                            {lostCount}
                        </h2>
                        <p style={{ color: "#718096", marginTop: "7px" }}>
                            Lost Items
                        </p>
                    </div>

                    <div style={{
                        background: "white",
                        padding: "22px",
                        borderRadius: "10px",
                        border: "1px solid #e5eaf2"
                    }}>
                        <h2 style={{ color: "#16845b" }}>
                            {foundCount}
                        </h2>
                        <p style={{ color: "#718096", marginTop: "7px" }}>
                            Found Items
                        </p>
                    </div>

                </div>

            )}

        </div>
    );
}

export default Profile;
 