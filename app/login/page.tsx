
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "./login.css";
import { decodeAccessToken } from "../lib/auth";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
// Memeriksa apakah pengguna masih memiliki sesi login
useEffect(() => {
  const token = sessionStorage.getItem("accessToken");
  const userData = sessionStorage.getItem("authUser");

  if (!token || !userData) {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    setIsCheckingSession(false);
    return;
  }

  try {
    const payload = decodeAccessToken(token) as
      | { exp?: number; role?: string }
      | null;

    const user = JSON.parse(userData);

    // Memeriksa token dan waktu kedaluwarsa
    if (
      !payload ||
      typeof payload.exp !== "number" ||
      payload.exp * 1000 <= Date.now()
    ) {
      throw new Error("Session expired.");
    }

    const role = String(user.role || payload.role || "").toUpperCase();

    if (role === "ADMIN") {
      router.replace("/admin");
      return;
    }

    if (role === "CUSTOMER") {
      router.replace("/shop");
      return;
    }

    throw new Error("Invalid user role.");
  } catch {
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("authUser");
    setIsCheckingSession(false);
  }
}, [router]);
  
const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  setMessage("");

  if (!email.trim() || !password) {
    setMessage("Please enter your email and password.");
    return;
  }

  setIsLoading(true);

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!apiUrl) {
      throw new Error("API URL is not configured.");
    }

    // Mengirim email dan password ke backend
    const response = await fetch(`${apiUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
      }),
    });

    const result = await response.json();

    // Memeriksa respons backend
    if (!response.ok) {
      const errorMessage = Array.isArray(result.message)
        ? result.message.join(" ")
        : result.message || "Login failed.";

      setMessage(errorMessage);
      return;
    }

    // Mengambil token
    if (!result.accessToken) {
      setMessage("Access token was not returned by the server.");
      return;
    }

    // Membaca informasi role dari JWT
    const payload = decodeAccessToken(result.accessToken);

    if (!payload) {
      setMessage("Invalid access token.");
      return;
    }

    // Menyiapkan informasi pengguna untuk frontend
    const user = {
      id: Number(payload.sub),
      name: payload.name || payload.email,
      email: payload.email,
      role: payload.role,
    };

    // Menyimpan sesi sementara
    sessionStorage.setItem("accessToken", result.accessToken);
    sessionStorage.setItem("authUser", JSON.stringify(user));

    setMessage("Login successful! Redirecting...");
    setPassword("");

    // Mengarahkan berdasarkan role
    window.setTimeout(() => {
      if (user.role === "ADMIN") {
        router.replace("/admin");
      } else {
        router.replace("/shop");
      }
    }, 1000);

  } catch (error) {
    console.error("Login error:", error);

    setMessage(
      error instanceof Error
        ? error.message
        : "Unable to connect to the server."
    );

  } finally {
    setIsLoading(false);
  }
};

if (isCheckingSession) {
  return (
    <main className="login-page">
      <section className="login-form-section">
        <div className="login-form-container">
          <p>Checking your session...</p>
        </div>
      </section>
    </main>
  );
}
  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-visual-overlay">
          <Link href="/" className="login-logo">
            STUDIO
          </Link>

          <div className="login-visual-text">
            <span>EVERYDAY ESSENTIALS</span>
            <h1>
              Simple pieces.
              <br />
              Timeless style.
            </h1>
            <p>
              Discover comfort in simplicity and find pieces
              that feel like you.
            </p>
          </div>

          <span className="login-visual-caption">
            STUDIO COLLECTION
          </span>
        </div>
      </section>

      <section className="login-form-section">
        <div className="login-form-container">
          <Link href="/" className="login-mobile-logo">
            STUDIO
          </Link>

          <div className="login-heading">
            <span>WELCOME BACK</span>
            <h2>Sign In</h2>
            <p>
              Welcome back! Please enter your details.
            </p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <div className="login-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="password">Password</label>

              <div className="login-password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />

                <button
                  type="button"
                  className="login-show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {message && (
              <p className="login-message" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={isLoading}
            >
              {isLoading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="login-register-text">
            Don&apos;t have an account?{" "}
            <Link href="/register">Create an account</Link>
          </p>

          <Link href="/shop" className="login-back-shop">
            ← Continue shopping
          </Link>

          <p className="login-footer">
            © 2026 STUDIO. All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}
