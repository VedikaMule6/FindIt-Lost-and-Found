
import React, { useEffect, useState } from "react";

function Navbar({ user, onSearch, onNavigate, onLogout }) {

    const [searchText, setSearchText] = useState("");
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(false);

    // PROFILE DROPDOWN
    const [showProfileMenu, setShowProfileMenu] = useState(false);

    // FETCH NOTIFICATIONS
    const fetchNotifications = async () => {

        if (!user?.user_id) return;

        try {
            setLoadingNotifications(true);

            const response = await fetch(
                `http://localhost:5000/api/notifications/${user.user_id}`
            );

            if (!response.ok) {
                throw new Error("Unable to fetch notifications");
            }

            const data = await response.json();
            setNotifications(Array.isArray(data) ? data : []);

        } catch (error) {
            console.error("Notification error:", error);
        } finally {
            setLoadingNotifications(false);
        }
    };

    // LOAD AND REFRESH NOTIFICATIONS
    useEffect(() => {

        if (!user?.user_id) return;

        fetchNotifications();

        const interval = setInterval(fetchNotifications, 15000);

        return () => clearInterval(interval);

    }, [user?.user_id]);

    // UNREAD COUNT
    const unreadCount = notifications.filter(
        notification =>
            !notification.is_read || notification.is_read === 0
    ).length;

    // SEARCH
    const handleSubmit = (e) => {

        e.preventDefault();

        if (searchText.trim()) {
            onSearch(searchText.trim());
        }
    };

    // MARK NOTIFICATION AS READ
    const markAsRead = async (notificationId) => {

        try {
            const response = await fetch(
                `http://localhost:5000/api/notifications/${notificationId}/read`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        user_id: user.user_id
                    })
                }
            );

            if (!response.ok) {
                throw new Error("Unable to mark notification as read");
            }

            setNotifications(previous =>
                previous.map(notification =>
                    notification.notification_id === notificationId
                        ? { ...notification, is_read: 1 }
                        : notification
                )
            );

        } catch (error) {
            console.error("Mark as read error:", error);
        }
    };

    // NOTIFICATION CLICK
    const handleNotificationClick = async (notification) => {

        if (!notification.is_read || notification.is_read === 0) {
            await markAsRead(notification.notification_id);
        }

        setShowNotifications(false);

        if (notification.type === "New Claim") {
            onNavigate("My Claims");
        } else if (
            notification.type === "Accepted" ||
            notification.type === "Rejected"
        ) {
            onNavigate("My Submitted Claims");
        }
    };

    // FORMAT DATE
    const formatDate = (dateValue) => {

        if (!dateValue) return "";

        const date = new Date(dateValue);

        if (isNaN(date.getTime())) return "";

        return date.toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    // TOGGLE PROFILE DROPDOWN
    const toggleProfileMenu = () => {
        setShowProfileMenu(previous => !previous);
        setShowNotifications(false);
    };

    // LOGOUT
    const handleLogoutClick = () => {
        setShowProfileMenu(false);
        onLogout();
    };

    return (
        <header className="top-navbar">

            {/* SEARCH */}
            <form
                className="navbar-search"
                onSubmit={handleSubmit}
            >
                <span>🔍</span>

                <input
                    type="text"
                    placeholder="Search for items, categories or location..."
                    value={searchText}
                    onChange={e => setSearchText(e.target.value)}
                />
            </form>

            <div className="navbar-user">

                {/* NOTIFICATION SECTION */}
                <div className="notification-wrapper">

                    <button
                        type="button"
                        className="notification-icon"
                        onClick={() => {
                            setShowNotifications(previous => !previous);
                            setShowProfileMenu(false);
                        }}
                        aria-label="Notifications"
                    >
                        🔔

                        {unreadCount > 0 && (
                            <span className="notification-badge">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}
                    </button>

                    {showNotifications && (
                        <div className="notification-dropdown">

                            <div className="notification-header">
                                <h3>Notifications</h3>
                                <span>{unreadCount} unread</span>
                            </div>

                            <div className="notification-list">

                                {loadingNotifications &&
                                    notifications.length === 0 && (
                                        <p className="notification-empty">
                                            Loading notifications...
                                        </p>
                                    )}

                                {!loadingNotifications &&
                                    notifications.length === 0 && (
                                        <p className="notification-empty">
                                            No notifications yet.
                                        </p>
                                    )}

                                {notifications.map(notification => (

                                    <div
                                        key={notification.notification_id}
                                        className={`notification-item ${
                                            !notification.is_read ||
                                            notification.is_read === 0
                                                ? "unread-notification"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            handleNotificationClick(notification)
                                        }
                                    >

                                        <div className="notification-message">
                                            <p>{notification.message}</p>

                                            <small>
                                                {formatDate(notification.created_at)}
                                            </small>
                                        </div>

                                        {(
                                            !notification.is_read ||
                                            notification.is_read === 0
                                        ) && (
                                            <span className="unread-dot"></span>
                                        )}

                                    </div>

                                ))}

                            </div>
                        </div>
                    )}

                </div>

                {/* PROFILE DROPDOWN SECTION */}
                <div className="profile-menu-wrapper">

                    <button
                        type="button"
                        className="profile-menu-trigger"
                        onClick={toggleProfileMenu}
                        aria-expanded={showProfileMenu}
                    >

                        <div className="user-avatar">
                            {user?.name
                                ? user.name.charAt(0).toUpperCase()
                                : "U"}
                        </div>

                        <span className="navbar-username">
                            {user?.name || "User"}
                        </span>

                        <span className="profile-arrow">
                            {showProfileMenu ? "⌃" : "⌄"}
                        </span>

                    </button>

                    {/* PROFILE DROPDOWN */}
                    {showProfileMenu && (
                        <div className="profile-dropdown">

                            <div className="profile-dropdown-header">

                                <div className="profile-dropdown-avatar">
                                    {user?.name
                                        ? user.name.charAt(0).toUpperCase()
                                        : "U"}
                                </div>

                                <div className="profile-dropdown-info">

                                    <h3>
                                        {user?.name || "User"}
                                    </h3>

                                    <p>
                                        {user?.email || "Email not available"}
                                    </p>

                                </div>

                            </div>

                            <div className="profile-dropdown-divider"></div>

                            <div className="profile-details">

                                <div className="profile-detail-item">
                                    <span>Full Name</span>
                                    <strong>{user?.name || "Not available"}</strong>
                                </div>

                                <div className="profile-detail-item">
                                    <span>Email Address</span>
                                    <strong>{user?.email || "Not available"}</strong>
                                </div>

                            </div>

                            <div className="profile-dropdown-divider"></div>

                            <button
                                type="button"
                                className="profile-view-button"
                                onClick={() => {
                                    setShowProfileMenu(false);
                                    onNavigate("Profile");
                                }}
                            >
                                <span>👤</span>
                                View Profile
                            </button>

                            <button
                                type="button"
                                className="profile-logout-button"
                                onClick={handleLogoutClick}
                            >
                                <span>↪</span>
                                Logout
                            </button>

                        </div>
                    )}

                </div>

            </div>

        </header>
    );
}

export default Navbar;
