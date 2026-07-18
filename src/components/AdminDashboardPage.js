import { useEffect, useState } from "react";
import "./AdminDashboardPage.css";
import { apiRequest, bookingApi, getArrayFromResponse } from "../api/api";

function AdminDashboardPage() {
  const [dorms, setDorms] = useState([]);
  const [residents, setResidents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");

    if (role !== "admin") {
      window.location.href = "/login";
      return;
    }

    loadAdminDashboardData();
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

  const formatStatus = (status) => {
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "approved") return "Approved";
    if (value === "rejected") return "Rejected";
    if (value === "cancelled") return "Cancelled";
    if (value === "paid") return "Paid";
    if (value === "completed") return "Completed";
    if (value === "refunded") return "Refunded";
    if (value === "in_progress") return "In Progress";
    if (value === "in progress") return "In Progress";
    if (value === "visible") return "Visible";
    if (value === "hidden") return "Hidden";
    if (value === "available") return "Available";
    if (value === "full") return "Full";

    return status || "Pending";
  };

  const loadAdminDashboardData = async () => {
    setIsLoading(true);

    try {
      const dormsResponse = await apiRequest("/api/dorms");
      setDorms(getArrayFromResponse(dormsResponse));
    } catch (error) {
      console.warn("Could not load dorms:", error);
      setDorms([]);
    }

    try {
      const residentsResponse = await apiRequest("/api/residents");
      setResidents(getArrayFromResponse(residentsResponse));
    } catch (error) {
      console.warn("Could not load residents:", error);
      setResidents([]);
    }

    try {
      const bookingsResponse = await bookingApi.getBookings();
      setBookings(getArrayFromResponse(bookingsResponse));
    } catch (error) {
      console.error("Could not load bookings:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again as admin.");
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
      const maintenanceResponse = await apiRequest("/api/maintenance-requests");
      setMaintenanceRequests(getArrayFromResponse(maintenanceResponse));
    } catch (error) {
      console.warn("Could not load maintenance requests:", error);
      setMaintenanceRequests([]);
    }

    try {
      const reviewsResponse = await apiRequest("/api/reviews");
      setReviews(getArrayFromResponse(reviewsResponse));
    } catch (error) {
      console.warn("Could not load reviews:", error);
      setReviews([]);
    }

    setIsLoading(false);
  };

  const normalizeDorm = (dorm) => {
    const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

    const hasAvailableRoom = rooms.some((room) => {
      const status = String(room.availability_status || "").toLowerCase();
      return status === "available";
    });

    return {
      ...dorm,
      dorm_id: dorm.dorm_id || dorm.id,
      dorm_name: dorm.dorm_name || dorm.name || "Dorm Name",
      availability_status: formatStatus(
        dorm.availability_status ||
          dorm.status ||
          dorm.availability ||
          (hasAvailableRoom ? "available" : "available")
      ),
    };
  };

  const normalizeResident = (resident) => {
    const user = resident.user || {};

    const firstName =
      resident.first_name || resident.firstName || user.first_name || "";
    const lastName =
      resident.last_name || resident.lastName || user.last_name || "";

    const fullName =
      resident.full_name ||
      resident.fullName ||
      resident.name ||
      user.full_name ||
      user.name ||
      (firstName + " " + lastName).trim() ||
      "Resident";

    return {
      ...resident,
      resident_id: resident.resident_id || resident.id,
      first_name: firstName,
      last_name: lastName,
      full_name: fullName,
      email: resident.email || user.email || "",
      user_type: resident.user_type || resident.role || resident.user_type || "student",
      role: resident.role || resident.user_type || "student",
    };
  };

  const getFirstPaymentFromBooking = (booking) => {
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
    const payment = getFirstPaymentFromBooking(booking);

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
        "Dorm",

      room_id: booking.room_id || booking.roomId || room.room_id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "-",
      room_type:
        booking.room_type || booking.roomType || room.room_type || "Room",

      booking_status: formatStatus(booking.booking_status || booking.status),

      payment_status: formatStatus(
        booking.payment_status ||
          booking.paymentStatus ||
          payment.payment_status ||
          "Pending"
      ),

      created_at:
        booking.created_at ||
        booking.createdAt ||
        booking.bookingDate ||
        booking.checkInDate ||
        "",
    };
  };

  const normalizePayment = (payment) => {
    const booking = payment.booking || {};
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};

    return {
      ...payment,
      payment_id: payment.payment_id || payment.paymentId || payment.id,
      booking_id: payment.booking_id || payment.bookingId || booking.booking_id,
      amount: Number(payment.amount || 0),
      payment_status: formatStatus(payment.payment_status || payment.status),
      dorm_name:
        payment.dorm_name ||
        payment.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm",
    };
  };

  const normalizeMaintenanceRequest = (request) => {
    const booking = request.booking || {};
    const room = request.room || booking.room || {};
    const dorm = request.dorm || booking.dorm || room.dorm || {};
    const resident = request.resident || booking.resident || {};
    const residentUser = resident.user || {};

    return {
      ...request,

      request_id:
        request.maintenance_request_id ||
        request.request_id ||
        request.id,

      booking_id: request.booking_id || request.bookingId || booking.booking_id,

      resident_id:
        request.resident_id ||
        booking.resident_id ||
        resident.resident_id ||
        "",

      resident_name:
        request.resident_name ||
        request.residentName ||
        request.userName ||
        request.studentName ||
        resident.full_name ||
        resident.name ||
        residentUser.full_name ||
        residentUser.name ||
        "Resident",

      email:
        request.email ||
        request.residentEmail ||
        request.userEmail ||
        request.studentEmail ||
        resident.email ||
        residentUser.email ||
        "",

      dorm_id: request.dorm_id || request.housingId || dorm.dorm_id,
      dorm_name:
        request.dorm_name ||
        request.housingName ||
        request.currentHousing ||
        dorm.dorm_name ||
        dorm.name ||
        "Dorm",

      request_title:
        request.request_title ||
        request.title ||
        request.request_description ||
        "Maintenance Request",

      request_status: formatStatus(request.request_status || request.status),

      request_date:
        request.request_date ||
        request.submittedDate ||
        request.created_at ||
        request.createdAt ||
        request.date ||
        "",
    };
  };

  const normalizeReview = (review) => {
    return {
      ...review,
      review_id: review.review_id || review.id,
      resident_id: review.resident_id || "",
      dorm_id: review.dorm_id || review.housingId,
      rating: Number(review.rating || 0),
      review_comment: review.review_comment || review.comment || "",
      review_status: formatStatus(review.review_status || review.status || "Visible"),
      created_at: review.created_at || review.createdAt || review.date || "",
    };
  };

  const isPaid = (value) => {
    const status = formatStatus(value);
    return status === "Completed" || status === "Paid";
  };

  const getNewestValue = (item, idFields) => {
    for (let i = 0; i < idFields.length; i++) {
      const field = idFields[i];

      if (item[field]) {
        return Number(item[field]);
      }
    }

    return 0;
  };

  const sortByNewest = (items, idFields) => {
    return items.slice().sort((a, b) => {
      const aValue = getNewestValue(a, idFields);
      const bValue = getNewestValue(b, idFields);

      return bValue - aValue;
    });
  };

  const normalizedDorms = dorms.map(normalizeDorm);

  const normalizedResidents = residents
    .map(normalizeResident)
    .filter((resident) => {
      const userType = String(
        resident.user_type || resident.role || ""
      ).toLowerCase();

      return userType === "student" || userType === "employee";
    });

  const normalizedBookings = bookings.map(normalizeBooking);
  const normalizedPayments = payments.map(normalizePayment);
  const normalizedMaintenanceRequests = maintenanceRequests.map(
    normalizeMaintenanceRequest
  );
  const normalizedReviews = reviews.map(normalizeReview);

  const approvedBookings = normalizedBookings.filter(
    (booking) => booking.booking_status === "Approved"
  ).length;

  const pendingBookings = normalizedBookings.filter(
    (booking) => booking.booking_status === "Pending"
  ).length;

  const completedPayments = normalizedPayments.filter((payment) =>
    isPaid(payment.payment_status)
  );

  const totalRevenue = completedPayments.reduce((total, payment) => {
    return total + Number(payment.amount || 0);
  }, 0);

  const openMaintenance = normalizedMaintenanceRequests.filter((request) => {
    return (
      request.request_status === "Pending" ||
      request.request_status === "In Progress"
    );
  }).length;

  const recentBookings = sortByNewest(normalizedBookings, [
    "booking_id",
    "id",
  ]).slice(0, 5);

  const recentMaintenance = sortByNewest(normalizedMaintenanceRequests, [
    "request_id",
    "maintenance_request_id",
    "id",
  ]).slice(0, 5);

  const getMaintenanceStatusClass = (status) => {
    const formattedStatus = formatStatus(status);

    if (formattedStatus === "In Progress") return "progress";
    if (formattedStatus === "Completed") return "resolved";
    if (formattedStatus === "Resolved") return "resolved";

    return "pending";
  };

  return (
    <div className="admin-page admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Admin Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <a href="/admin-dashboard" className="active">
              <i className="fa-solid fa-chart-line"></i> Dashboard
            </a>
          </li>

          <li>
            <a href="/manage-housings">
              <i className="fa-solid fa-building"></i> Manage Dorms
            </a>
          </li>

          <li>
            <a href="/manage-bookings">
              <i className="fa-solid fa-bed"></i> Manage Bookings
            </a>
          </li>

          <li>
            <a href="/manage-students">
              <i className="fa-solid fa-users"></i> Manage Residents
            </a>
          </li>

          <li>
            <a href="/manage-maintenance">
              <i className="fa-solid fa-screwdriver-wrench"></i> Maintenance
            </a>
          </li>

          <li>
            <a href="/manage-reviews">
              <i className="fa-solid fa-star"></i> Manage Reviews
            </a>
          </li>

          <li>
            <a href="/reports">
              <i className="fa-solid fa-chart-pie"></i> Reports
            </a>
          </li>

          <li>
            <a href="/" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </a>
          </li>
        </ul>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1>Admin Dashboard</h1>
            <p>
              {isLoading
                ? "Loading dashboard data..."
                : "Monitor dorms, residents, bookings, payments, maintenance, and reviews."}
            </p>
          </div>

          <div className="admin-avatar">A</div>
        </div>

        <section className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="stat-icon blue">
              <i className="fa-solid fa-building"></i>
            </div>
            <div>
              <h3>{normalizedDorms.length}</h3>
              <p>Total Dorms</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon cyan">
              <i className="fa-solid fa-users"></i>
            </div>
            <div>
              <h3>{normalizedResidents.length}</h3>
              <p>Total Residents</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon orange">
              <i className="fa-solid fa-bed"></i>
            </div>
            <div>
              <h3>{normalizedBookings.length}</h3>
              <p>Total Bookings</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon green">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <h3>{approvedBookings}</h3>
              <p>Approved Bookings</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon yellow">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h3>{pendingBookings}</h3>
              <p>Pending Bookings</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon purple">
              <i className="fa-solid fa-dollar-sign"></i>
            </div>
            <div>
              <h3>${totalRevenue}</h3>
              <p>Total Revenue</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon red">
              <i className="fa-solid fa-screwdriver-wrench"></i>
            </div>
            <div>
              <h3>{openMaintenance}</h3>
              <p>Open Maintenance</p>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="stat-icon pink">
              <i className="fa-solid fa-star"></i>
            </div>
            <div>
              <h3>{normalizedReviews.length}</h3>
              <p>Total Reviews</p>
            </div>
          </div>
        </section>

        <section className="quick-actions-section">
          <a href="/manage-housings" className="quick-action-card">
            <i className="fa-solid fa-building"></i>
            <span>Manage Dorms</span>
          </a>

          <a href="/manage-bookings" className="quick-action-card">
            <i className="fa-solid fa-bed"></i>
            <span>Manage Bookings</span>
          </a>

          <a href="/manage-students" className="quick-action-card">
            <i className="fa-solid fa-users"></i>
            <span>Manage Residents</span>
          </a>

          <a href="/manage-maintenance" className="quick-action-card">
            <i className="fa-solid fa-screwdriver-wrench"></i>
            <span>Maintenance</span>
          </a>

          <a href="/manage-reviews" className="quick-action-card">
            <i className="fa-solid fa-star"></i>
            <span>Reviews</span>
          </a>

          <a href="/reports" className="quick-action-card">
            <i className="fa-solid fa-chart-pie"></i>
            <span>Reports</span>
          </a>
        </section>

        <section className="admin-dashboard-grid">
          <div className="admin-card">
            <div className="card-header">
              <h2>Recent Booking Requests</h2>
              <a href="/manage-bookings">View All</a>
            </div>

            <div className="booking-request-list">
              {recentBookings.length === 0 ? (
                <div className="empty-message">
                  <p>
                    {isLoading
                      ? "Loading booking requests..."
                      : "No booking requests yet."}
                  </p>
                </div>
              ) : (
                recentBookings.map((booking) => {
                  const bookingStatus = booking.booking_status || "Pending";
                  const statusClass = bookingStatus.toLowerCase();

                  return (
                    <div
                      className="booking-request-card"
                      key={booking.booking_id}
                    >
                      <div>
                        <h3>{booking.resident_name || "Resident"}</h3>
                        <p>
                          {booking.dorm_name || "Dorm"} •{" "}
                          {booking.room_type || "Room"} • Room{" "}
                          {booking.room_number || "-"}
                        </p>
                        <small>
                          Payment: {booking.payment_status || "Pending"}{" "}
                          {booking.created_at ? "• " + booking.created_at : ""}
                        </small>
                      </div>

                      <span className={`status-badge ${statusClass}`}>
                        {bookingStatus}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="admin-card">
            <div className="card-header">
              <h2>Recent Maintenance Requests</h2>
              <a href="/manage-maintenance">View All</a>
            </div>

            <div className="maintenance-list">
              {recentMaintenance.length === 0 ? (
                <div className="empty-message">
                  <p>
                    {isLoading
                      ? "Loading maintenance requests..."
                      : "No maintenance requests yet."}
                  </p>
                </div>
              ) : (
                recentMaintenance.map((request) => {
                  const requestStatus = request.request_status || "Pending";
                  const statusClass = getMaintenanceStatusClass(requestStatus);

                  return (
                    <div
                      className="maintenance-request-card"
                      key={request.request_id}
                    >
                      <div>
                        <h3>{request.request_title}</h3>
                        <p>
                          {request.resident_name || "Resident"} •{" "}
                          {request.dorm_name || "Dorm"}
                        </p>
                        <small>{request.request_date || ""}</small>
                      </div>

                      <span className={`status-badge ${statusClass}`}>
                        {requestStatus}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboardPage;