
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import "./register.css";

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password.length > 72) {
      setMessage("Password cannot exceed 72 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Password confirmation does not match.");
      return;
    }

    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      if (!apiUrl) {
        throw new Error("API URL is not configured.");
      }

      const response = await fetch(`${apiUrl}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        const errorMessage = Array.isArray(result.message)
          ? result.message.join(" ")
          : result.message || "Registration failed.";

        setMessage(errorMessage);
        return;
      }

      setMessage(
        "Account created successfully! Redirecting to login..."
      );

      setFullName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        router.push("/login");
      }, 1500);

    } catch (error) {
      console.error("Register error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-visual">
        <div className="register-visual-overlay">
          <Link href="/" className="register-logo">
            STUDIO
          </Link>

          <div className="register-visual-text">
            <span>YOUR EVERYDAY STYLE</span>
            <h1>
              Make room
              <br />
              for simplicity.
            </h1>
            <p>
              Build your everyday wardrobe with timeless
              essentials and effortless style.
            </p>
          </div>

          <span className="register-visual-caption">
            STUDIO COLLECTION
          </span>
        </div>
      </section>

      <section className="register-form-section">
        <div className="register-form-container">
          <Link href="/" className="register-mobile-logo">
            STUDIO
          </Link>

          <div className="register-heading">
            <span>JOIN OUR COMMUNITY</span>
            <h2>Create Account</h2>
            <p>
              Create your account to enjoy a better shopping experience.
            </p>
          </div>

          <form onSubmit={handleRegister} className="register-form">
            <div className="register-field">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="register-field">
              <label htmlFor="registerEmail">Email Address</label>
              <input
                id="registerEmail"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={255}
                required
              />
            </div>

            <div className="register-field">
              <label htmlFor="registerPassword">Password</label>

              <div className="register-password-wrapper">
                <input
                  id="registerPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  className="register-show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <span className="register-field-hint">
                Use 8–72 characters.
              </span>
            </div>

            <div className="register-field">
              <label htmlFor="confirmPassword">
                Confirm Password
              </label>

              <div className="register-password-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  minLength={8}
                  maxLength={72}
                  required
                />

                <button
                  type="button"
                  className="register-show-password"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {message && (
              <p className="register-message" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="register-submit"
              disabled={isLoading}
            >
              {isLoading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="register-login-text">
            Already have an account?{" "}
            <Link href="/login">Sign in</Link>
          </p>

          <Link href="/shop" className="register-back-shop">
            ← Continue shopping
          </Link>

          <p className="register-footer">
            © 2026 STUDIO. All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}
