import { useEffect, useState } from "react";
import "./HomePage.css";
import { dormApi, getArrayFromResponse } from "../api/api";
import { housingsData } from "../data/housingsData";

function HomePage() {
  const [dorms, setDorms] = useState([]);

  const API_BASE_URL =
    process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

  const getLoggedInRole = () => {
    return String(
      localStorage.getItem("loggedInRole") ||
        localStorage.getItem("loggedInUserType") ||
        ""
    ).toLowerCase();
  };

  const hasAdminLogin = () => {
    const role = getLoggedInRole();
    const adminId = localStorage.getItem("loggedInAdminId");

    return role.includes("admin") || !!adminId;
  };

  const hasMaintenanceLogin = () => {
    const role = getLoggedInRole();

    const maintenanceId =
      localStorage.getItem("loggedInMaintenanceId") ||
      localStorage.getItem("maintenance_id");

    return (
      role.includes("maintenance") ||
      role.includes("maintenance_staff") ||
      role.includes("staff") ||
      !!maintenanceId
    );
  };

  const hasResidentLogin = () => {
    const role = getLoggedInRole();
    const residentId = localStorage.getItem("loggedInResidentId");

    return (
      !hasAdminLogin() &&
      !hasMaintenanceLogin() &&
      (role === "student" || role === "employee" || !!residentId)
    );
  };

  const isLoggedIn = () => {
    return hasAdminLogin() || hasMaintenanceLogin() || hasResidentLogin();
  };

  const getDashboardLink = () => {
    if (hasAdminLogin()) {
      return "/admin-dashboard";
    }

    if (hasMaintenanceLogin()) {
      return "/maintenance-staff-dashboard";
    }

    if (hasResidentLogin()) {
      return "/student-dashboard";
    }

    return "/login";
  };

  const getDashboardText = () => {
    if (hasAdminLogin()) {
      return "Admin Dashboard";
    }

    if (hasMaintenanceLogin()) {
      return "Maintenance Dashboard";
    }

    return "Dashboard";
  };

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
    localStorage.removeItem("loggedInUserId");
    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUserType");

    window.location.href = "/";
  };

  const normalizeStatus = (value, fallback = "Available") => {
    const text = String(value || fallback).trim().toLowerCase();

    if (text === "available") return "Available";
    if (text === "full") return "Full";

    return value || fallback;
  };

  const normalizeFacilities = (facilities) => {
    if (!Array.isArray(facilities)) return [];

    return facilities
      .map((facility) => {
        if (typeof facility === "string") return facility;

        return (
          facility.facility_name ||
          facility.name ||
          facility.facility ||
          facility.title ||
          ""
        );
      })
      .filter(Boolean);
  };

  const normalizeDorm = (dorm) => {
    const images = Array.isArray(dorm.images) ? dorm.images : [];

    const firstImage =
      images.length > 0
        ? typeof images[0] === "string"
          ? images[0]
          : images[0].image_url || images[0].url || images[0].data || ""
        : "";

    return {
      ...dorm,

      dorm_id: dorm.dorm_id || dorm.id,
      dorm_name: dorm.dorm_name || dorm.name || "Dorm Name",

      university_name: dorm.university_name || dorm.university || "",
      city: dorm.city || dorm.location || "",
      area: dorm.area || "",

      image_url:
        dorm.image_url ||
        dorm.image ||
        dorm.housingImage ||
        firstImage ||
        "images/aub1.jpg",

      availability_status: normalizeStatus(
        dorm.availability_status || dorm.status || dorm.availability
      ),

      main_room_type: dorm.main_room_type || dorm.roomType || "",
      base_price: dorm.base_price || dorm.price || 0,

      rooms: Array.isArray(dorm.rooms)
        ? dorm.rooms.map((room) => {
            return {
              ...room,
              room_id: room.room_id || room.roomId,
              dorm_id: room.dorm_id || dorm.dorm_id || dorm.id,
              room_type: room.room_type || room.type || "",
              room_price: Number(room.room_price || room.price || 0),
              availability_status: normalizeStatus(
                room.availability_status || room.status || "Available"
              ),
            };
          })
        : [],

      facilities: normalizeFacilities(dorm.facilities),
    };
  };

  useEffect(() => {
    let isMounted = true;

    const loadDorms = async () => {
      try {
        const response = await dormApi.getDorms();
        const apiDorms = getArrayFromResponse(response).map(normalizeDorm);

        if (isMounted) {
          setDorms(apiDorms);
        }
      } catch (error) {
        console.error("Failed to load dorms from backend:", error);

        if (isMounted) {
          setDorms(housingsData.map(normalizeDorm));
        }
      }
    };

    loadDorms();

    return () => {
      isMounted = false;
    };
  }, []);

  const getBackendFileUrl = (filePath) => {
    if (!filePath) return "";

    const path = String(filePath);

    if (
      path.startsWith("data:") ||
      path.startsWith("http") ||
      path.startsWith("blob:")
    ) {
      return path;
    }

    if (
      path.startsWith("/storage/") ||
      path.startsWith("storage/") ||
      path.startsWith("/uploads/") ||
      path.startsWith("uploads/")
    ) {
      const cleanBaseUrl = API_BASE_URL.replace(/\/$/, "");
      const cleanPath = path.startsWith("/") ? path : "/" + path;

      return cleanBaseUrl + cleanPath;
    }

    return "";
  };

  const getDormImage = (dorm) => {
    const imagePath = dorm.image_url || dorm.image || dorm.housingImage || "";

    const backendUrl = getBackendFileUrl(imagePath);

    if (backendUrl) {
      return backendUrl;
    }

    const fileName =
      String(imagePath).replace("images/", "").split("/").pop() || "aub1.jpg";

    try {
      return require(`../assets/images/${fileName}`);
    } catch {
      return require("../assets/images/aub1.jpg");
    }
  };

  const getStartingPrice = (dorm) => {
    const rooms = dorm.rooms || [];

    if (rooms.length > 0) {
      const prices = rooms
        .map((room) => Number(room.room_price || room.price))
        .filter((price) => !isNaN(price) && price > 0);

      if (prices.length > 0) {
        return Math.min(...prices);
      }
    }

    return Number(dorm.base_price || dorm.price || 0);
  };

  const sourceDorms =
    dorms.length > 0 ? dorms : housingsData.map((item) => normalizeDorm(item));

  const galleryDorms = sourceDorms.length > 0 ? sourceDorms.slice(0, 8) : [];
  const featuredDorms = sourceDorms.slice(0, 3);

  return (
    <div className="home-page">
      <header className="home-navbar">
        <div className="home-nav-inner">
          <a href="/" className="home-logo">
            <span className="logo-main">Baitly</span>
            <span className="logo-arabic">بيتٌ لي</span>
          </a>

          <nav className="home-nav-menu">
            <a href="/" className="active">
              Home
            </a>

            {!hasMaintenanceLogin() && <a href="/about">About</a>}

            {!hasMaintenanceLogin() && <a href="/housings">Dorms</a>}

            {hasResidentLogin() && <a href="/my-bookings">My Bookings</a>}

            {isLoggedIn() ? (
              <>
                <a href={getDashboardLink()}>{getDashboardText()}</a>

                <a href="/" onClick={logout}>
                  Logout
                </a>
              </>
            ) : (
              <>
                <a href="/login">Log In</a>

                <a href="/register" className="nav-register-btn">
                  Register
                </a>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="modern-hero">
          <div className="hero-glow hero-glow-one"></div>
          <div className="hero-glow hero-glow-two"></div>

          <div className="hero-content">
            <span className="hero-badge">
              <i className="fa-solid fa-house-chimney-window"></i>
              Modern dorm booking platform
            </span>

            <h1>Find the stay that feels like home.</h1>

            {galleryDorms.length > 0 && (
              <div className="hero-gallery-wrapper">
                <div className="hero-gallery-track">
                  {[...galleryDorms, ...galleryDorms].map((dorm, index) => {
                    const dormId = dorm.dorm_id || dorm.id;
                    const dormName = dorm.dorm_name || dorm.name || "Dorm";
                    const city = dorm.city || dorm.area || dorm.location || "Lebanon";
                    const price = getStartingPrice(dorm);

                    return (
                      <a
                        href={`/housing-details?id=${dormId}`}
                        className="gallery-card"
                        key={`${dormId}-${index}`}
                      >
                        <img src={getDormImage(dorm)} alt={dormName} />

                        <div className="gallery-card-info">
                          <h3>{dormName}</h3>
                          <p>
                            <i className="fa-solid fa-location-dot"></i>
                            {city}
                          </p>

                          {price > 0 && <span>From ${price}/month</span>}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="hero-description">
              Baitly helps students and employees browse available dorms,
              compare room types, prices, facilities, ratings, and submit
              booking requests after registration. Visitors can browse dorms
              freely. Logging in or creating an account is only required for
              booking rooms, making payments, submitting reviews, and sending
              maintenance requests.
            </p>

            <div className="hero-buttons">
              {!hasMaintenanceLogin() && (
                <a href="/housings" className="hero-btn primary">
                  Browse Dorms
                  <i className="fa-solid fa-arrow-right"></i>
                </a>
              )}

              {isLoggedIn() ? (
                <a href={getDashboardLink()} className="hero-btn secondary">
                  Go to {getDashboardText()}
                </a>
              ) : (
                <a href="/register" className="hero-btn secondary">
                  Create Account
                </a>
              )}
            </div>
          </div>
        </section>

        <section className="home-feature-strip">
          <div className="feature-pill">
            <i className="fa-solid fa-magnifying-glass"></i>
            <span>Search by city, price, and room type</span>
          </div>

          <div className="feature-pill">
            <i className="fa-solid fa-bed"></i>
            <span>Compare rooms and availability</span>
          </div>

          <div className="feature-pill">
            <i className="fa-solid fa-credit-card"></i>
            <span>Manage bookings and payments</span>
          </div>

          <div className="feature-pill">
            <i className="fa-solid fa-screwdriver-wrench"></i>
            <span>Submit maintenance requests</span>
          </div>
        </section>

        <section className="featured-modern-section">
          <div className="section-heading">
            <span>Popular choices</span>
            <h2>Featured Dorms</h2>
            <p>A quick look at dorm options available through Baitly.</p>
          </div>

          {featuredDorms.length === 0 ? (
            <div className="home-empty-card">
              <h3>No dorms available yet</h3>
              <p>Dorms will appear here after the admin adds them.</p>
            </div>
          ) : (
            <div className="featured-modern-grid">
              {featuredDorms.map((dorm) => {
                const dormId = dorm.dorm_id || dorm.id;
                const dormName = dorm.dorm_name || dorm.name || "Dorm Name";
                const city = dorm.city || dorm.area || dorm.location || "Lebanon";
                const price = getStartingPrice(dorm);

                return (
                  <div className="featured-modern-card" key={dormId}>
                    <img src={getDormImage(dorm)} alt={dormName} />

                    <div className="featured-card-content">
                      <h3>{dormName}</h3>

                      <p>
                        <i className="fa-solid fa-location-dot"></i>
                        {city}, Lebanon
                      </p>

                      <div className="featured-card-bottom">
                        <span>${price || 0}/month</span>
                        <a href={`/housing-details?id=${dormId}`}>View Details</a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="home-stats-modern">
          <div>
            <h3>200+</h3>
            <p>Residents Served</p>
          </div>

          <div>
            <h3>10+</h3>
            <p>Dorm Options</p>
          </div>

          <div>
            <h3>30+</h3>
            <p>Rooms Available</p>
          </div>

          <div>
            <h3>24/7</h3>
            <p>Support Service</p>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div>
          <h3>Baitly | بيتٌ لي</h3>
          <p>
            A modern dorm booking platform that helps students and employees
            find safe, comfortable, and affordable accommodation.
          </p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <a href="/">Home</a>
          <a href="/housings">Dorms</a>
          <a href="/about">About</a>
        </div>

        <div>
          <h4>Contact</h4>
          <p>
            <i className="fa-solid fa-envelope"></i> support@baitly.com
          </p>
          <p>
            <i className="fa-solid fa-phone"></i> +961 76 741 699
          </p>
          <p>
            <i className="fa-solid fa-phone"></i> +961 81 894 380
          </p>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
