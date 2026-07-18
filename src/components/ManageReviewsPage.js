import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ManageReviewsPage.css";
import {
  apiRequest,
  bookingApi,
  getArrayFromResponse,
  notificationApi,
} from "../api/api";

function ManageReviewsPage() {
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [ratingFilter, setRatingFilter] = useState("All");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");

    if (role !== "admin") {
      navigate("/login");
      return;
    }

    loadReviews();
  }, [navigate]);

  const getLocalReviews = () => {
    return JSON.parse(localStorage.getItem("reviews")) || [];
  };

  const saveLocalReviews = (items) => {
    localStorage.setItem("reviews", JSON.stringify(items));
  };

  const getReviewStatuses = () => {
    return JSON.parse(localStorage.getItem("reviewStatuses")) || {};
  };

  const saveReviewStatuses = (items) => {
    localStorage.setItem("reviewStatuses", JSON.stringify(items));
  };

  const getNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatStatus = (status) => {
    const value = String(status || "Visible").trim().toLowerCase();

    if (value === "visible") return "Visible";
    if (value === "hidden") return "Hidden";

    return status || "Visible";
  };

  const addNotification = async (
    resident_id,
    notification_type,
    title,
    message,
    emailFallback
  ) => {
    if (!resident_id && !emailFallback) return;

    const notifications = getNotifications();
    const notificationId = Date.now() + Math.floor(Math.random() * 1000);

    const newNotification = {
      notification_id: notificationId,
      resident_id: resident_id || "",
      title,
      message,
      notification_type,
      is_read: false,
      created_at: formatDateToday(),

      id: notificationId,
      userEmail: emailFallback || "",
      type: notification_type,
      isRead: false,
      date: formatDateToday(),
    };

    notifications.unshift(newNotification);
    saveNotifications(notifications);

    try {
      await notificationApi.createNotification({
        resident_id: resident_id ? Number(resident_id) : null,
        title: title,
        message: message,
        notification_type: notification_type,
        is_read: false,
      });
    } catch (error) {
      console.warn("Notification was saved locally only:", error);
    }
  };

  const getReviewIdentity = (review) => {
    return [
      review.resident_id || "",
      review.dorm_id || review.housingId || "",
      review.rating || "",
      review.review_comment || review.comment || "",
    ]
      .join("|")
      .toLowerCase();
  };

  const mergeReviews = (backendItems, localItems) => {
    return backendItems.map((backendReview) => {
      const matchingLocal = localItems.find((localReview) => {
        const sameBackendId =
          backendReview.review_id &&
          Number(backendReview.review_id) === Number(localReview.review_id);

        const sameIdentity =
          getReviewIdentity(backendReview) === getReviewIdentity(localReview);

        return sameBackendId || sameIdentity;
      });

      if (!matchingLocal) {
        return {
          ...backendReview,
          is_backend: true,
        };
      }

      return {
        ...matchingLocal,
        ...backendReview,
        review_id: backendReview.review_id || backendReview.id,
        id: backendReview.review_id || backendReview.id,
        is_backend: true,
      };
    });
  };

  const loadReviews = async () => {
    setIsLoading(true);

    try {
      const reviewsResponse = await apiRequest("/api/reviews");
      const backendReviews = getArrayFromResponse(reviewsResponse);
      const localReviews = getLocalReviews();

      setReviews(mergeReviews(backendReviews, localReviews));
    } catch (error) {
      console.error("Failed to load reviews:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again as admin.");
        navigate("/login");
        return;
      }

      setReviews(getLocalReviews());
    }

    try {
      const bookingsResponse = await bookingApi.getBookings();
      setBookings(getArrayFromResponse(bookingsResponse));
    } catch (error) {
      console.warn("Could not load bookings for reviews:", error);
      setBookings([]);
    }

    setIsLoading(false);
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const residentUser = resident.user || {};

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
        "Resident",

      email:
        booking.email ||
        booking.residentEmail ||
        booking.userEmail ||
        booking.studentEmail ||
        resident.email ||
        residentUser.email ||
        "-",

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
        "Dorm",

      room_id: booking.room_id || booking.roomId || room.room_id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "-",
      room_type:
        booking.room_type || booking.roomType || room.room_type || "-",
    };
  };

  const findBookingForReview = (review) => {
    const normalizedBookings = bookings.map(normalizeBooking);

    if (review.booking_id || review.bookingId) {
      const byBookingId = normalizedBookings.find((booking) => {
        return (
          Number(booking.booking_id) ===
          Number(review.booking_id || review.bookingId)
        );
      });

      if (byBookingId) return byBookingId;
    }

    return normalizedBookings.find((booking) => {
      return (
        Number(booking.resident_id || 0) === Number(review.resident_id || 0) &&
        Number(booking.dorm_id || 0) ===
          Number(review.dorm_id || review.housingId || 0)
      );
    });
  };

  const normalizeReview = (review) => {
    const resident = review.resident || {};
    const residentUser = resident.user || {};
    const dorm = review.dorm || {};
    const matchingBooking = findBookingForReview(review);
    const statuses = getReviewStatuses();

    const reviewId = review.review_id || review.id;

    const savedStatus =
      statuses[String(reviewId)] ||
      review.review_status ||
      review.status ||
      "Visible";

    return {
      ...review,

      review_id: reviewId,
      booking_id: review.booking_id || review.bookingId || matchingBooking?.booking_id,

      resident_id:
        review.resident_id ||
        resident.resident_id ||
        resident.id ||
        matchingBooking?.resident_id ||
        "",

      resident_name:
        review.resident_name ||
        review.residentName ||
        review.userName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        residentUser.name ||
        matchingBooking?.resident_name ||
        "Resident",

      email:
        review.email ||
        review.residentEmail ||
        review.userEmail ||
        resident.email ||
        residentUser.email ||
        matchingBooking?.email ||
        "-",

      dorm_id:
        review.dorm_id ||
        review.housingId ||
        dorm.dorm_id ||
        dorm.id ||
        matchingBooking?.dorm_id,

      dorm_name:
        review.dorm_name ||
        review.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        matchingBooking?.dorm_name ||
        "Dorm Review",

      room_id: review.room_id || review.roomId || matchingBooking?.room_id || "",
      room_number:
        review.room_number ||
        review.roomNumber ||
        matchingBooking?.room_number ||
        "-",
      room_type:
        review.room_type ||
        review.roomType ||
        matchingBooking?.room_type ||
        "-",

      rating: Number(review.rating || 0),
      review_comment: review.review_comment || review.comment || "-",

      review_status: formatStatus(savedStatus),
      created_at: review.created_at || review.createdAt || review.date || "-",
      updated_at: review.updated_at || review.updatedAt || "Not updated yet",
      is_backend: review.is_backend === true,
    };
  };

  const normalizedReviews = reviews.map(normalizeReview);

  const filteredReviews = useMemo(() => {
    return normalizedReviews.filter((review) => {
      const reviewStatus = review.review_status || "Visible";

      const matchStatus =
        statusFilter === "All" || reviewStatus === statusFilter;

      const matchRating =
        ratingFilter === "All" ||
        Number(review.rating) === Number(ratingFilter);

      return matchStatus && matchRating;
    });
  }, [reviews, bookings, statusFilter, ratingFilter]);

  const visibleCount = normalizedReviews.filter(
    (review) => review.review_status === "Visible"
  ).length;

  const hiddenCount = normalizedReviews.filter(
    (review) => review.review_status === "Hidden"
  ).length;

  const averageRating =
    normalizedReviews.length > 0
      ? (
          normalizedReviews.reduce(
            (sum, review) => sum + Number(review.rating || 0),
            0
          ) / normalizedReviews.length
        ).toFixed(1)
      : "0.0";

  const updateLocalReviewStatus = (reviewId, newStatus) => {
    const statuses = getReviewStatuses();

    statuses[String(reviewId)] = newStatus;
    saveReviewStatuses(statuses);

    const updatedLocalReviews = getLocalReviews().map((review) => {
      const normalized = normalizeReview(review);

      if (Number(normalized.review_id) === Number(reviewId)) {
        return {
          ...review,
          review_status: newStatus,
          status: newStatus,
          updated_at: formatDateToday(),
          updatedAt: formatDateToday(),
        };
      }

      return review;
    });

    saveLocalReviews(updatedLocalReviews);

    setReviews((previousReviews) =>
      previousReviews.map((review) => {
        const normalized = normalizeReview(review);

        if (Number(normalized.review_id) === Number(reviewId)) {
          return {
            ...review,
            review_status: newStatus,
            status: newStatus,
            updated_at: formatDateToday(),
            updatedAt: formatDateToday(),
          };
        }

        return review;
      })
    );
  };

  const tryUpdateBackendReviewStatus = async (review, newStatus) => {
    if (!review.is_backend) return;

    try {
      await apiRequest(`/api/reviews/${review.review_id}`, {
        method: "PUT",
        body: JSON.stringify({
          resident_id: Number(review.resident_id),
          dorm_id: Number(review.dorm_id),
          rating: Number(review.rating),
          review_comment: review.review_comment || "",
          review_status: newStatus.toLowerCase(),
        }),
      });
    } catch (error) {
      console.warn(
        "Review status was saved locally because backend may not have review_status column:",
        error
      );
    }
  };

  const hideReview = async (reviewId) => {
    const review = normalizedReviews.find((item) => {
      return Number(item.review_id) === Number(reviewId);
    });

    if (!review) {
      alert("Review not found.");
      return;
    }

    await tryUpdateBackendReviewStatus(review, "Hidden");
    updateLocalReviewStatus(reviewId, "Hidden");

    await addNotification(
      review.resident_id,
      "review",
      "Review Hidden",
      "Your review for " +
        review.dorm_name +
        " has been hidden by the admin.",
      review.email
    );

    alert("Review hidden successfully.");
  };

  const showReview = async (reviewId) => {
    const review = normalizedReviews.find((item) => {
      return Number(item.review_id) === Number(reviewId);
    });

    if (!review) {
      alert("Review not found.");
      return;
    }

    await tryUpdateBackendReviewStatus(review, "Visible");
    updateLocalReviewStatus(reviewId, "Visible");

    await addNotification(
      review.resident_id,
      "review",
      "Review Visible Again",
      "Your review for " + review.dorm_name + " is now visible again.",
      review.email
    );

    alert("Review is visible again.");
  };

  const deleteReview = async (reviewId) => {
    const ok = window.confirm("Are you sure you want to delete this review?");
    if (!ok) return;

    const review = normalizedReviews.find((item) => {
      return Number(item.review_id) === Number(reviewId);
    });

    try {
      if (review?.is_backend) {
        await apiRequest(`/api/reviews/${reviewId}`, {
          method: "DELETE",
        });
      }

      const updatedLocalReviews = getLocalReviews().filter((localReview) => {
        const normalized = normalizeReview(localReview);
        return Number(normalized.review_id) !== Number(reviewId);
      });

      saveLocalReviews(updatedLocalReviews);

      const statuses = getReviewStatuses();
      delete statuses[String(reviewId)];
      saveReviewStatuses(statuses);

      setReviews((previousReviews) =>
        previousReviews.filter((item) => {
          const normalized = normalizeReview(item);
          return Number(normalized.review_id) !== Number(reviewId);
        })
      );

      alert("Review deleted successfully.");
    } catch (error) {
      console.error("Failed to delete review:", error);
      alert(error.message || "Could not delete review.");
    }
  };

  const logout = () => {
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
    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("loggedInUserEmail");
    localStorage.removeItem("loggedInUserType");

    navigate("/login");
  };

  const renderStars = (rating) => {
    const items = [];

    for (let i = 1; i <= 5; i++) {
      items.push(
        <i
          key={i}
          className={
            i <= Number(rating) ? "fa-solid fa-star" : "fa-regular fa-star"
          }
        ></i>
      );
    }

    return items;
  };

  return (
    <div className="manage-reviews-page reviews-layout">
      <aside className="reviews-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Admin Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <Link to="/admin-dashboard">
              <i className="fa-solid fa-chart-line"></i> Dashboard
            </Link>
          </li>

          <li>
            <Link to="/manage-housings">
              <i className="fa-solid fa-building"></i> Manage Dorms
            </Link>
          </li>

          <li>
            <Link to="/manage-bookings">
              <i className="fa-solid fa-bed"></i> Manage Bookings
            </Link>
          </li>

          <li>
            <Link to="/manage-students">
              <i className="fa-solid fa-users"></i> Manage Residents
            </Link>
          </li>

          <li>
            <Link to="/manage-maintenance">
              <i className="fa-solid fa-screwdriver-wrench"></i> Maintenance
            </Link>
          </li>

          <li>
            <Link to="/manage-reviews" className="active">
              <i className="fa-solid fa-star"></i> Manage Reviews
            </Link>
          </li>

          <li>
            <Link to="/reports">
              <i className="fa-solid fa-chart-pie"></i> Reports
            </Link>
          </li>

          <li>
            <button type="button" className="logout-link" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </button>
          </li>
        </ul>
      </aside>

      <main className="reviews-main">
        <div className="reviews-topbar">
          <div>
            <h1>Manage Reviews</h1>
            <p>
              {isLoading
                ? "Loading reviews..."
                : "View, hide, show, or delete resident reviews."}
            </p>
          </div>
        </div>

        <section className="reviews-stats">
          <div className="review-stat-card">
            <h3>{normalizedReviews.length}</h3>
            <p>Total Reviews</p>
          </div>

          <div className="review-stat-card">
            <h3>{visibleCount}</h3>
            <p>Visible</p>
          </div>

          <div className="review-stat-card">
            <h3>{hiddenCount}</h3>
            <p>Hidden</p>
          </div>

          <div className="review-stat-card">
            <h3>{averageRating}</h3>
            <p>Average Rating</p>
          </div>
        </section>

        <section className="reviews-filter-card">
          <div className="filter-group">
            <label>
              <i className="fa-solid fa-eye"></i>
              Filter by Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Reviews</option>
              <option value="Visible">Visible</option>
              <option value="Hidden">Hidden</option>
            </select>
          </div>

          <div className="filter-group">
            <label>
              <i className="fa-solid fa-star"></i>
              Filter by Rating
            </label>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
            >
              <option value="All">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        </section>

        {filteredReviews.length === 0 ? (
          <div className="empty-reviews">
            <h3>No reviews found</h3>
            <p>
              {isLoading
                ? "Loading reviews..."
                : "No resident reviews have been submitted yet."}
            </p>
          </div>
        ) : (
          <section className="reviews-list">
            {filteredReviews.map((review) => {
              const reviewId = review.review_id;
              const reviewStatus = review.review_status || "Visible";

              return (
                <div className="review-admin-card" key={reviewId}>
                  <div className="review-main">
                    <div className="review-title-row">
                      <h2>{review.dorm_name || "Dorm Review"}</h2>
                      <span
                        className={`review-status ${reviewStatus.toLowerCase()}`}
                      >
                        {reviewStatus}
                      </span>
                    </div>

                    <div className="review-meta-grid">
                      <p>
                        <i className="fa-solid fa-user"></i>{" "}
                        <strong>Resident:</strong>{" "}
                        {review.resident_name || "Resident"}
                      </p>

                      <p>
                        <i className="fa-solid fa-envelope"></i>{" "}
                        <strong>Email:</strong> {review.email || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-building"></i>{" "}
                        <strong>Dorm:</strong> {review.dorm_name || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-door-open"></i>{" "}
                        <strong>Room:</strong> {review.room_number || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-bed"></i>{" "}
                        <strong>Room Type:</strong> {review.room_type || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-calendar-days"></i>{" "}
                        <strong>Date:</strong> {review.created_at || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-clock-rotate-left"></i>{" "}
                        <strong>Updated:</strong>{" "}
                        {review.updated_at || "Not updated yet"}
                      </p>
                    </div>

                    <div className="rating-row">
                      <span>{renderStars(review.rating)}</span>
                      <strong>{review.rating || 0} / 5</strong>
                    </div>

                    <div className="comment-box">
                      <p>{review.review_comment || "-"}</p>
                    </div>
                  </div>

                  <div className="review-actions">
                    <Link
                      to={`/housing-details?id=${review.dorm_id}`}
                      className="view-btn"
                    >
                      View Dorm
                    </Link>

                    {reviewStatus === "Hidden" ? (
                      <button
                        className="show-btn"
                        onClick={() => showReview(reviewId)}
                      >
                        Show Review
                      </button>
                    ) : (
                      <button
                        className="hide-btn"
                        onClick={() => hideReview(reviewId)}
                      >
                        Hide Review
                      </button>
                    )}

                    <button
                      className="delete-btn"
                      onClick={() => deleteReview(reviewId)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default ManageReviewsPage;