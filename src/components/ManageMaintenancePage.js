import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ManageMaintenancePage.css";
import {
  apiRequest,
  getArrayFromResponse,
  notificationApi,
} from "../api/api";

function ManageMaintenancePage() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [expandedRequestIds, setExpandedRequestIds] = useState({});

  useEffect(() => {
    const role = localStorage.getItem("loggedInRole");

    if (role !== "admin") {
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
  }, [navigate]);

  const getNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const getLocalMaintenanceRequests = () => {
    return JSON.parse(localStorage.getItem("maintenanceRequests")) || [];
  };

  const saveLocalMaintenanceRequests = (items) => {
    localStorage.setItem("maintenanceRequests", JSON.stringify(items));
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

  const convertStatusToBackend = (status) => {
    const value = String(status || "pending").trim().toLowerCase();

    if (value === "pending") return "pending";
    if (value === "in progress") return "in_progress";
    if (value === "in_progress") return "in_progress";
    if (value === "resolved") return "resolved";
    if (value === "completed") return "resolved";

    return "pending";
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

  const getRequestText = (request) => {
    return String(
      request.issue_description ||
        request.request_description ||
        request.description ||
        request.title ||
        request.request_title ||
        ""
    )
      .trim()
      .toLowerCase();
  };

  const getRequestIdentity = (request) => {
    return `${request.booking_id || request.bookingId || ""}|${getRequestText(
      request
    )}`;
  };

  const mergeMaintenanceRequests = (backendItems, localItems) => {
    const merged = backendItems.map((backendRequest) => {
      const backendKey = getRequestIdentity(backendRequest);

      const matchingLocal = localItems.find((localRequest) => {
        return getRequestIdentity(localRequest) === backendKey;
      });

      if (!matchingLocal) {
        return backendRequest;
      }

      const backendId =
        backendRequest.maintenance_request_id ||
        backendRequest.request_id ||
        backendRequest.id;

      return {
        ...matchingLocal,
        ...backendRequest,

        maintenance_request_id: backendId,
        request_id: backendId,

        images: matchingLocal.images || [],
        imageName: matchingLocal.imageName || "",

        category:
          backendRequest.maintenance_category ||
          matchingLocal.category ||
          matchingLocal.issueType ||
          "",

        priority:
          backendRequest.priority ||
          matchingLocal.priority ||
          matchingLocal.request_priority ||
          "Medium",

        title:
          backendRequest.request_title ||
          matchingLocal.title ||
          matchingLocal.request_title ||
          "Maintenance Request",
      };
    });

    return merged;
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
      const localRequests = getLocalMaintenanceRequests();

      setRequests(mergeMaintenanceRequests(backendRequests, localRequests));
    } catch (error) {
      console.error("Failed to load maintenance requests:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again as admin.");
        navigate("/login");
        return;
      }

      setRequests([]);
    }

    if (showLoading) {
      setIsLoading(false);
    }
  };

  const getAssignedStaffName = (request) => {
    const staff =
      request.staff ||
      request.maintenance_staff ||
      request.maintenanceStaff ||
      {};

    const firstName =
      staff.first_name || staff.firstName || staff.name?.split(" ")?.[0] || "";

    const lastName =
      staff.last_name ||
      staff.lastName ||
      staff.name?.split(" ")?.slice(1).join(" ") ||
      "";

    const fullName =
      request.assigned_staff_name ||
      request.staff_name ||
      staff.full_name ||
      staff.fullName ||
      staff.name ||
      `${firstName} ${lastName}`.trim();

    if (fullName) return fullName;

    const staffId =
      request.staff_id ||
      request.staffId ||
      request.maintenance_id ||
      staff.staff_id ||
      staff.maintenance_id;

    if (staffId) return `Maintenance Staff #${staffId}`;

    return "Not assigned";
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
    const parsed = parseRequestDescription(request);

    const backendId =
      request.maintenance_request_id || request.request_id || request.id;

    const assignedStaffId =
      request.staff_id ||
      request.staffId ||
      request.maintenance_id ||
      request.staff?.staff_id ||
      request.maintenanceStaff?.staff_id ||
      null;

    return {
      ...request,

      request_id: backendId,
      maintenance_request_id: backendId,

      booking_id: request.booking_id || request.bookingId || booking.booking_id,

      staff_id: assignedStaffId,
      maintenance_id: assignedStaffId,
      assigned_staff_name: getAssignedStaffName(request),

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

  const buildUpdatePayload = (request, newStatus) => {
    const payload = {
      booking_id: Number(request.booking_id),
      request_title: request.request_title || "Maintenance Request",
      maintenance_category: request.maintenance_category || "General",
      priority: normalizePriority(request.priority),
      issue_description:
        request.issue_description || request.request_description || "-",
      request_description:
        request.request_description ||
        request.issue_description ||
        "-",
      request_status: convertStatusToBackend(newStatus),
    };

    if (request.staff_id || request.maintenance_id) {
      payload.staff_id = Number(request.staff_id || request.maintenance_id);
      payload.maintenance_id = Number(request.staff_id || request.maintenance_id);
    }

    return payload;
  };

  const updateLocalRequestStatus = (request, newStatus) => {
    const localRequests = getLocalMaintenanceRequests();
    const requestIdentity = getRequestIdentity(request);

    const updatedLocalRequests = localRequests.map((localRequest) => {
      const sameIdentity = getRequestIdentity(localRequest) === requestIdentity;

      if (sameIdentity) {
        return {
          ...localRequest,
          request_status: newStatus,
          status: newStatus,
          priority: normalizePriority(request.priority),
          updated_at: formatDateToday(),
          updatedAt: formatDateToday(),
        };
      }

      return localRequest;
    });

    saveLocalMaintenanceRequests(updatedLocalRequests);
  };

  const updateRequestStatus = async (requestId, newStatus) => {
    const normalizedRequests = requests.map(normalizeRequest);

    const request = normalizedRequests.find((item) => {
      return Number(item.maintenance_request_id) === Number(requestId);
    });

    if (!request) {
      alert("Maintenance request not found on the page.");
      return;
    }

    setIsUpdating(true);

    try {
      await apiRequest(`/api/maintenance-requests/${request.maintenance_request_id}`, {
        method: "PUT",
        body: JSON.stringify(buildUpdatePayload(request, newStatus)),
      });

      updateLocalRequestStatus(request, newStatus);

      let title = "";
      let message = "";

      if (newStatus === "In Progress") {
        title = "Maintenance Request In Progress";
        message = `Your maintenance request "${
          request.request_title || "Maintenance Request"
        }" for ${request.dorm_name || "your dorm"}, Room ${
          request.room_number || "-"
        }, is now in progress.`;
      }

      if (newStatus === "Resolved") {
        title = "Maintenance Request Resolved";
        message = `Your maintenance request "${
          request.request_title || "Maintenance Request"
        }" for ${request.dorm_name || "your dorm"}, Room ${
          request.room_number || "-"
        }, has been resolved.`;
      }

      await addNotification(
        request.resident_id,
        "maintenance",
        title,
        message,
        request.email
      );

      alert("Maintenance request status updated successfully.");
      await loadRequests();
    } catch (error) {
      console.error("Failed to update maintenance request:", error);
      alert(error.message || "Could not update maintenance request.");
    }

    setIsUpdating(false);
  };

  const deleteRequest = async (requestId) => {
    const ok = window.confirm(
      "Are you sure you want to delete this maintenance request?"
    );

    if (!ok) return;

    setIsUpdating(true);

    try {
      await apiRequest(`/api/maintenance-requests/${requestId}`, {
        method: "DELETE",
      });

      const updatedLocalRequests = getLocalMaintenanceRequests().filter(
        (localRequest) => {
          const normalized = normalizeRequest(localRequest);
          return Number(normalized.request_id) !== Number(requestId);
        }
      );

      saveLocalMaintenanceRequests(updatedLocalRequests);

      alert("Maintenance request deleted successfully.");
      await loadRequests();
    } catch (error) {
      console.error("Failed to delete maintenance request:", error);
      alert(error.message || "Could not delete maintenance request.");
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

  const pendingCount = normalizedRequests.filter(
    (request) => request.request_status === "Pending"
  ).length;

  const progressCount = normalizedRequests.filter(
    (request) => request.request_status === "In Progress"
  ).length;

  const resolvedCount = normalizedRequests.filter(
    (request) => request.request_status === "Resolved"
  ).length;

  const urgentCount = normalizedRequests.filter((request) => {
    return normalizePriority(request.priority) === "Urgent";
  }).length;


  const toggleRequestDetails = (requestId) => {
    setExpandedRequestIds((previous) => ({
      ...previous,
      [requestId]: !previous[requestId],
    }));
  };

  return (
    <div className="manage-maintenance-page maintenance-layout">
      <aside className="maintenance-sidebar admin-sidebar">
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
            <Link to="/manage-maintenance" className="active">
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

      <main className="maintenance-main">
        <div className="maintenance-topbar">
          <div>
            <span className="eyebrow-text">Admin Maintenance</span>
            <h1>Manage Maintenance</h1>
            <p>
              {isLoading
                ? "Loading maintenance requests..."
                : "Track and update all resident maintenance requests."}
            </p>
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
            <div className="stat-icon pending-icon">
              <i className="fa-solid fa-clock"></i>
            </div>
            <div>
              <h3>{pendingCount}</h3>
              <p>Pending</p>
            </div>
          </div>

          <div className="maintenance-stat-card">
            <div className="stat-icon progress-icon">
              <i className="fa-solid fa-spinner"></i>
            </div>
            <div>
              <h3>{progressCount}</h3>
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

        {normalizedRequests.length === 0 ? (
          <div className="empty-requests">
            <div className="empty-icon">
              <i className="fa-solid fa-screwdriver-wrench"></i>
            </div>

            <h3>No maintenance requests found</h3>
            <p>
              {isLoading
                ? "Loading requests..."
                : "No resident maintenance requests have been submitted yet."}
            </p>
          </div>
        ) : (
          <section className="request-list">
            {normalizedRequests.map((request) => {
              const requestId = request.maintenance_request_id;
              const requestStatus = request.request_status || "Pending";
              const priority = normalizePriority(request.priority);
              const isExpanded = !!expandedRequestIds[requestId];

              return (
                <div className="request-card" key={requestId}>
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

                      <span
                        className={`status-badge ${getStatusClass(
                          requestStatus
                        )}`}
                      >
                        {requestStatus}
                      </span>
                    </div>
                  </div>

                  <div className="request-summary-grid">
                    <span>
                      <i className="fa-solid fa-calendar-days"></i>
                      <strong>Submitted:</strong> {request.request_date || "-"}
                    </span>

                    <span>
                      <i className="fa-solid fa-user-gear"></i>
                      <strong>Assigned Staff:</strong>{" "}
                      {request.assigned_staff_name || "Not assigned"}
                    </span>

                    <span>
                      <i className="fa-solid fa-screwdriver-wrench"></i>
                      <strong>Category:</strong>{" "}
                      {request.maintenance_category || "-"}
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
                          <strong>Updated:</strong>{" "}
                          {request.updated_at || "Not updated yet"}
                        </span>

                        <span>
                          <i className="fa-solid fa-image"></i>
                          <strong>Images:</strong>{" "}
                          {request.images.length > 0
                            ? `${request.images.length} uploaded`
                            : "No image uploaded"}
                        </span>
                      </div>

                      {Array.isArray(request.images) &&
                        request.images.length > 0 && (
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
                    {requestStatus === "Pending" && (
                      <>
                        <button
                          className="progress-btn"
                          onClick={() =>
                            updateRequestStatus(requestId, "In Progress")
                          }
                          disabled={isUpdating}
                        >
                          Set In Progress
                        </button>

                        <button
                          className="complete-btn"
                          onClick={() =>
                            updateRequestStatus(requestId, "Resolved")
                          }
                          disabled={isUpdating}
                        >
                          Mark Resolved
                        </button>
                      </>
                    )}

                    {requestStatus === "In Progress" && (
                      <button
                        className="complete-btn"
                        onClick={() => updateRequestStatus(requestId, "Resolved")}
                        disabled={isUpdating}
                      >
                        Mark Resolved
                      </button>
                    )}

                    {requestStatus === "Resolved" && (
                      <button className="disabled-btn" disabled>
                        Resolved
                      </button>
                    )}

                    <button
                      className="delete-btn"
                      onClick={() => deleteRequest(requestId)}
                      disabled={isUpdating}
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

export default ManageMaintenancePage;