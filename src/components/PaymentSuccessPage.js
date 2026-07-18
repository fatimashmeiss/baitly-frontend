import { useEffect, useState } from "react";
import "./PaymentPage.css";
import { paymentApi } from "../api/api";

function PaymentSuccessPage() {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get("session_id");
  const bookingId = params.get("bookingId");

  const [status, setStatus] = useState("processing");
  const [message, setMessage] = useState("Confirming your payment...");
  const [payment, setPayment] = useState(null);

  useEffect(() => {
    confirmPayment();
  }, []);

  const logout = (event) => {
  event.preventDefault();

  const confirmLogout = window.confirm("Are you sure you want to log out?");

  if (!confirmLogout) {
    return;
  }

  localStorage.removeItem("authToken");
  localStorage.removeItem("loggedInToken");
  localStorage.removeItem("token");

  localStorage.removeItem("loggedInAdminId");
  localStorage.removeItem("loggedInResidentId");
  localStorage.removeItem("loggedInMaintenanceId");
  localStorage.removeItem("maintenance_id");

  localStorage.removeItem("loggedInUser");
  localStorage.removeItem("loggedInUserEmail");
  localStorage.removeItem("loggedInRole");
  localStorage.removeItem("loggedInUserType");

  window.location.href = "/";
};

  const confirmPayment = async () => {
    if (!sessionId) {
      setStatus("error");
      setMessage("Stripe session ID is missing.");
      return;
    }

    try {
      const response = await paymentApi.confirmStripePayment({
        session_id: sessionId,
      });

      const paymentData = response?.data || response;

      setPayment(paymentData);
      setStatus("success");
      setMessage("Your payment has been completed successfully.");
    } catch (error) {
      console.error("Payment confirmation failed:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        setStatus("error");
        setMessage("Please login again to confirm your payment.");
        return;
      }

      setStatus("error");
      setMessage(error.message || "Payment confirmation failed.");
    }
  };

  return (
    <div className="payment-page payment-layout">
      <aside className="payment-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Resident Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <a href="/student-dashboard">
              <i className="fa-solid fa-house"></i> Dashboard
            </a>
          </li>

          <li>
            <a href="/my-bookings">
              <i className="fa-solid fa-bed"></i> My Bookings
            </a>
          </li>

          <li>
            <a href="/payment" className="active">
              <i className="fa-solid fa-credit-card"></i> Payment
            </a>
          </li>

          <li>
            <a href="/maintenance">
              <i className="fa-solid fa-screwdriver-wrench"></i> Maintenance
            </a>
          </li>

          <li>
            <a href="/notifications">
              <i className="fa-solid fa-bell"></i> Notifications
            </a>
          </li>

          <li>
            <a href="/profile">
              <i className="fa-solid fa-user"></i> Profile
            </a>
          </li>

          <li>
            <a href="/housings">
              <i className="fa-solid fa-magnifying-glass"></i> Explore Dorms
            </a>
          </li>

          <li>
            <a href="/" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </a>
          </li>
        </ul>
      </aside>

      <main className="payment-main">
        <div className="payment-topbar">
          <div>
            <h1>Payment Result</h1>
            <p>Your online payment status.</p>
          </div>

          <a href="/my-bookings" className="primary-btn">
            <i className="fa-solid fa-arrow-left"></i> My Bookings
          </a>
        </div>

        <section className="payment-container">
          <div className="payment-summary-card">
            {status === "processing" && (
              <>
                <h2>Processing Payment</h2>
                <p>
                  <i className="fa-solid fa-spinner"></i> {message}
                </p>
              </>
            )}

            {status === "success" && (
              <>
                <h2>Payment Successful</h2>

                <p>
                  <i className="fa-solid fa-circle-check"></i> {message}
                </p>

                <p>
                  <strong>Booking ID:</strong>{" "}
                  {payment?.booking_id || bookingId || "-"}
                </p>

                <p>
                  <strong>Amount:</strong> ${payment?.amount || "-"}
                </p>

                <p>
                  <strong>Method:</strong>{" "}
                  {payment?.payment_method || "Stripe Checkout"}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  {payment?.payment_status || "Paid"}
                </p>

                <a href="/my-bookings" className="primary-btn">
                  View My Bookings
                </a>
              </>
            )}

            {status === "error" && (
              <>
                <h2>Payment Confirmation Failed</h2>

                <div className="payment-warning">
                  {message}
                </div>

                <a
                  href={bookingId ? `/payment?bookingId=${bookingId}` : "/my-bookings"}
                  className="primary-btn"
                >
                  Try Again
                </a>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default PaymentSuccessPage;