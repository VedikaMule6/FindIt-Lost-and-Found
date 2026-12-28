
import React, { useState } from "react";

function Register({ onRegister, onLogin }) {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();

        setLoading(true);

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {
                alert(data.message || "Registration successful!");

                setName("");
                setEmail("");
                setPassword("");

                // Navigate to Login page
                if (onRegister) {
                    onRegister();
                }

            } else {
                alert(data.message || "Registration failed!");
            }

        } catch (error) {
            console.log("Registration Error:", error);
            alert("Unable to connect to server. Please check backend.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">

            <div className="auth-card">

                <div className="auth-heading">
                    <h1>Create Account</h1>
                    <p>Join FindIt and help reunite people with their belongings.</p>
                </div>

                <form onSubmit={handleRegister}>

                    <label>Full Name</label>
                    <input
                        type="text"
                        placeholder="Enter your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />

                    <label>Email Address</label>
                    <input
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <label>Password</label>
                    <input
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength="6"
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Register"}
                    </button>

                </form>

                <div className="auth-footer">
                    Already have an account?{" "}
                    <span
                        onClick={onLogin}
                        style={{
                            color: "#315ee7",
                            fontWeight: "700",
                            cursor: "pointer"
                        }}
                    >
                        Login
                    </span>
                </div>

            </div>

        </div>
    );
}

export default Register;
