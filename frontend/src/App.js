
import React, { useState } from "react";
import "./App.css";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CreatePost from "./pages/CreatePost";
import Explore from "./pages/Explore";
import MyPosts from "./pages/MyPosts";
import Profile from "./pages/Profile";
import MyClaims from "./pages/MyClaims";
import MySubmittedClaims from "./pages/MySubmittedClaims";
import ChatList from "./pages/ChatList";
import Chat from "./pages/Chat";

function App() {

    // USER INFORMATION
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user")) || null;
        } catch {
            return null;
        }
    });

    // CURRENT PAGE
    const [currentPage, setCurrentPage] = useState(
        () => localStorage.getItem("user") ? "Home" : "Login"
    );

    // SELECTED CONVERSATION
    const [selectedConversationId, setSelectedConversationId] = useState(null);

    // REPORT TYPE
    const [reportType, setReportType] = useState("Lost");

    // NAVBAR SEARCH
    const [searchQuery, setSearchQuery] = useState("");

    // LOGIN
    const handleLogin = (userData) => {
        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
        setCurrentPage("Home");
    };

    // REGISTER
    const handleRegister = () => {
        setCurrentPage("Login");
    };

    // LOGOUT
    const handleLogout = () => {
        localStorage.removeItem("user");
        setUser(null);
        setCurrentPage("Login");
        setSearchQuery("");
        setSelectedConversationId(null);
    };

    // CREATE POST
    const handleReport = (type = "Lost") => {
        setReportType(type);
        setCurrentPage("Create Post");
    };

    // NAVBAR SEARCH
    const handleNavbarSearch = (query) => {
        setSearchQuery(query);
        setCurrentPage("Explore");
    };

    // OPEN CHAT
    const handleOpenChat = (conversationId) => {
        setSelectedConversationId(conversationId);
        setCurrentPage("Chat");
    };

    // PAGE NAVIGATION
    const renderPage = () => {

        switch (currentPage) {

            case "Home":
                return (
                    <Home
                        user={user}
                        onReport={handleReport}
                    />
                );

            case "Explore":
                return (
                    <Explore
                        user={user}
                        searchQuery={searchQuery}
                    />
                );

            case "Create Post":
                return (
                    <CreatePost
                        user={user}
                        initialType={reportType}
                        onBack={() => setCurrentPage("Home")}
                    />
                );

            case "My Posts":
                return <MyPosts user={user} />;

            case "My Claims":
                return <MyClaims user={user} />;

            case "My Submitted Claims":
                return <MySubmittedClaims user={user} />;

            case "Profile":
                return <Profile user={user} />;

            case "Chats":
                return (
                    <ChatList
                        user={user}
                        onOpenChat={handleOpenChat}
                    />
                );

            case "Chat":
                return (
                    <Chat
                        user={user}
                        conversationId={selectedConversationId}
                        onBack={() => setCurrentPage("Chats")}
                    />
                );

            default:
                return (
                    <Home
                        user={user}
                        onReport={handleReport}
                    />
                );
        }
    };

    // LOGIN AND REGISTER
    if (!user) {
        return (
            <div className="App">

                {currentPage === "Register" ? (

                    <Register
                        onRegister={handleRegister}
                        onLogin={() => setCurrentPage("Login")}
                    />

                ) : (

                    <Login
                        onLogin={handleLogin}
                        onRegister={() => setCurrentPage("Register")}
                    />

                )}

            </div>
        );
    }

    // MAIN WEBSITE
    return (
        <div className="dashboard-layout">

            <Sidebar
                activePage={currentPage}
                onNavigate={setCurrentPage}
                onLogout={handleLogout}
                user={user}
            />

            <main className="dashboard-main">

                <Navbar
                    user={user}
                    onSearch={handleNavbarSearch}
                    onNavigate={setCurrentPage}
                    onLogout={handleLogout}
                />

                <div className="dashboard-content">
                    {renderPage()}
                </div>

            </main>

        </div>
    );
}

export default App;
