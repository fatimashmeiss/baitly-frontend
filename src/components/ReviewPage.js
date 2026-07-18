import { useEffect, useState } from "react";
import "./ReviewPage.css";
import {
  apiRequest,
  bookingApi,
  getArrayFromResponse,
  notificationApi,
} from "../api/api";

function ReviewPage() {
  const params = new URLSearchParams(window.location.search);
  const bookingId = Number(params.get("bookingId"));

  const loggedInUser = localStorage.getItem("loggedInUser") || "Resident";
  const loggedInUserEmail = localStorage.getItem("loggedInUserEmail") || "";
  const loggedInRole = localStorage.getItem("loggedInRole") || "";
  const loggedInUserType =
    localStorage.getItem("loggedInUserType") || loggedInRole;
  const loggedInResidentId =
    localStorage.getItem("loggedInResidentId") || "";

  const [rating, setRating] = useState("");
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");

  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadReviewData();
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

  const getLocalReviews = () => {
    return JSON.parse(localStorage.getItem("reviews")) || [];
  };

  const saveLocalReviews = (items) => {
    localStorage.setItem("reviews", JSON.stringify(items));
  };

  const getNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveNotifications = (notifications) => {
    localStorage.setItem("notifications", JSON.stringify(notifications));
  };

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatStatus = (status) => {
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "approved") return "Approved";
    if (value === "rejected") return "Rejected";
    if (value === "cancelled") return "Cancelled";
    if (value === "paid") return "Paid";
    if (value === "completed") return "Completed";
    if (value === "refunded") return "Refunded";
    if (value === "visible") return "Visible";
    if (value === "hidden") return "Hidden";

    return status || "Pending";
  };

  const addNotification = async (residentId, notificationType, title, message) => {
    if (!residentId && !loggedInUserEmail) return;

    const notifications = getNotifications();
    const notificationId = Date.now() + Math.floor(Math.random() * 1000);

    const newNotification = {
      notification_id: notificationId,
      resident_id: residentId || "",
      title: title,
      message: message,
      notification_type: notificationType,
      is_read: false,
      created_at: formatDateToday(),

      id: notificationId,
      userEmail: loggedInUserEmail,
      type: notificationType,
      isRead: false,
      date: formatDateToday(),
    };

    notifications.unshift(newNotification);
    saveNotifications(notifications);

    try {
      await notificationApi.createNotification({
        resident_id: residentId ? Number(residentId) : null,
        title: title,
        message: message,
        notification_type: notificationType,
        is_read: false,
      });
    } catch (error) {
      console.warn("Notification was saved locally only:", error);
    }
  };

  const mergeReviews = (backendItems, localItems) => {
    const backendReviews = backendItems.map((item) => ({
      ...item,
      is_backend: true,
    }));

    const localOnly = localItems
      .map((item) => ({
        ...item,
        is_backend: false,
      }))
      .filter((localReview) => {
        return !backendReviews.some((backendReview) => {
          const sameBackendId =
            backendReview.review_id &&
            Number(backendReview.review_id) === Number(localReview.review_id);

          const sameReview =
            Number(backendReview.resident_id || "") ===
              Number(localReview.resident_id || "") &&
            Number(backendReview.dorm_id || "") ===
              Number(localReview.dorm_id || "") &&
            Number(backendReview.rating || 0) ===
              Number(localReview.rating || 0) &&
            String(backendReview.review_comment || "").trim() ===
              String(localReview.review_comment || localReview.comment || "").trim();

          return sameBackendId || sameReview;
        });
      });

    return [...backendReviews, ...localOnly];
  };

  const loadReviewData = async () => {
    setIsLoading(true);

    try {
      const bookingsResponse = await bookingApi.getBookings();
      setBookings(getArrayFromResponse(bookingsResponse));
    } catch (error) {
      console.error("Failed to load bookings:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again to continue.");
        window.location.href = "/login";
        return;
      }

      setBookings([]);
    }

    try {
      const paymentsResponse = await apiRequest("/api/payments");
      setPayments(getArrayFromResponse(paymentsResponse));
    } catch (error) {
      console.warn("Could not load payments:", error);
      setPayments([]);
    }

    try {
      const reviewsResponse = await apiRequest("/api/reviews");
      const backendReviews = getArrayFromResponse(reviewsResponse);
      const localReviews = getLocalReviews();

      setReviews(mergeReviews(backendReviews, localReviews));
    } catch (error) {
      console.warn("Could not load reviews:", error);
      setReviews(getLocalReviews());
    }

    setIsLoading(false);
  };

  const getFirstPayment = (booking) => {
    if (Array.isArray(booking.payments) && booking.payments.length > 0) {
      return booking.payments[0];
    }

    if (booking.payment) {
      return booking.payment;
    }

    const foundPayment = payments.find((payment) => {
      return (
        Number(payment.booking_id || payment.bookingId) ===
        Number(booking.booking_id || booking.id)
      );
    });

    return foundPayment || {};
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const residentUser = resident.user || {};
    const payment = getFirstPayment(booking);

    return {
      ...booking,

      booking_id: booking.booking_id || booking.id,

      resident_id:
        booking.resident_id || resident.resident_id || resident.id || "",

      resident_name:
        booking.resident_name ||
        booking.residentName ||
        booking.userName ||
        booking.studentName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        residentUser.name ||
        "",

      email:
        booking.email ||
        booking.userEmail ||
        booking.studentEmail ||
        booking.residentEmail ||
        resident.email ||
        residentUser.email ||
        "",

      dorm_id:
        booking.dorm_id ||
        booking.housingId ||
        dorm.dorm_id ||
        dorm.id ||
        room.dorm_id,

      dorm_name:
        booking.dorm_name ||
        booking.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm Name",

      university_name:
        booking.university_name ||
        booking.university ||
        dorm.university_name ||
        dorm.university ||
        "",

      city: booking.city || dorm.city || "",
      area: booking.area || booking.location || dorm.area || dorm.location || "",

      room_id: booking.room_id || booking.roomId || room.room_id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "",
      room_type: booking.room_type || booking.roomType || room.room_type || "",

      check_in_date: booking.check_in_date || booking.checkInDate || "-",
      check_out_date: booking.check_out_date || booking.checkOutDate || "-",

      booking_status: formatStatus(booking.booking_status || booking.status),

      payment_status: formatStatus(
        booking.payment_status ||
          booking.paymentStatus ||
          payment.payment_status ||
          "Pending"
      ),
    };
  };

  const normalizeReview = (review) => {
    const resident = review.resident || {};
    const residentUser = resident.user || {};
    const dorm = review.dorm || {};

    return {
      ...review,

      review_id: review.review_id || review.id,
      booking_id: review.booking_id || review.bookingId,

      resident_id:
        review.resident_id || resident.resident_id || resident.id || "",

      resident_name:
        review.resident_name ||
        review.residentName ||
        review.userName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        residentUser.name ||
        "",

      email:
        review.email ||
        review.userEmail ||
        review.residentEmail ||
        resident.email ||
        residentUser.email ||
        "",

      dorm_id: review.dorm_id || review.housingId || dorm.dorm_id || dorm.id,
      dorm_name:
        review.dorm_name ||
        review.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "",

      rating: Number(review.rating || 0),
      review_comment: review.review_comment || review.comment || "",
      review_status: formatStatus(review.review_status || review.status || "Visible"),
      created_at: review.created_at || review.createdAt || review.date || "",
    };
  };

  const isPaidBooking = (booking) => {
    const paymentStatus = formatStatus(booking.payment_status || "Pending");
    return paymentStatus === "Completed" || paymentStatus === "Paid";
  };

  const getSelectedBooking = () => {
    const normalizedBookings = bookings.map(normalizeBooking);
    const currentEmail = loggedInUserEmail.toLowerCase();
    const currentResidentId = String(loggedInResidentId);

    return normalizedBookings.find((booking) => {
      const bookingEmail = (booking.email || "").toLowerCase();
      const bookingResidentId = String(booking.resident_id || "");

      return (
        Number(booking.booking_id) === Number(bookingId) &&
        (bookingResidentId === currentResidentId ||
          bookingEmail === currentEmail)
      );
    });
  };

  const selectedBooking = getSelectedBooking();

  const userAlreadyReviewed = () => {
    const normalizedReviews = reviews.map(normalizeReview);
    const currentEmail = loggedInUserEmail.toLowerCase();
    const currentResidentId = String(loggedInResidentId);

    return normalizedReviews.some((review) => {
      const reviewEmail = (review.email || "").toLowerCase();
      const reviewResidentId = String(review.resident_id || "");

      const sameBooking =
        review.booking_id &&
        Number(review.booking_id) === Number(bookingId);

      const sameDormAndResident =
        selectedBooking &&
        Number(review.dorm_id) === Number(selectedBooking.dorm_id) &&
        (reviewResidentId === currentResidentId ||
          reviewEmail === currentEmail);

      return sameBooking || sameDormAndResident;
    });
  };

  const canWriteReview =
    bookingId &&
    selectedBooking &&
    (loggedInUserType === "student" || loggedInUserType === "employee") &&
    selectedBooking.booking_status === "Approved" &&
    isPaidBooking(selectedBooking) &&
    !userAlreadyReviewed();

  const getCreatedReviewObject = (response) => {
    if (!response) return {};
    if (response.data && !Array.isArray(response.data)) return response.data;
    if (response.review) return response.review;
    return response;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const currentBooking = getSelectedBooking();

    if (!currentBooking) {
      alert("Booking not found.");
      window.location.href = "/my-bookings";
      return;
    }

    if (userAlreadyReviewed()) {
      alert("You already submitted a review for this booking.");
      window.location.href = "/my-bookings";
      return;
    }

    if (!rating || !comment.trim()) {
      alert("Please enter rating and comment.");
      return;
    }

    if (!canWriteReview) {
      alert("You can review only approved and paid bookings.");
      window.location.href = "/my-bookings";
      return;
    }

    if (!loggedInResidentId && !currentBooking.resident_id) {
      alert("Resident account was not found. Please login again.");
      window.location.href = "/login";
      return;
    }

    setIsSubmitting(true);

    try {
      const reviewPayload = {
        resident_id: Number(loggedInResidentId || currentBooking.resident_id),
        dorm_id: Number(currentBooking.dorm_id),
        rating: Number(rating),
        review_comment: comment.trim(),
      };

      const response = await apiRequest("/api/reviews", {
        method: "POST",
        body: JSON.stringify(reviewPayload),
      });

      const createdReview = getCreatedReviewObject(response);

      const reviewId =
        createdReview.review_id ||
        createdReview.id ||
        Date.now();

      const createdAt =
        createdReview.created_at ||
        createdReview.createdAt ||
        formatDateToday();

      const newReview = {
        ...createdReview,

        review_id: reviewId,
        booking_id: currentBooking.booking_id,

        resident_id: loggedInResidentId || currentBooking.resident_id || "",
        resident_name: loggedInUser,
        email: loggedInUserEmail,

        dorm_id: currentBooking.dorm_id,
        dorm_name: currentBooking.dorm_name,

        room_id: currentBooking.room_id || "",
        room_number: currentBooking.room_number || "",
        room_type: currentBooking.room_type || "",

        rating: Number(rating),
        review_comment: comment.trim(),

        review_status: "Visible",
        created_at: createdAt,

        id: reviewId,
        bookingId: currentBooking.booking_id,

        housingId: currentBooking.dorm_id,
        housingName: currentBooking.dorm_name,

        userName: loggedInUser,
        residentName: loggedInUser,

        userEmail: loggedInUserEmail,
        residentEmail: loggedInUserEmail,

        roomNumber: currentBooking.room_number || "",
        roomType: currentBooking.room_type || "",

        comment: comment.trim(),
        status: "Visible",
        createdAt: createdAt,
      };

      const localReviews = getLocalReviews();
      localReviews.unshift(newReview);
      saveLocalReviews(localReviews);

      await addNotification(
        loggedInResidentId || currentBooking.resident_id,
        "review",
        "Review Submitted",
        "Your review for " +
          currentBooking.dorm_name +
          " has been submitted successfully."
      );

      alert("Review submitted successfully.");
      window.location.href = `/housing-details?id=${currentBooking.dorm_id}`;
    } catch (error) {
      console.error("Failed to submit review:", error);
      alert(error.message || "Could not submit review.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="review-layout">
      <aside className="review-sidebar">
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
            <a href="/payment">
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

      <main className="review-main">
        <div className="review-topbar">
          <div>
            <h1>Write Review</h1>
            <p>
              {isLoading
                ? "Loading booking data..."
                : "Rate your dorm experience and share your feedback."}
            </p>
          </div>

          <a href="/my-bookings" className="review-back-btn">
            <i className="fa-solid fa-arrow-left"></i> My Bookings
          </a>
        </div>

        <section className="review-page-container">
          <div className="review-summary-card">
            <h2>Booking Summary</h2>

            {!selectedBooking ? (
              <div className="review-warning">
                Please choose a paid booking from My Bookings to review.
              </div>
            ) : (
              <>
                <p>
                  <i className="fa-solid fa-building"></i>{" "}
                  <strong>Dorm:</strong>{" "}
                  {selectedBooking.dorm_name || "Dorm Name"}
                </p>

                <p>
                  <i className="fa-solid fa-location-dot"></i>{" "}
                  <strong>Location:</strong>{" "}
                  {selectedBooking.area || selectedBooking.city || "-"}
                </p>

                <p>
                  <i className="fa-solid fa-school"></i>{" "}
                  <strong>University:</strong>{" "}
                  {selectedBooking.university_name || "-"}
                </p>

                <p>
                  <i className="fa-solid fa-door-open"></i>{" "}
                  <strong>Room Number:</strong>{" "}
                  {selectedBooking.room_number || "-"}
                </p>

                <p>
                  <i className="fa-solid fa-bed"></i>{" "}
                  <strong>Room Type:</strong>{" "}
                  {selectedBooking.room_type || "-"}
                </p>

                <p>
                  <i className="fa-solid fa-calendar-check"></i>{" "}
                  <strong>Check-in:</strong>{" "}
                  {selectedBooking.check_in_date || "-"}
                </p>

                <p>
                  <i className="fa-solid fa-calendar-xmark"></i>{" "}
                  <strong>Check-out:</strong>{" "}
                  {selectedBooking.check_out_date || "-"}
                </p>

                <p>
                  <i className="fa-solid fa-credit-card"></i>{" "}
                  <strong>Payment:</strong>{" "}
                  {selectedBooking.payment_status || "Pending"}
                </p>

                {!canWriteReview && (
                  <div className="review-warning">
                    You can review only approved and paid bookings. Also, one
                    review is allowed per booking.
                  </div>
                )}
              </>
            )}
          </div>

          <div className="review-form-card">
            <h2>Your Review</h2>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label id="rating-label">Rating</label>

                <div
                  className={`review-star-picker ${
                    !canWriteReview || isSubmitting ? "disabled" : ""
                  }`}
                  role="radiogroup"
                  aria-labelledby="rating-label"
                  onMouseLeave={() => setHoveredRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const displayedRating =
                      hoveredRating || Number(rating || 0);
                    const isActive = star <= displayedRating;

                    return (
                      <button
                        key={star}
                        type="button"
                        className={
                          isActive ? "review-star active" : "review-star"
                        }
                        onClick={() => setRating(String(star))}
                        onMouseEnter={() => setHoveredRating(star)}
                        disabled={!canWriteReview || isSubmitting}
                        role="radio"
                        aria-checked={Number(rating) === star}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        title={`${star} star${star > 1 ? "s" : ""}`}
                      >
                        <i
                          className={
                            isActive
                              ? "fa-solid fa-star"
                              : "fa-regular fa-star"
                          }
                        ></i>
                      </button>
                    );
                  })}

                  <span className="review-rating-text">
                    {rating
                      ? `${rating} / 5 — ${
                          Number(rating) === 5
                            ? "Excellent"
                            : Number(rating) === 4
                            ? "Very Good"
                            : Number(rating) === 3
                            ? "Good"
                            : Number(rating) === 2
                            ? "Fair"
                            : "Poor"
                        }`
                      : "Choose a rating"}
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="comment">Review Comment</label>

                <textarea
                  id="comment"
                  rows="6"
                  placeholder="Describe your experience..."
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  disabled={!canWriteReview || isSubmitting}
                  required
                ></textarea>
              </div>

              <div className="review-actions">
                <button
                  type="submit"
                  className="review-submit-btn"
                  disabled={!canWriteReview || isSubmitting}
                >
                  {isSubmitting ? "Submitting..." : "Submit Review"}
                </button>

                <a href="/my-bookings" className="secondary-link">
                  Back to My Bookings
                </a>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ReviewPage;