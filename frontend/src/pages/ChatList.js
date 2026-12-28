
import React, { useEffect, useState } from "react";

function ChatList({ user, onOpenChat }) {

    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);

    // FETCH USER CONVERSATIONS
    const fetchChats = async () => {

        try {
            const response = await fetch(
                `http://localhost:5000/api/chat/conversations/${user.user_id}`
            );

            const data = await response.json();

            if (response.ok) {
                setChats(data);
            } else {
                console.error(data.message);
            }

        } catch (error) {
            console.error("Error fetching chats:", error);

        } finally {
            setLoading(false);
        }
    };

    // LOAD CHATS
    useEffect(() => {

        if (user && user.user_id) {
            fetchChats();
        }

    }, [user]);

    // OPEN SELECTED CHAT
    const openChat = (conversationId) => {
        onOpenChat(conversationId);
    };

    if (!user) {
        return <h3>Please login to view your chats.</h3>;
    }

    return (
        <div className="chat-list-container">

            <h2>FindIt Connect</h2>

            <p>Your conversations</p>

            {loading ? (

                <p>Loading conversations...</p>

            ) : chats.length === 0 ? (

                <p>No conversations available yet.</p>

            ) : (

                chats.map((chat) => (

                    <div
                        key={chat.conversation_id}
                        className="chat-list-card"
                        onClick={() => openChat(chat.conversation_id)}
                    >

                        <div className="chat-user-info">

                            <h3>{chat.other_user_name}</h3>

                            <p>{chat.item_title}</p>

                            <p>
                                {chat.last_message || "Start a conversation"}
                            </p>

                        </div>

                        {Number(chat.unread_count) > 0 && (

                            <span className="unread-count">
                                {chat.unread_count}
                            </span>

                        )}

                    </div>

                ))

            )}

        </div>
    );
}

export default ChatList;
