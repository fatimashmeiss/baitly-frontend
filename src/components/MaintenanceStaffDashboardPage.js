import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./MaintenanceStaffDashboardPage.css";
import {
  apiRequest,
  getArrayFromResponse,
  notificationApi,
} from "../api/api";

function MaintenanceStaffDashboardPage() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [activeView, setActiveView] = useState("requests");
  const [expandedRequestIds, setExpandedRequestIds] = useState({});

  const loggedInMaintenanceId =
    localStorage.getItem("loggedInMaintenanceId") ||
    localStorage.getItem("maintenance_id") ||
    "";

  const loggedInStaffName =
    localStorage.getItem("loggedInUser") || "Maintenance Staff";

  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");

    if (
      role !== "maintenance_staff" &&
      role !== "maintenance" &&
      !loggedInMaintenanceId
    ) {
      navigate("/login");
      return;
    }

    loadRequests();

    const refreshRequests = () => {
      loadRequests(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshRequests();
      }
    };

    window.addEventListener("focus", refreshRequests);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshRequests();
      }
    }, 5000);

    return () => {
      window.removeEventListener("focus", refreshRequests);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(refreshInterval);
    };
  }, [navigate, loggedInMaintenanceId]);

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
    const value = String(status || "Pending").trim().toLowerCase();

    if (value === "pending") return "Pending";
    if (value === "in_progress") return "In Progress";
    if (value === "in progress") return "In Progress";
    if (value === "completed") return "Resolved";
    if (value === "resolved") return "Resolved";

    return status || "Pending";
  };

  const normalizePriority = (priorityValue) => {
    const value = String(priorityValue || "Medium").trim().toLowerCase();

    if (value === "low") return "Low";
    if (value === "high") return "High";
    if (value === "urgent") return "Urgent";

    return "Medium";
  };

  const parseRequestDescription = (request) => {
    const fullText = String(
      request.issue_description ||
        request.request_description ||
        request.description ||
        ""
    );

    const lines = fullText.split("\n");

    const getLineValue = (label) => {
      const line = lines.find((item) => {
        return item.toLowerCase().startsWith(label.toLowerCase() + ":");
      });

      if (!line) return "";

      return line.substring(line.indexOf(":") + 1).trim();
    };

    const parsedTitle =
      request.request_title || request.title || getLineValue("Title");

    const parsedCategory =
      request.maintenance_category ||
      request.category ||
      request.issueType ||
      getLineValue("Category");

    const parsedPriority =
      request.priority ||
      request.request_priority ||
      getLineValue("Priority") ||
      "Medium";

    const parsedDescription =
      request.description || getLineValue("Description") || fullText;

    return {
      parsedTitle: parsedTitle || "Maintenance Request",
      parsedCategory: parsedCategory || "-",
      parsedPriority: normalizePriority(parsedPriority),
      parsedDescription: parsedDescription || "-",
      fullDescription: fullText || "-",
    };
  };


  const getResidentDisplayName = (resident, residentUser = {}) => {
    const firstName =
      resident.first_name || resident.firstName || residentUser.first_name || "";
    const lastName =
      resident.last_name || resident.lastName || residentUser.last_name || "";

    const fullName =
      resident.full_name ||
      resident.fullName ||
      resident.name ||
      residentUser.full_name ||
      residentUser.fullName ||
      residentUser.name ||
      `${firstName} ${lastName}`.trim();

    return fullName || "";
  };

  const normalizeRequest = (request) => {
    const booking = request.booking || {};
    const room = request.room || booking.room || {};
    const dorm = request.dorm || booking.dorm || room.dorm || {};
    const resident = request.resident || booking.resident || {};
    const residentUser = resident.user || {};

    const staff =
      request.staff ||
      request.maintenance_staff ||
      request.maintenanceStaff ||
      {};

    const parsed = parseRequestDescription(request);

    const backendId =
      request.maintenance_request_id || request.request_id || request.id;

    const assignedStaffId =
      request.staff_id ||
      request.staffId ||
      request.maintenance_id ||
      staff.staff_id ||
      staff.maintenance_id ||
      "";

    const staffFirstName =
      staff.first_name || staff.firstName || staff.name?.split(" ")?.[0] || "";

    const staffLastName =
      staff.last_name ||
      staff.lastName ||
      staff.name?.split(" ")?.slice(1).join(" ") ||
      "";

    const staffFullName =
      request.assigned_staff_name ||
      request.staff_name ||
      staff.full_name ||
      staff.fullName ||
      staff.name ||
      `${staffFirstName} ${staffLastName}`.trim();

    return {
      ...request,

      request_id: backendId,
      maintenance_request_id: backendId,

      booking_id: request.booking_id || request.bookingId || booking.booking_id,

      staff_id: assignedStaffId || null,
      maintenance_id: assignedStaffId || null,
      assigned_staff_name: staffFullName || "",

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
        getResidentDisplayName(resident, residentUser) ||
        (resident.resident_id ? `Resident #${resident.resident_id}` : "Resident"),

      email:
        request.email ||
        request.residentEmail ||
        request.userEmail ||
        request.studentEmail ||
        resident.email ||
        residentUser.email ||
        "-",

      dorm_id:
        request.dorm_id ||
        request.housingId ||
        dorm.dorm_id ||
        dorm.id ||
        room.dorm_id,

      dorm_name:
        request.dorm_name ||
        request.housingName ||
        dorm.dorm_name ||
        dorm.name ||
        "-",

      room_id: request.room_id || request.roomId || room.room_id || room.id || "",

      room_number:
        request.room_number || request.roomNumber || room.room_number || "-",

      room_type:
        request.room_type || request.roomType || room.room_type || "-",

      request_title: parsed.parsedTitle,
      maintenance_category: parsed.parsedCategory,
      issue_description: parsed.parsedDescription,
      priority: parsed.parsedPriority,

      request_description:
        request.request_description || parsed.fullDescription || "-",

      request_status: formatStatus(request.request_status || request.status),

      request_date:
        request.request_date ||
        request.submittedDate ||
        request.created_at ||
        request.createdAt ||
        request.date ||
        "-",

      updated_at: request.updated_at || request.updatedAt || "Not updated yet",

      images: Array.isArray(request.images)
        ? request.images.map((image) => {
            return {
              ...image,
              image_id:
                image.image_id || Date.now() + Math.floor(Math.random() * 1000),
              dorm_id: image.dorm_id || null,
              room_id: image.room_id || null,
              maintenance_request_id: backendId,
              image_url: image.image_url || image.data || "",
              uploaded_at:
                image.uploaded_at ||
                request.request_date ||
                request.submittedDate ||
                "",
            };
          })
        : [],
    };
  };

  const getStatusClass = (status) => {
    const formattedStatus = formatStatus(status);

    if (formattedStatus === "Pending") return "pending";
    if (formattedStatus === "In Progress") return "progress";
    if (formattedStatus === "Resolved") return "resolved";

    return "pending";
  };

  const getPriorityClass = (priority) => {
    const value = normalizePriority(priority);

    if (value === "Low") return "low";
    if (value === "High") return "high";
    if (value === "Urgent") return "urgent";

    return "medium";
  };

  const isRequestAssignedToMe = (request) => {
    return (
      Number(request.staff_id || request.maintenance_id || 0) ===
      Number(loggedInMaintenanceId || 0)
    );
  };

  const isRequestAssignedToOtherStaff = (request) => {
    const assignedStaffId = request.staff_id || request.maintenance_id;

    return (
      assignedStaffId &&
      Number(assignedStaffId) !== Number(loggedInMaintenanceId || 0)
    );
  };

  const isRequestAvailable = (request) => {
    return (
      request.request_status === "Pending" &&
      !request.staff_id &&
      !request.maintenance_id
    );
  };

  const getAssignedStaffText = (request) => {
    if (!request.staff_id && !request.maintenance_id) {
      return "Not taken yet";
    }

    if (isRequestAssignedToMe(request)) {
      return `${loggedInStaffName} (You)`;
    }

    return (
      request.assigned_staff_name ||
      `Maintenance Staff #${request.staff_id || request.maintenance_id}`
    );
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

  const loadRequests = async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }

    try {
      const response = await apiRequest("/api/maintenance-requests");
      const backendRequests = getArrayFromResponse(response);
      setRequests(backendRequests);
    } catch (error) {
      console.error("Failed to load maintenance requests:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again as maintenance staff.");
        navigate("/login");
        return;
      }

      setRequests([]);
    }

    if (showLoading) {
      setIsLoading(false);
    }
  };

  const takeRequest = async (request) => {
    if (!loggedInMaintenanceId) {
      alert("Maintenance staff account not found. Please login again.");
      navigate("/login");
      return;
    }

    setIsUpdating(true);

    try {
      await apiRequest(
        `/api/maintenance-requests/${request.maintenance_request_id}/claim`,
        {
          method: "PUT",
          body: JSON.stringify({
            staff_id: Number(loggedInMaintenanceId),
            maintenance_id: Number(loggedInMaintenanceId),
          }),
        }
      );

      await addNotification(
        request.resident_id,
        "maintenance",
        "Maintenance Request In Progress",
        `Your maintenance request "${
          request.request_title || "Maintenance Request"
        }" for ${request.dorm_name || "your dorm"}, Room ${
          request.room_number || "-"
        }, has been taken by maintenance staff and is now in progress.`,
        request.email
      );

      alert("Request taken successfully.");
      await loadRequests();
      setActiveView("assigned");
    } catch (error) {
      console.error("Failed to take request:", error);
      alert(
        error.message ||
          "Could not take this request. It may have already been taken."
      );
    }

    setIsUpdating(false);
  };

  const markResolved = async (request) => {
    if (!loggedInMaintenanceId) {
      alert("Maintenance staff account not found. Please login again.");
      navigate("/login");
      return;
    }

    setIsUpdating(true);

    try {
      await apiRequest(
        `/api/maintenance-requests/${request.maintenance_request_id}/complete`,
        {
          method: "PUT",
          body: JSON.stringify({
            staff_id: Number(loggedInMaintenanceId),
            maintenance_id: Number(loggedInMaintenanceId),
          }),
        }
      );

      await addNotification(
        request.resident_id,
        "maintenance",
        "Maintenance Request Resolved",
        `Your maintenance request "${
          request.request_title || "Maintenance Request"
        }" for ${request.dorm_name || "your dorm"}, Room ${
          request.room_number || "-"
        }, has been resolved.`,
        request.email
      );

      alert("Request marked as resolved.");
      await loadRequests();
      setActiveView("assigned");
    } catch (error) {
      console.error("Failed to resolve request:", error);
      alert(error.message || "Could not mark this request as resolved.");
    }

    setIsUpdating(false);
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

  const normalizedRequests = requests
    .map(normalizeRequest)
    .filter((request) => request.maintenance_request_id)
    .sort((a, b) => {
      return (
        Number(b.maintenance_request_id || 0) -
        Number(a.maintenance_request_id || 0)
      );
    });

  const assignedRequests = normalizedRequests.filter((request) => {
    return isRequestAssignedToMe(request);
  });

  const availableCount = normalizedRequests.filter(isRequestAvailable).length;

  const assignedCount = assignedRequests.length;

  const assignedActiveCount = assignedRequests.filter((request) => {
    return request.request_status !== "Resolved";
  }).length;

  const inProgressCount = normalizedRequests.filter(
    (request) => request.request_status === "In Progress"
  ).length;

  const resolvedCount = normalizedRequests.filter(
    (request) => request.request_status === "Resolved"
  ).length;

  const urgentCount = normalizedRequests.filter(
    (request) => normalizePriority(request.priority) === "Urgent"
  ).length;

  const shownRequests =
    activeView === "assigned" ? assignedRequests : normalizedRequests;


  const toggleRequestDetails = (requestId) => {
    setExpandedRequestIds((previous) => ({
      ...previous,
      [requestId]: !previous[requestId],
    }));
  };

  const renderRequestCard = (request) => {
    const requestId = request.maintenance_request_id;
    const requestStatus = request.request_status || "Pending";
    const priority = normalizePriority(request.priority || "Medium");
    const isAvailable = isRequestAvailable(request);
    const isMine = isRequestAssignedToMe(request);
    const isTakenByOther = isRequestAssignedToOtherStaff(request);
    const isExpanded = !!expandedRequestIds[requestId];

    return (
      <div className="staff-request-card" key={requestId}>
        <div className="request-card-header">
          <div>
            <h2>{request.request_title || "Maintenance Request"}</h2>
            <div className="request-short-line">
              <span>
                <i className="fa-solid fa-user"></i>
                {request.resident_name || "Resident"}
              </span>

              <span>
                <i className="fa-solid fa-building"></i>
                {request.dorm_name || "-"}
              </span>

              <span>
                <i className="fa-solid fa-door-open"></i>
                Room {request.room_number || "-"}
              </span>
            </div>
          </div>

          <div className="request-badges">
            <span className={`priority ${getPriorityClass(priority)}`}>
              {priority}
            </span>

            <span className={`status-badge ${getStatusClass(requestStatus)}`}>
              {requestStatus}
            </span>
          </div>
        </div>

        <div className="request-summary-grid">
          <span>
            <i className="fa-solid fa-user-gear"></i>
            <strong>Taken By:</strong> {getAssignedStaffText(request)}
          </span>

          <span>
            <i className="fa-solid fa-screwdriver-wrench"></i>
            <strong>Category:</strong> {request.maintenance_category || "-"}
          </span>

          <span>
            <i className="fa-solid fa-calendar-days"></i>
            <strong>Submitted:</strong> {request.request_date || "-"}
          </span>
        </div>

        <button
          type="button"
          className="details-toggle-btn"
          onClick={() => toggleRequestDetails(requestId)}
        >
          <span>{isExpanded ? "Hide Details" : "View Details"}</span>
          <i
            className={`fa-solid ${
              isExpanded ? "fa-chevron-up" : "fa-chevron-down"
            }`}
          ></i>
        </button>

        {isExpanded && (
          <div className="request-details-panel">
            <div className="request-description-box">
              <h3>Issue Description</h3>
              <p>{request.issue_description || "-"}</p>
            </div>

            <div className="request-info-grid">
              <span>
                <i className="fa-solid fa-envelope"></i>
                <strong>Email:</strong> {request.email || "-"}
              </span>

              <span>
                <i className="fa-solid fa-bed"></i>
                <strong>Room Type:</strong> {request.room_type || "-"}
              </span>

              <span>
                <i className="fa-solid fa-clock-rotate-left"></i>
                <strong>Updated:</strong> {request.updated_at || "Not updated yet"}
              </span>

              <span>
                <i className="fa-solid fa-image"></i>
                <strong>Images:</strong>{" "}
                {request.images.length > 0
                  ? `${request.images.length} uploaded`
                  : "No image uploaded"}
              </span>
            </div>

            {Array.isArray(request.images) && request.images.length > 0 && (
              <div className="maintenance-image-gallery">
                {request.images.map((image) => (
                  <img
                    key={image.image_id}
                    src={image.image_url}
                    alt="Maintenance"
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="request-actions">
          {isAvailable && (
            <button
              className="progress-btn"
              onClick={() => takeRequest(request)}
              disabled={isUpdating}
            >
              Take Request
            </button>
          )}

          {isMine && requestStatus !== "Resolved" && (
            <button
              className="complete-btn"
              onClick={() => markResolved(request)}
              disabled={isUpdating}
            >
              Mark Resolved
            </button>
          )}

          {isMine && requestStatus === "Resolved" && (
            <button className="disabled-btn" disabled>
              Resolved By You
            </button>
          )}

          {isTakenByOther && requestStatus !== "Resolved" && (
            <button className="disabled-btn" disabled>
              Taken / In Progress
            </button>
          )}

          {!isAvailable &&
            !isMine &&
            !isTakenByOther &&
            requestStatus === "Resolved" && (
              <button className="disabled-btn" disabled>
                Resolved
              </button>
            )}
        </div>
      </div>
    );
  };

  return (
    <div className="maintenance-staff-page maintenance-layout">
      <aside className="maintenance-sidebar staff-sidebar">
        <div className="sidebar-logo">
          <h2>Baitly | بيتٌ لي</h2>
          <p>Maintenance Panel</p>
        </div>

        <ul className="sidebar-menu">
          <li>
            <Link
              to="/maintenance-staff-dashboard"
              className={activeView === "requests" ? "active" : ""}
              onClick={(event) => {
                event.preventDefault();
                setActiveView("requests");
              }}
            >
              <i className="fa-solid fa-screwdriver-wrench"></i> Requests
            </Link>
          </li>

          <li>
            <Link
              to="/maintenance-staff-dashboard"
              className={activeView === "assigned" ? "active" : ""}
              onClick={(event) => {
                event.preventDefault();
                setActiveView("assigned");
              }}
            >
              <i className="fa-solid fa-list-check"></i> Assigned Requests
            </Link>
          </li>

          <li>
            <button type="button" className="logout-link" onClick={logout}>
              <i className="fa-solid fa-right-from-bracket"></i> Logout
            </button>
          </li>
        </ul>
      </aside>

      <main className="maintenance-main">
        <div className="maintenance-topbar">
          <div>
            <span className="eyebrow-text">Maintenance Staff</span>
            <h1>
              {activeView === "assigned"
                ? "Assigned Requests"
                : "Maintenance Requests"}
            </h1>
            <p>
              {isLoading
                ? "Loading maintenance requests..."
                : activeView === "assigned"
                ? "View the requests that you have taken and are responsible for."
                : "View all requests, take available ones, and check requests taken by other staff."}
            </p>
          </div>

          <div className="staff-name-box">
            <i className="fa-solid fa-user-gear"></i>
            <span>{loggedInStaffName}</span>
          </div>
        </div>

        <section className="maintenance-stats">
          <div className="maintenance-stat-card">
            <div className="stat-icon total-icon">
              <i className="fa-solid fa-list"></i>
            </div>
            <div>
              <h3>{normalizedRequests.length}</h3>
              <p>Total</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon available-icon">
              <i className="fa-solid fa-hand"></i>
            </div>
            <div>
              <h3>{availableCount}</h3>
              <p>Available</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon assigned-icon">
              <i className="fa-solid fa-user-check"></i>
            </div>
            <div>
              <h3>{assignedCount}</h3>
              <p>Assigned To Me</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon active-icon">
              <i className="fa-solid fa-spinner"></i>
            </div>
            <div>
              <h3>{assignedActiveCount}</h3>
              <p>My Active</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon progress-icon">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h3>{inProgressCount}</h3>
              <p>In Progress</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon urgent-icon">
              <i className="fa-solid fa-triangle-exclamation"></i>
            </div>
            <div>
              <h3>{urgentCount}</h3>
              <p>Urgent</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon resolved-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <div>
              <h3>{resolvedCount}</h3>
              <p>Resolved</p>
            </div>
          </div>
        </section>

        {shownRequests.length === 0 ? (
          <div className="empty-requests">
            <div className="empty-icon">
              <i className="fa-solid fa-screwdriver-wrench"></i>
            </div>

            <h3>
              {activeView === "assigned"
                ? "No assigned requests yet"
                : "No maintenance requests found"}
            </h3>

            <p>
              {isLoading
                ? "Loading requests..."
                : activeView === "assigned"
                ? "Take an available request from the Requests page first."
                : "No resident maintenance requests have been submitted yet."}
            </p>
          </div>
        ) : (
          <section className="request-list">
            {shownRequests.map((request) => renderRequestCard(request))}
          </section>
        )}
      </main>
    </div>
  );
}

export default MaintenanceStaffDashboardPage;