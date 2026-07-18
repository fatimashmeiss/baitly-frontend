import { useState } from "react";
import { authApi } from "../api/api";
import "./LoginPage.css";

function ResetPasswordPage() {
  const params = new URLSearchParams(window.location.search);

  const emailFromLink = params.get("email") || "";
  const tokenFromLink = params.get("token") || "";
  const roleFromLink = params.get("role") || "";

  const [email, setEmail] = useState(emailFromLink);
  const [token] = useState(tokenFromLink);
  const [role] = useState(roleFromLink);

  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (!email || !token) {
      alert("Invalid reset link.");
      return;
    }

    if (password.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }

    if (password !== passwordConfirmation) {
      alert("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await authApi.resetPassword({
        email: email,
        token: token,
        role: role,
        password: password,
        password_confirmation: passwordConfirmation,
      });

      alert("Password reset successfully. You can now login.");
      window.location.href = "/login";
    } catch (error) {
      console.error("Password reset failed:", error);
      alert(error.message || "Password could not be reset.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="reset-password-page">
      <div className="reset-password-card">
        <h2>Reset Password</h2>
        <p>Enter your new password below.</p>

        <form onSubmit={handleResetPassword}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label>New Password</label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter new password"
              required
            />
          </div>

          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              value={passwordConfirmation}
              onChange={(event) => setPasswordConfirmation(event.target.value)}
              placeholder="Confirm new password"
              required
            />
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="reset-login-link">
          Remember your password? <a href="/login">Login</a>
        </p>
      </div>
    </div>
  );
}

export default ResetPasswordPage;