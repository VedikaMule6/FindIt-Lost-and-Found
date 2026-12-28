
import React, { useEffect, useState } from "react";

function Sidebar({ activePage, onNavigate, onLogout, user }) {

    const [hasUnread, setHasUnread] = useState(false);

    // CHECK UNREAD MESSAGES
    useEffect(() => {

        if (!user || !user.user_id) {
            setHasUnread(false);
            return;
        }

        let isMounted = true;

        const fetchUnreadMessages = async () => {

            try {
                const response = await fetch(
                    `http://localhost:5000/api/chat/conversations/${user.user_id}`
                );

                const data = await response.json();

                if (response.ok && Array.isArray(data) && isMounted) {

                    const unread = data.some(
                        chat => Number(chat.unread_count) > 0
                    );

                    setHasUnread(unread);
                }

            } catch (error) {
                console.error("Unread message error:", error);
            }
        };

        fetchUnreadMessages();

        const interval = setInterval(fetchUnreadMessages, 3000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };

    }, [user]);

    const menuItems = [
        { name: "Home", icon: "🏠" },
        { name: "Explore", icon: "🔍" },
        { name: "Create Post", icon: "➕" },
        { name: "My Posts", icon: "📋" },
        { name: "My Claims", icon: "📨" },
        { name: "My Submitted Claims", icon: "📩" },
        { name: "Chats", icon: "💬" },
        { name: "Profile", icon: "👤" }
    ];

    return (
        <aside className="sidebar">

            <div className="sidebar-logo">
                <span>📍</span> FindIt.
            </div>

            <nav className="sidebar-menu">

                {menuItems.map((item) => (

                    <button
                        key={item.name}
                        className={`sidebar-link ${
                            activePage === item.name ||
                            (item.name === "Chats" && activePage === "Chat")
                                ? "active"
                                : ""
                        }`}
                        onClick={() => onNavigate(item.name)}
                    >

                        <span className="sidebar-menu-icon">

                            {item.icon}

                            {item.name === "Chats" && hasUnread && (
                                <span className="chat-notification-dot"></span>
                            )}

                        </span>

                        {item.name}

                    </button>

                ))}

            </nav>

            <div className="sidebar-bottom">

                <div className="community-icon">❔</div>

                <h4>Lost & Found</h4>
                <p>Community</p>

                <button
                    className="logout-btn"
                    onClick={onLogout}
                >
                    ↪ Logout
                </button>

            </div>

        </aside>
    );
}

export default Sidebar;
