
import React, { useState } from "react";

function Login({ onLogin, onRegister }) {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {

        e.preventDefault();

        if (!email || !password) {
            alert("Please enter email and password");
            return;
        }

        setLoading(true);

        try {

            const response = await fetch(
                "http://localhost:5000/api/auth/login",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        email,
                        password
                    })
                }
            );

            const data = await response.json();

            if (response.ok) {

                alert("Welcome " + data.user.name);

                // Send user details to App.js
                onLogin(data.user);

            } else {

                alert(data.message || "Invalid email or password");

            }

        } catch (error) {

            console.error("Login Error:", error);

            alert("Unable to connect to server. Please check backend.");

        } finally {

            setLoading(false);

        }

    };

    return (

        <div className="auth-page">

            <div className="auth-card">

                <div className="auth-heading">

                    <h1>Welcome Back!</h1>

                    <p>Login to continue to FindIt</p>

                </div>

                <form onSubmit={handleLogin}>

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
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>

                <div className="auth-footer">

                    <p>
                        Don't have an account?{" "}

                        <button
                            type="button"
                            onClick={onRegister}
                            style={{
                                background: "none",
                                border: "none",
                                color: "#315ee7",
                                fontWeight: "600",
                                cursor: "pointer"
                            }}
                        >
                            Register
                        </button>

                    </p>

                    <p>FindIt – Lost & Found Platform</p>

                </div>

            </div>

        </div>

    );

}

export default Login;
