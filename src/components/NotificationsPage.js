import { useEffect, useState } from "react";
import "./NotificationsPage.css";
import { apiRequest, getArrayFromResponse } from "../api/api";

function NotificationsPage() {
  const loggedInResidentId = localStorage.getItem("loggedInResidentId") || "";
  const loggedInUserEmail = (
    localStorage.getItem("loggedInUserEmail") || ""
  ).toLowerCase();

  const [typeFilter, setTypeFilter] = useState("All");
  const [readFilter, setReadFilter] = useState("All");
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const role = String(
      localStorage.getItem("loggedInUserType") ||
        localStorage.getItem("loggedInRole") ||
        ""
    ).toLowerCase();

    if (role !== "student" && role !== "employee" && role !== "resident") {
      window.location.href = "/login";
      return;
    }

    loadNotifications();

    const refreshNotifications = () => {
      loadNotifications(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshNotifications();
      }
    };

    window.addEventListener("focus", refreshNotifications);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshNotifications();
      }
    }, 5000);

    return () => {
      window.removeEventListener("focus", refreshNotifications);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(refreshInterval);
    };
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

  const getLocalNotifications = () => {
    return JSON.parse(localStorage.getItem("notifications")) || [];
  };

  const saveLocalNotifications = (items) => {
    localStorage.setItem("notifications", JSON.stringify(items));
  };

  const normalizeReadValue = (value) => {
    return (
      value === true ||
      value === 1 ||
      value === "1" ||
      value === "true" ||
      value === "read"
    );
  };

  const normalizeType = (type) => {
    return String(type || "notification").toLowerCase();
  };

  const displayType = (type) => {
    const value = normalizeType(type);

    if (value === "booking") return "Booking";
    if (value === "payment") return "Payment";
    if (value === "maintenance") return "Maintenance";
    if (value === "review") return "Review";

    return "Notification";
  };

  const getNotificationIcon = (type) => {
    const value = normalizeType(type);

    if (value === "booking") return "fa-bed";
    if (value === "payment") return "fa-credit-card";
    if (value === "maintenance") return "fa-screwdriver-wrench";
    if (value === "review") return "fa-star";

    return "fa-bell";
  };

  const getNotificationIdentity = (notification) => {
    return [
      notification.resident_id || "",
      notification.email || notification.userEmail || "",
      notification.title || "",
      notification.message || "",
      notification.notification_type || notification.type || "",
    ]
      .join("|")
      .toLowerCase();
  };

  const mergeNotifications = (backendItems, localItems) => {
    const backendNormalized = backendItems.map((item) => ({
      ...item,
      is_backend: true,
    }));

    const localOnly = localItems
      .map((item) => ({
        ...item,
        is_backend: false,
      }))
      .filter((localItem) => {
        const localIdentity = getNotificationIdentity(localItem);

        return !backendNormalized.some((backendItem) => {
          return getNotificationIdentity(backendItem) === localIdentity;
        });
      });

    return [...backendNormalized, ...localOnly];
  };

  const normalizeNotification = (notification) => {
    const backendId =
      notification.notification_id ||
      notification.id ||
      notification.notificationId;

    const readValue =
      notification.is_read !== undefined
        ? notification.is_read
        : notification.isRead;

    return {
      ...notification,

      notification_id: backendId,

      resident_id: notification.resident_id || "",
      email: notification.email || notification.userEmail || "",

      title: notification.title || "Notification",
      message: notification.message || "-",

      notification_type:
        notification.notification_type || notification.type || "notification",

      is_read: normalizeReadValue(readValue),

      created_at:
        notification.created_at ||
        notification.createdAt ||
        notification.date ||
        "",

      is_backend: notification.is_backend === true,
    };
  };

  const isMine = (notification) => {
    const normalized = normalizeNotification(notification);

    const notificationResidentId = String(normalized.resident_id || "");
    const notificationEmail = (normalized.email || "").toLowerCase();

    return (
      notificationResidentId === String(loggedInResidentId) ||
      notificationEmail === loggedInUserEmail
    );
  };

  const loadNotifications = async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }

    try {
      const response = await apiRequest("/api/notifications");
      const backendNotifications = getArrayFromResponse(response);
      const localNotifications = getLocalNotifications();

      setNotifications(
        mergeNotifications(backendNotifications, localNotifications)
      );
    } catch (error) {
      console.error("Failed to load notifications:", error);

      if (
        error.message &&
        error.message.toLowerCase().includes("unauthorized")
      ) {
        alert("Please login again to continue.");
        window.location.href = "/login";
        return;
      }

      setNotifications(getLocalNotifications());
    }

    if (showLoading) {
      setIsLoading(false);
    }
  };

  const buildNotificationPayload = (notification, isReadValue) => {
    return {
      resident_id: notification.resident_id
        ? Number(notification.resident_id)
        : null,
      title: notification.title || "Notification",
      message: notification.message || "-",
      notification_type: notification.notification_type || "notification",
      is_read: isReadValue,
    };
  };

  const updateLocalNotificationRead = (notificationId, isReadValue) => {
    const localNotifications = getLocalNotifications();

    const updatedLocalNotifications = localNotifications.map((notification) => {
      const normalized = normalizeNotification(notification);

      const sameNotification =
        Number(normalized.notification_id) === Number(notificationId);

      const sameResident = isMine(normalized);

      if (sameNotification && sameResident) {
        return {
          ...notification,
          is_read: isReadValue,
          isRead: isReadValue,
        };
      }

      return notification;
    });

    saveLocalNotifications(updatedLocalNotifications);
  };

  const markAsRead = async (notificationId) => {
    const selectedNotification = notifications
      .map(normalizeNotification)
      .find((notification) => {
        return (
          Number(notification.notification_id) === Number(notificationId) &&
          isMine(notification)
        );
      });

    if (!selectedNotification) {
      alert("Notification not found.");
      return;
    }

    try {
      if (selectedNotification.is_backend) {
        await apiRequest(`/api/notifications/${notificationId}`, {
          method: "PUT",
          body: JSON.stringify(
            buildNotificationPayload(selectedNotification, true)
          ),
        });
      }

      updateLocalNotificationRead(notificationId, true);

      setNotifications((previousNotifications) =>
        previousNotifications.map((notification) => {
          const normalized = normalizeNotification(notification);

          if (
            Number(normalized.notification_id) === Number(notificationId) &&
            isMine(normalized)
          ) {
            return {
              ...notification,
              is_read: true,
              isRead: true,
            };
          }

          return notification;
        })
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
      alert(error.message || "Could not mark notification as read.");
    }
  };

  const markAllAsRead = async () => {
    const myUnreadNotifications = notifications
      .map(normalizeNotification)
      .filter((notification) => {
        return isMine(notification) && notification.is_read === false;
      });

    if (myUnreadNotifications.length === 0) {
      return;
    }

    try {
      for (const notification of myUnreadNotifications) {
        if (notification.is_backend) {
          await apiRequest(`/api/notifications/${notification.notification_id}`, {
            method: "PUT",
            body: JSON.stringify(buildNotificationPayload(notification, true)),
          });
        }

        updateLocalNotificationRead(notification.notification_id, true);
      }

      setNotifications((previousNotifications) =>
        previousNotifications.map((notification) => {
          const normalized = normalizeNotification(notification);

          if (isMine(normalized)) {
            return {
              ...notification,
              is_read: true,
              isRead: true,
            };
          }

          return notification;
        })
      );
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      alert(error.message || "Could not mark all notifications as read.");
    }
  };

  const deleteNotification = async (notificationId) => {
    const ok = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!ok) return;

    const selectedNotification = notifications
      .map(normalizeNotification)
      .find((notification) => {
        return (
          Number(notification.notification_id) === Number(notificationId) &&
          isMine(notification)
        );
      });

    if (!selectedNotification) {
      alert("Notification not found.");
      return;
    }

    try {
      if (selectedNotification.is_backend) {
        await apiRequest(`/api/notifications/${notificationId}`, {
          method: "DELETE",
        });
      }

      const localNotifications = getLocalNotifications();

      const updatedLocalNotifications = localNotifications.filter(
        (notification) => {
          const normalized = normalizeNotification(notification);

          const sameNotification =
            Number(normalized.notification_id) === Number(notificationId);

          const sameResident = isMine(normalized);

          return !(sameNotification && sameResident);
        }
      );

      saveLocalNotifications(updatedLocalNotifications);

      setNotifications((previousNotifications) =>
        previousNotifications.filter((notification) => {
          const normalized = normalizeNotification(notification);

          const sameNotification =
            Number(normalized.notification_id) === Number(notificationId);

          const sameResident = isMine(normalized);

          return !(sameNotification && sameResident);
        })
      );
    } catch (error) {
      console.error("Failed to delete notification:", error);
      alert(error.message || "Could not delete notification.");
    }
  };

  const deleteAllNotifications = async () => {
    const ok = window.confirm(
      "Are you sure you want to delete all your notifications?"
    );

    if (!ok) return;

    const myNotificationsToDelete = notifications
      .map(normalizeNotification)
      .filter(isMine);

    if (myNotificationsToDelete.length === 0) {
      return;
    }

    try {
      for (const notification of myNotificationsToDelete) {
        if (notification.is_backend) {
          await apiRequest(`/api/notifications/${notification.notification_id}`, {
            method: "DELETE",
          });
        }
      }

      const localNotifications = getLocalNotifications();

      const updatedLocalNotifications = localNotifications.filter(
        (notification) => {
          const normalized = normalizeNotification(notification);
          return !isMine(normalized);
        }
      );

      saveLocalNotifications(updatedLocalNotifications);

      setNotifications((previousNotifications) =>
        previousNotifications.filter((notification) => {
          const normalized = normalizeNotification(notification);
          return !isMine(normalized);
        })
      );
    } catch (error) {
      console.error("Failed to delete all notifications:", error);
      alert(error.message || "Could not delete all notifications.");
    }
  };

  const myNotifications = notifications
    .map(normalizeNotification)
    .filter(isMine)
    .sort((a, b) => {
      return Number(b.notification_id || 0) - Number(a.notification_id || 0);
    });

  const filteredNotifications = myNotifications.filter((notification) => {
    const notificationType = normalizeType(notification.notification_type);

    const matchType = typeFilter === "All" || notificationType === typeFilter;

    const matchRead =
      readFilter === "All" ||
      (readFilter === "Unread" && notification.is_read === false) ||
      (readFilter === "Read" && notification.is_read === true);

    return matchType && matchRead;
  });

  const unreadCount = myNotifications.filter(
    (notification) => notification.is_read === false
  ).length;

  const bookingCount = myNotifications.filter(
    (notification) => normalizeType(notification.notification_type) === "booking"
  ).length;

  const paymentCount = myNotifications.filter(
    (notification) => normalizeType(notification.notification_type) === "payment"
  ).length;

  const maintenanceCount = myNotifications.filter((notification) => {
    return normalizeType(notification.notification_type) === "maintenance";
  }).length;

  const reviewCount = myNotifications.filter(
    (notification) => normalizeType(notification.notification_type) === "review"
  ).length;

  return (
    <div className="resident-notifications-page">
      <aside className="notifications-sidebar resident-sidebar">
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
            <a href="/notifications" className="active">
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

      <main className="notifications-main">
        <div className="notifications-topbar">
          <div>
            <span className="eyebrow-text">Resident Notifications</span>
            <h1>Notifications</h1>
            <p>
              {isLoading
                ? "Loading notifications..."
                : "View booking, payment, maintenance, and review updates."}
            </p>
          </div>

          <div className="topbar-actions">
            <button
              className="mark-btn"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <i className="fa-solid fa-check-double"></i>
              Mark All as Read
            </button>

            <button
              className="delete-all-btn"
              onClick={deleteAllNotifications}
              disabled={myNotifications.length === 0}
            >
              <i className="fa-solid fa-trash"></i>
              Delete All
            </button>
          </div>
        </div>

        <section className="notifications-stats">
          <div className="stat-card">
            <div className="stat-icon total-icon">
              <i className="fa-solid fa-list"></i>
            </div>
            <div>
              <h3>{myNotifications.length}</h3>
              <p>Total</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon unread-icon">
              <i className="fa-solid fa-envelope"></i>
            </div>
            <div>
              <h3>{unreadCount}</h3>
              <p>Unread</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon booking-icon">
              <i className="fa-solid fa-bed"></i>
            </div>
            <div>
              <h3>{bookingCount}</h3>
              <p>Booking</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon payment-icon">
              <i className="fa-solid fa-credit-card"></i>
            </div>
            <div>
              <h3>{paymentCount}</h3>
              <p>Payment</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon maintenance-icon">
              <i className="fa-solid fa-screwdriver-wrench"></i>
            </div>
            <div>
              <h3>{maintenanceCount}</h3>
              <p>Maintenance</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon review-icon">
              <i className="fa-solid fa-star"></i>
            </div>
            <div>
              <h3>{reviewCount}</h3>
              <p>Review</p>
            </div>
          </div>
        </section>

        <section className="notifications-filter-card">
          <div className="filter-group">
            <label htmlFor="typeFilter">Filter by Type</label>

            <select
              id="typeFilter"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="All">All Types</option>
              <option value="booking">Booking</option>
              <option value="payment">Payment</option>
              <option value="maintenance">Maintenance</option>
              <option value="review">Review</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="readFilter">Filter by Status</label>

            <select
              id="readFilter"
              value={readFilter}
              onChange={(event) => setReadFilter(event.target.value)}
            >
              <option value="All">All</option>
              <option value="Unread">Unread</option>
              <option value="Read">Read</option>
            </select>
          </div>
        </section>

        {filteredNotifications.length === 0 ? (
          <div className="empty-notifications">
            <div className="empty-icon">
              <i className="fa-solid fa-bell-slash"></i>
            </div>
            <h3>No notifications found</h3>
            <p>
              {isLoading
                ? "Loading notifications..."
                : "You do not have any notifications for the selected filters."}
            </p>
          </div>
        ) : (
          <section className="notifications-list">
            {filteredNotifications.map((notification) => {
              const notificationType = normalizeType(
                notification.notification_type
              );

              return (
                <div
                  className={
                    notification.is_read
                      ? "notification-card read"
                      : "notification-card unread"
                  }
                  key={notification.notification_id}
                >
                  <div className={`notification-icon ${notificationType}`}>
                    <i
                      className={`fa-solid ${getNotificationIcon(
                        notificationType
                      )}`}
                    ></i>
                  </div>

                  <div className="notification-content">
                    <div className="notification-title-row">
                      <div>
                        <h2>{notification.title || "Notification"}</h2>
                        <small>
                          <i className="fa-solid fa-calendar-days"></i>{" "}
                          {notification.created_at || "No date"}
                        </small>
                      </div>

                      <span className="notification-type">
                        {displayType(notificationType)}
                      </span>
                    </div>

                    <p>{notification.message || "-"}</p>
                  </div>

                  <div className="notification-actions">
                    {notification.is_read ? (
                      <button className="disabled-btn" disabled>
                        Read
                      </button>
                    ) : (
                      <button
                        className="read-btn"
                        onClick={() => markAsRead(notification.notification_id)}
                      >
                        Mark Read
                      </button>
                    )}

                    <button
                      className="delete-btn"
                      onClick={() =>
                        deleteNotification(notification.notification_id)
                      }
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

export default NotificationsPage;