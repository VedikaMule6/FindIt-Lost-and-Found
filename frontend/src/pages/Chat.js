
import React, { useEffect, useState } from "react";

function Chat({ user, conversationId, onBack }) {

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    // FETCH MESSAGES
    const fetchMessages = async () => {
        try {
            const response = await fetch(
                `http://localhost:5000/api/chat/${conversationId}/messages?user_id=${user.user_id}`
            );

            const data = await response.json();

            if (response.ok) {
                setMessages(data);
            } else {
                console.error(data.message);
            }

        } catch (error) {
            console.error("Fetch messages error:", error);
        } finally {
            setLoading(false);
        }
    };

    // AUTOMATIC MESSAGE REFRESH
    useEffect(() => {

        fetchMessages();

        const interval = setInterval(() => {
            fetchMessages();
        }, 3000);

        return () => clearInterval(interval);

    }, [conversationId]);

    // SEND MESSAGE
    const sendMessage = async (e) => {
        e.preventDefault();

        if (!message.trim()) return;

        try {
            const response = await fetch(
                `http://localhost:5000/api/chat/${conversationId}/messages`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        sender_id: user.user_id,
                        message: message
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                setMessage("");
                fetchMessages();
            } else {
                alert(data.message);
            }

        } catch (error) {
            console.error("Send message error:", error);
            alert("Unable to send message");
        }
    };

    return (
        <div className="chat-screen">

            <div className="chat-header">

                <button onClick={onBack}>
                    ← Back
                </button>

                <h2>FindIt Connect</h2>

            </div>

            <div className="chat-messages">

                {loading ? (
                    <p>Loading messages...</p>
                ) : messages.length === 0 ? (
                    <p className="empty-chat">
                        No messages yet. Start a conversation!
                    </p>
                ) : (

                    messages.map((msg) => (

                        <div
                            key={msg.message_id}
                            className={
                                Number(msg.sender_id) === Number(user.user_id)
                                    ? "message-row sent"
                                    : "message-row received"
                            }
                        >

                            <div className="message-bubble">

                                <p>{msg.message}</p>

                                <small>
                                    {msg.sender_name}
                                </small>

                            </div>

                        </div>

                    ))

                )}

            </div>

            <form
                className="chat-input-area"
                onSubmit={sendMessage}
            >

                <input
                    type="text"
                    placeholder="Type your message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                />

                <button type="submit">
                    Send
                </button>

            </form>

        </div>
    );
}

export default Chat;
