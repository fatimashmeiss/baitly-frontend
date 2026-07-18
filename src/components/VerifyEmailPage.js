import { useEffect, useState } from "react";
import { authApi } from "../api/api";
import "./LoginPage.css";

function VerifyEmailPage() {
  const params = new URLSearchParams(window.location.search);

  const email = params.get("email") || "";
  const token = params.get("token") || "";

  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    verifyEmail();
  }, []);

  const verifyEmail = async () => {
    if (!email || !token) {
      setStatus("error");
      setMessage("Invalid verification link.");
      return;
    }

    try {
      const response = await authApi.verifyEmail(email, token);

      setStatus("success");
      setMessage(response?.message || "Email verified successfully. You can now login.");
    } catch (error) {
      setStatus("error");
      setMessage(error.message || "Email verification failed.");
    }
  };

  return (
    <div className="reset-password-page">
      <div className="reset-password-card">
        <h2>Email Verification</h2>

        {status === "verifying" && (
          <p>
            <i className="fa-solid fa-spinner"></i> {message}
          </p>
        )}

        {status === "success" && (
          <>
            <p>
              <i className="fa-solid fa-circle-check"></i> {message}
            </p>

            <a href="/login">
              <button type="button">Go to Login</button>
            </a>
          </>
        )}

        {status === "error" && (
          <>
            <p>
              <i className="fa-solid fa-circle-xmark"></i> {message}
            </p>

            <a href="/login">
              <button type="button">Back to Login</button>
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export default VerifyEmailPage;