import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ManageBookingsPage.css";
import {
  bookingApi,
  documentApi,
  getArrayFromResponse,
  notificationApi,
} from "../api/api";

function ManageBookingsPage() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [sortOrder, setSortOrder] = useState("newest");

  const API_BASE_URL =
    process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");

    if (role !== "admin") {
      navigate("/login");
      return;
    }

    loadBookings();
  }, [navigate]);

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

  const getStatusClass = (status) => {
    return String(status || "Pending").toLowerCase();
  };

  const getBookingSortValue = (booking) => {
    const parsedDate = Date.parse(booking.created_at || "");

    if (!Number.isNaN(parsedDate)) {
      return parsedDate;
    }

    return Number(booking.booking_id || 0);
  };

  const getImageUrl = (image) => {
    if (!image) return "/images/aub1.jpg";

    if (String(image).startsWith("data:") || String(image).startsWith("http")) {
      return image;
    }

    if (
      String(image).startsWith("/storage/") ||
      String(image).startsWith("storage/") ||
      String(image).startsWith("/uploads/") ||
      String(image).startsWith("uploads/")
    ) {
      return getBackendFileUrl(image);
    }

    if (String(image).startsWith("/")) {
      return image;
    }

    return "/" + image;
  };

  const getBackendFileUrl = (filePath) => {
    if (!filePath) return "";

    const path = String(filePath);

    if (path.startsWith("data:") || path.startsWith("http")) {
      return path;
    }

    const cleanBaseUrl = API_BASE_URL.replace(/\/$/, "");
    const cleanPath = path.startsWith("/") ? path : "/" + path;

    return cleanBaseUrl + cleanPath;
  };

  const isImageFile = (filePath, fileType) => {
    const type = String(fileType || "").toLowerCase();
    const path = String(filePath || "").toLowerCase();

    return (
      type.startsWith("image/") ||
      path.endsWith(".jpg") ||
      path.endsWith(".jpeg") ||
      path.endsWith(".png") ||
      path.endsWith(".webp") ||
      path.startsWith("data:image")
    );
  };

  const getFileNameFromPath = (filePath) => {
    if (!filePath) return "No file uploaded";

    return String(filePath).split("/").pop() || "Booking document";
  };

  const getNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const getFirstDocument = (booking) => {
    if (Array.isArray(booking.documents) && booking.documents.length > 0) {
      return booking.documents[0];
    }

    if (booking.document) {
      return booking.document;
    }

    return {};
  };

  const getFirstPayment = (booking) => {
    if (Array.isArray(booking.payments) && booking.payments.length > 0) {
      return booking.payments[0];
    }

    if (booking.payment) {
      return booking.payment;
    }

    return {};
  };

  const getFirstImage = (dorm) => {
    const images = Array.isArray(dorm?.images) ? dorm.images : [];

    if (images.length === 0) return "";

    const firstImage = images[0];

    if (typeof firstImage === "string") {
      return firstImage;
    }

    return firstImage.image_url || firstImage.url || firstImage.data || "";
  };

  const normalizeBooking = (booking) => {
    const room = booking.room || {};
    const dorm = booking.dorm || room.dorm || {};
    const resident = booking.resident || {};
    const document = getFirstDocument(booking);
    const payment = getFirstPayment(booking);

    const filePath =
      booking.file_path ||
      booking.documentData ||
      document.file_path ||
      document.path ||
      "";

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
        `${resident.first_name || ""} ${resident.last_name || ""}`.trim() ||
        "Resident",

      email:
        booking.email ||
        booking.userEmail ||
        booking.studentEmail ||
        booking.residentEmail ||
        resident.email ||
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
        "Dorm Name",

      dorm_image:
        booking.dorm_image ||
        booking.housingImage ||
        dorm.image_url ||
        getFirstImage(dorm) ||
        "images/aub1.jpg",

      university_name:
        booking.university_name ||
        booking.university ||
        dorm.university_name ||
        dorm.university ||
        "-",

      city: booking.city || dorm.city || "",
      area: booking.area || booking.location || dorm.area || dorm.location || "-",

      room_id: booking.room_id || booking.roomId || room.room_id || room.id || "",
      room_number:
        booking.room_number || booking.roomNumber || room.room_number || "-",
      room_type: booking.room_type || booking.roomType || room.room_type || "-",
      room_price: Number(
        booking.room_price || booking.price || room.room_price || 0
      ),

      check_in_date:
        booking.check_in_date ||
        booking.checkInDate ||
        booking.moveInDate ||
        "-",

      check_out_date: booking.check_out_date || booking.checkOutDate || "-",
      total_price: Number(booking.total_price || booking.totalCost || 0),

      booking_status: formatStatus(booking.booking_status || booking.status),

      document_id:
        booking.document_id || document.document_id || document.id || "",

      document_status: formatStatus(
        booking.document_status ||
          booking.documentStatus ||
          document.document_status ||
          "Pending"
      ),

      document_type:
        booking.document_type ||
        booking.documentType ||
        document.document_type ||
        "Not specified",

      file_path: filePath,
      file_name:
        booking.file_name ||
        booking.documentName ||
        document.file_name ||
        getFileNameFromPath(filePath),
      file_type:
        booking.file_type ||
        booking.documentFileType ||
        document.file_type ||
        document.mime_type ||
        "",

      payment_status: formatStatus(
        booking.payment_status ||
          booking.paymentStatus ||
          payment.payment_status ||
          "Pending"
      ),

      payment_method:
        booking.payment_method ||
        booking.paymentMethod ||
        payment.payment_method ||
        "Not paid yet",

      admin_note: booking.admin_note || "",
      admin_id: booking.admin_id || null,

      created_at: booking.created_at || booking.createdAt || "-",
      updated_at: booking.updated_at || booking.updatedAt || "Not updated yet",
    };
  };

  const loadBookings = async () => {
    try {
      const response = await bookingApi.getBookings();
      const bookingsFromBackend = getArrayFromResponse(response);

      setBookings(bookingsFromBackend);
    } catch (error) {
      console.error("Failed to load admin bookings:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again as admin.");
        navigate("/login");
        return;
      }

      alert(error.message || "Could not load bookings from backend.");
    }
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
        resident_id: resident_id || null,
        title: title,
        message: message,
        notification_type: notification_type,
        is_read: false,
      });
    } catch (error) {
      console.warn("Notification was saved locally only:", error);
    }
  };

  const getDocumentForBooking = async (booking) => {
    if (booking.document_id) {
      return {
        document_id: booking.document_id,
        booking_id: booking.booking_id,
        file_path: booking.file_path,
        document_type: booking.document_type,
        document_status: booking.document_status,
      };
    }

    const response = await documentApi.getDocuments();
    const documents = getArrayFromResponse(response);

    return documents.find((document) => {
      return Number(document.booking_id) === Number(booking.booking_id);
    });
  };

  const buildDocumentPayload = (booking, document, status) => {
    return {
      booking_id: Number(booking.booking_id),
      file_path: document.file_path || booking.file_path || "",
      document_type:
        document.document_type || booking.document_type || "Booking Document",
      document_status: status,
    };
  };

  const buildBookingPayload = (booking, status) => {
    const adminId = localStorage.getItem("loggedInAdminId");

    return {
      resident_id: Number(booking.resident_id),
      room_id: Number(booking.room_id),
      check_in_date: booking.check_in_date,
      check_out_date: booking.check_out_date,
      total_price: Number(booking.total_price || 0),
      booking_status: status,
      admin_note: booking.admin_note || "",
      admin_id: adminId ? Number(adminId) : null,
    };
  };

  const approveDocument = async (bookingId) => {
    const booking = normalizedBookings.find((item) => {
      return Number(item.booking_id) === Number(bookingId);
    });

    if (!booking) {
      alert("Booking not found.");
      return;
    }

    try {
      const document = await getDocumentForBooking(booking);

      if (!document || !(document.document_id || document.id)) {
        alert("Document record was not found in the database.");
        return;
      }

      const documentId = document.document_id || document.id;

      await documentApi.updateDocument(
        documentId,
        buildDocumentPayload(booking, document, "approved")
      );

      await addNotification(
        booking.resident_id,
        "booking",
        "Document Approved",
        "Your document for " +
          booking.dorm_name +
          " has been approved. Your booking is ready for final approval.",
        booking.email
      );

      alert("Document approved successfully.");
      await loadBookings();
    } catch (error) {
      console.error("Failed to approve document:", error);
      alert(error.message || "Could not approve document.");
    }
  };

  const rejectDocument = async (bookingId) => {
    const booking = normalizedBookings.find((item) => {
      return Number(item.booking_id) === Number(bookingId);
    });

    if (!booking) {
      alert("Booking not found.");
      return;
    }

    try {
      const document = await getDocumentForBooking(booking);

      if (document && (document.document_id || document.id)) {
        const documentId = document.document_id || document.id;

        await documentApi.updateDocument(
          documentId,
          buildDocumentPayload(booking, document, "rejected")
        );
      }

      await bookingApi.updateBooking(
        bookingId,
        buildBookingPayload(booking, "rejected")
      );

      await addNotification(
        booking.resident_id,
        "booking",
        "Document Rejected",
        "Your document for " +
          booking.dorm_name +
          " has been rejected. Your booking request has also been rejected.",
        booking.email
      );

      alert("Document rejected. Booking has also been rejected.");
      await loadBookings();
    } catch (error) {
      console.error("Failed to reject document:", error);
      alert(error.message || "Could not reject document.");
    }
  };

  const approveBooking = async (bookingId) => {
    const booking = normalizedBookings.find((item) => {
      return Number(item.booking_id) === Number(bookingId);
    });

    if (!booking) {
      alert("Booking not found.");
      return;
    }

    if (booking.booking_status === "Cancelled") {
      alert("This booking was cancelled by the resident.");
      return;
    }

    if (booking.booking_status === "Approved") {
      alert("This booking is already approved.");
      return;
    }

    if (booking.document_status !== "Approved") {
      alert("Please approve the uploaded document before approving the booking.");
      return;
    }

    try {
      await bookingApi.updateBooking(
        bookingId,
        buildBookingPayload(booking, "approved")
      );

      await addNotification(
        booking.resident_id,
        "booking",
        "Booking Approved",
        "Your booking at " +
          booking.dorm_name +
          ", Room " +
          (booking.room_number || "-") +
          ", has been approved. You can now complete your payment.",
        booking.email
      );

      alert("Booking approved successfully.");
      await loadBookings();
    } catch (error) {
      console.error("Failed to approve booking:", error);
      alert(error.message || "Could not approve booking.");
    }
  };

  const rejectBooking = async (bookingId) => {
    const booking = normalizedBookings.find((item) => {
      return Number(item.booking_id) === Number(bookingId);
    });

    if (!booking) {
      alert("Booking not found.");
      return;
    }

    try {
      if (booking.document_status === "Pending") {
        const document = await getDocumentForBooking(booking);

        if (document && (document.document_id || document.id)) {
          const documentId = document.document_id || document.id;

          await documentApi.updateDocument(
            documentId,
            buildDocumentPayload(booking, document, "rejected")
          );
        }
      }

      await bookingApi.updateBooking(
        bookingId,
        buildBookingPayload(booking, "rejected")
      );

      await addNotification(
        booking.resident_id,
        "booking",
        "Booking Rejected",
        "Your booking request at " + booking.dorm_name + " has been rejected.",
        booking.email
      );

      alert("Booking rejected successfully.");
      await loadBookings();
    } catch (error) {
      console.error("Failed to reject booking:", error);
      alert(error.message || "Could not reject booking.");
    }
  };

  const deleteBooking = async (bookingId) => {
    const ok = window.confirm("Are you sure you want to delete this booking?");
    if (!ok) return;

    try {
      await bookingApi.deleteBooking(bookingId);

      alert("Booking deleted successfully.");
      await loadBookings();
    } catch (error) {
      console.error("Failed to delete booking:", error);
      alert(
        error.message ||
          "Could not delete booking. This booking may have related documents or payments."
      );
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

  const normalizedBookings = bookings.map(normalizeBooking);

  const sortedBookings = [...normalizedBookings].sort((first, second) => {
    const firstValue = getBookingSortValue(first);
    const secondValue = getBookingSortValue(second);

    if (sortOrder === "oldest") {
      return firstValue - secondValue;
    }

    return secondValue - firstValue;
  });

  const approvedCount = normalizedBookings.filter(
    (b) => b.booking_status === "Approved"
  ).length;

  const pendingCount = normalizedBookings.filter(
    (b) => b.booking_status === "Pending"
  ).length;

  const rejectedCount = normalizedBookings.filter(
    (b) => b.booking_status === "Rejected"
  ).length;

  const cancelledCount = normalizedBookings.filter(
    (b) => b.booking_status === "Cancelled"
  ).length;

  return (
    <div className="manage-bookings-page bookings-layout">
      <aside className="bookings-sidebar admin-sidebar">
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
            <Link to="/manage-bookings" className="active">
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
            <Link to="/manage-reviews">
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

      <main className="bookings-main">
        <div className="bookings-topbar">
          <div>
            <h1>Manage Bookings</h1>
            <p>
              Review booking requests, uploaded documents, and approve or reject
              requests.
            </p>
          </div>

          <div className="booking-sort-control">
            <label htmlFor="bookingSort">
              <i className="fa-solid fa-arrow-down-wide-short"></i>
              Sort Bookings
            </label>

            <select
              id="bookingSort"
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        <section className="booking-stats">
          <div className="stat-card">
            <h3>{normalizedBookings.length}</h3>
            <p>Total Bookings</p>
          </div>

          <div className="stat-card">
            <h3>{approvedCount}</h3>
            <p>Approved</p>
          </div>

          <div className="stat-card">
            <h3>{pendingCount}</h3>
            <p>Pending</p>
          </div>

          <div className="stat-card">
            <h3>{rejectedCount}</h3>
            <p>Rejected</p>
          </div>

          <div className="stat-card">
            <h3>{cancelledCount}</h3>
            <p>Cancelled</p>
          </div>
        </section>

        {normalizedBookings.length === 0 ? (
          <div className="empty-bookings">
            <h3>No bookings found</h3>
            <p>No resident booking requests have been submitted yet.</p>
          </div>
        ) : (
          <section className="booking-list">
            {sortedBookings.map((booking) => {
              const bookingId = booking.booking_id;
              const bookingStatus = booking.booking_status;
              const documentStatus = booking.document_status;
              const paymentStatus = booking.payment_status;
              const documentUrl = getBackendFileUrl(booking.file_path);
              const documentIsImage = isImageFile(
                booking.file_path,
                booking.file_type
              );

              return (
                <div className="booking-card" key={bookingId}>
                  <div className="booking-card-left">
                    <img
                      src={getImageUrl(booking.dorm_image)}
                      alt={booking.dorm_name || "Dorm"}
                    />
                  </div>

                  <div className="booking-card-middle">
                    <div className="booking-title-row">
                      <h2>{booking.dorm_name || "Dorm Name"}</h2>
                      <span className={`status-badge ${getStatusClass(bookingStatus)}`}>
                        {bookingStatus}
                      </span>
                    </div>

                    <div className="booking-info-grid">
                      <p>
                        <i className="fa-solid fa-user"></i>{" "}
                        <strong>Resident:</strong> {booking.resident_name}
                      </p>

                      <p>
                        <i className="fa-solid fa-envelope"></i>{" "}
                        <strong>Email:</strong> {booking.email}
                      </p>

                      <p>
                        <i className="fa-solid fa-location-dot"></i>{" "}
                        <strong>Location:</strong>{" "}
                        {booking.area || booking.city || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-door-open"></i>{" "}
                        <strong>Room Number:</strong>{" "}
                        {booking.room_number || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-bed"></i>{" "}
                        <strong>Room Type:</strong> {booking.room_type || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-dollar-sign"></i>{" "}
                        <strong>Price/month:</strong> ${booking.room_price || 0}
                      </p>

                      <p>
                        <i className="fa-solid fa-money-bill"></i>{" "}
                        <strong>Total Cost:</strong> ${booking.total_price || 0}
                      </p>

                      <p>
                        <i className="fa-solid fa-calendar-check"></i>{" "}
                        <strong>Check-in:</strong> {booking.check_in_date || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-calendar-xmark"></i>{" "}
                        <strong>Check-out:</strong>{" "}
                        {booking.check_out_date || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-clock"></i>{" "}
                        <strong>Submitted:</strong> {booking.created_at || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-clock-rotate-left"></i>{" "}
                        <strong>Updated:</strong>{" "}
                        {booking.updated_at || "Not updated yet"}
                      </p>

                      <p>
                        <i className="fa-solid fa-credit-card"></i>{" "}
                        <strong>Payment Status:</strong> {paymentStatus}
                      </p>
                    </div>

                    <div className="document-box">
                      <h3>
                        <i className="fa-solid fa-file-lines"></i> Booking Document
                      </h3>

                      <p>
                        <strong>Document Type:</strong>{" "}
                        {booking.document_type || "Not specified"}
                      </p>

                      <p>
                        <strong>File Name:</strong>{" "}
                        {booking.file_name || "No file uploaded"}
                      </p>

                      {booking.file_path ? (
                        <div className="booking-document-view">
                          {documentIsImage ? (
                            <a
                              href={documentUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={documentUrl}
                                alt={booking.file_name || "Booking Document"}
                              />
                            </a>
                          ) : (
                            <a
                              href={documentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="download-document-btn"
                            >
                              <i className="fa-solid fa-download"></i>
                              Download / Review Document
                            </a>
                          )}
                        </div>
                      ) : (
                        <p className="missing-document">
                          No stored document file found.
                        </p>
                      )}

                      <p>
                        <strong>Document Status:</strong>{" "}
                        <span
                          className={`document-status ${getStatusClass(
                            documentStatus
                          )}`}
                        >
                          {documentStatus}
                        </span>
                      </p>

                      <div className="document-actions">
                        {documentStatus === "Pending" &&
                        bookingStatus === "Pending" ? (
                          <>
                            <button
                              className="approve-doc-btn"
                              onClick={() => approveDocument(bookingId)}
                            >
                              Approve Document
                            </button>

                            <button
                              className="reject-doc-btn"
                              onClick={() => rejectDocument(bookingId)}
                            >
                              Reject Document
                            </button>
                          </>
                        ) : (
                          <button className="disabled-btn" disabled>
                            Document {documentStatus}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="booking-card-right">
                    <div className="booking-actions">
                      {bookingStatus === "Pending" && (
                        <>
                          <button
                            className="approve-btn"
                            onClick={() => approveBooking(bookingId)}
                          >
                            Approve Booking
                          </button>

                          <button
                            className="reject-btn"
                            onClick={() => rejectBooking(bookingId)}
                          >
                            Reject Booking
                          </button>
                        </>
                      )}

                      {bookingStatus === "Approved" && (
                        <button className="disabled-btn" disabled>
                          Booking Approved
                        </button>
                      )}

                      {bookingStatus === "Rejected" && (
                        <button className="disabled-btn" disabled>
                          Booking Rejected
                        </button>
                      )}

                      {bookingStatus === "Cancelled" && (
                        <button className="disabled-btn" disabled>
                          Cancelled by Resident
                        </button>
                      )}

                      <Link
                        to={`/housing-details?id=${booking.dorm_id}`}
                        className="view-btn"
                      >
                        View Dorm
                      </Link>

                      <button
                        className="delete-btn"
                        onClick={() => deleteBooking(bookingId)}
                      >
                        Delete
                      </button>
                    </div>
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

export default ManageBookingsPage;