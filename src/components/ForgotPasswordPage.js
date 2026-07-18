import { useState } from "react";
import { authApi } from "../api/api";
import "./LoginPage.css";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("resident");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleForgotPassword = async (event) => {
    event.preventDefault();

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      alert("Please enter your email.");
      return;
    }

    setIsSubmitting(true);

    try {
      await authApi.forgotPassword({
        email: cleanEmail,
        role: role,
      });

      alert(
        "Password reset link has been sent. Please check your email or laravel.log."
      );

      window.location.href = "/login";
    } catch (error) {
      console.error("Forgot password failed:", error);
      alert(error.message || "Password reset link could not be sent.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-brand">
        <a href="/" className="brand-logo">
          <i className="fa-solid fa-building-user"></i>
          Baitly | بيتٌ لي
        </a>

        <h1>Reset Password</h1>

        <p>
          Enter your registered email and we will send you a secure password
          reset link.
        </p>

        <div className="brand-features">
          <div>
            <i className="fa-solid fa-shield-halved"></i>
            <span>Secure account access</span>
          </div>

          <div>
            <i className="fa-solid fa-key"></i>
            <span>Reset your password safely</span>
          </div>

          <div>
            <i className="fa-solid fa-user-check"></i>
            <span>Continue managing your bookings</span>
          </div>
        </div>
      </div>

      <div className="login-container">
        <div className="login-card">
          <div className="login-page-header">
            <h2>Forgot Password</h2>
            <p>Receive a reset link for your Baitly account</p>
          </div>

          <form id="forgotPasswordForm" onSubmit={handleForgotPassword}>
            <div className="form-group">
              <label htmlFor="email">Account Email</label>

              <div className="input-box">
                <i className="fa-solid fa-envelope"></i>

                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="role">Account Type</label>

              <div className="input-box select-input-box">
                <i className="fa-solid fa-user"></i>

                <select
                  id="role"
                  name="role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  disabled={isSubmitting}
                  required
                >
                  <option value="resident">Student / Employee</option>
                  <option value="admin">Admin</option>
                  <option value="maintenance_staff">Maintenance Staff</option>
                </select>
              </div>
            </div>

            <button type="submit" disabled={isSubmitting}>
              <i className="fa-solid fa-paper-plane"></i>
              {isSubmitting ? "Sending Reset Link..." : "Send Reset Link"}
            </button>
          </form>

          <div className="login-links">
            <p>
              Remember your password?
              <a href="/login"> Login</a>
            </p>

            <p>
              <a href="/">Back to Home</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
