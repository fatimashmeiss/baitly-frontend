import { useEffect, useState } from "react";
import "./HousingsPage.css";
import { dormApi, getArrayFromResponse } from "../api/api";

function HousingsPage() {
  const [university, setUniversity] = useState("");
  const [city, setCity] = useState("");
  const [roomType, setRoomType] = useState("");
  const [status, setStatus] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [dorms, setDorms] = useState([]);

  const API_BASE_URL =
    process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

  const universityCities = {
    MU: ["Beirut"],
    LU: ["Hadath", "Fanar", "Ras Maska"],
    UA: ["Hadath", "Zahle", "Zgharta"],
    AUB: ["Beirut"],
    LAU: ["Beirut", "Byblos"],
    USJ: ["Beirut"],
  };

  const getLoggedInUserType = () => {
    const value = String(
      localStorage.getItem("loggedInUserType") ||
        localStorage.getItem("loggedInRole") ||
        ""
    ).toLowerCase();

    if (value === "student") return "student";
    if (value === "employee") return "employee";
    if (value === "admin") return "admin";
    if (value === "maintenance_staff") return "maintenance_staff";

    return "";
  };

  const isUserLoggedIn = () => {
    return (
      localStorage.getItem("authToken") ||
      localStorage.getItem("loggedInToken") ||
      localStorage.getItem("loggedInResidentId") ||
      localStorage.getItem("loggedInAdminId") ||
      localStorage.getItem("loggedInMaintenanceId")
    );
  };

  const getDashboardPath = () => {
    const userType = getLoggedInUserType();

    if (userType === "admin") return "/admin-dashboard";
    if (userType === "maintenance_staff") return "/maintenance-staff-dashboard";

    return "/student-dashboard";
  };

  const logout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("loggedInToken");
    localStorage.removeItem("token");

    localStorage.removeItem("loggedInRole");
    localStorage.removeItem("loggedInUserType");
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("loggedInUserEmail");
    localStorage.removeItem("loggedInUserId");
    localStorage.removeItem("loggedInResidentId");
    localStorage.removeItem("loggedInAdminId");
    localStorage.removeItem("loggedInMaintenanceId");
    localStorage.removeItem("maintenance_id");

    window.location.href = "/";
  };

  const normalizeEligibility = (eligibility) => {
    const value = String(eligibility || "").toLowerCase();

    if (!value) return "both";

    if (
      value.includes("both") ||
      value.includes("all") ||
      value.includes("student and employee") ||
      value.includes("students and employees") ||
      (value.includes("student") && value.includes("employee"))
    ) {
      return "both";
    }

    if (value.includes("employee") || value.includes("work")) {
      return "employee";
    }

    if (value.includes("student") || value.includes("university")) {
      return "student";
    }

    return "both";
  };

  const getReadableEligibility = (eligibility) => {
    const normalized = normalizeEligibility(eligibility);

    if (normalized === "student") return "Students Only";
    if (normalized === "employee") return "Employees Only";

    return "Students and Employees";
  };

  const canUserViewDorm = (dorm) => {
    const userType = getLoggedInUserType();

    if (!userType || userType === "admin" || userType === "maintenance_staff") {
      return true;
    }

    const eligibility = normalizeEligibility(dorm.eligibility_requirements);

    if (userType === "student") {
      return eligibility === "student" || eligibility === "both";
    }

    if (userType === "employee") {
      return eligibility === "employee" || eligibility === "both";
    }

    return true;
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
      city: dorm.city || "",
      area: dorm.area || dorm.location || "",

      eligibility_requirements:
        dorm.eligibility_requirements ||
        dorm.eligibility ||
        "Students and Employees",

      image_url:
        dorm.primary_image_url ||
        firstImage ||
        dorm.image_url ||
        dorm.image ||
        dorm.housingImage ||
        "images/aub1.jpg",

      availability_status: normalizeStatus(
        dorm.availability_status ||
          dorm.status ||
          dorm.availability ||
          "Available"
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
          setDorms([]);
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

    const path = String(filePath).trim();

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("data:") ||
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
      const cleanPath = path.startsWith("/") ? path : `/${path}`;

      return `${cleanBaseUrl}${cleanPath}`;
    }

    return "";
  };

  const getDormImage = (dorm) => {
    const images = Array.isArray(dorm.images) ? dorm.images : [];
    const firstAssignedImage = images.length
      ? typeof images[0] === "string"
        ? images[0]
        : images[0].image_url || images[0].url || images[0].data || ""
      : "";

    const imagePath =
      dorm.primary_image_url ||
      firstAssignedImage ||
      dorm.image_url ||
      dorm.image ||
      dorm.housingImage ||
      "images/aub1.jpg";

    const backendImageUrl = getBackendFileUrl(imagePath);

    if (backendImageUrl) {
      return backendImageUrl;
    }

    const fileName = String(imagePath)
      .replace(/^\/?images\//, "")
      .split("/")
      .pop();

    try {
      return require(`../assets/images/${fileName}`);
    } catch {
      return require("../assets/images/aub1.jpg");
    }
  };

  const normalizeRoomType = (roomTypeValue) => {
    if (!roomTypeValue) return "";

    const value = String(roomTypeValue).trim().toLowerCase();

    if (value === "single" || value === "single room") return "Single Room";
    if (value === "double" || value === "double room") return "Double Room";
    if (value === "triple" || value === "triple room") return "Triple Room";
    if (value === "shared" || value === "shared room") return "Shared Room";
    if (value === "studio") return "Studio";
    if (value === "apartment") return "Apartment";

    return roomTypeValue;
  };

  const getStartingPrice = (dorm) => {
    const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

    if (rooms.length > 0) {
      const prices = rooms
        .map((room) => Number(room.room_price || room.price || 0))
        .filter((price) => price > 0);

      if (prices.length > 0) {
        return Math.min(...prices);
      }
    }

    return Number(dorm.base_price || dorm.price || 0);
  };

  const dormMatchesRoomType = (dorm, selectedRoomType) => {
    const mainRoomType = normalizeRoomType(
      dorm.main_room_type || dorm.room_type || ""
    );

    if (mainRoomType === selectedRoomType) {
      return true;
    }

    const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

    return rooms.some((room) => {
      return (
        normalizeRoomType(room.room_type || room.type || "") ===
        selectedRoomType
      );
    });
  };

  const dormMatchesPriceRange = (dorm, min, max) => {
    const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

    if (rooms.length > 0) {
      return rooms.some((room) => {
        const price = Number(room.room_price || room.price || 0);

        if (price <= 0) return false;
        if (min > 0 && price < min) return false;
        if (max > 0 && price > max) return false;

        return true;
      });
    }

    const price = getStartingPrice(dorm);

    if (min > 0 && price < min) return false;
    if (max > 0 && price > max) return false;

    return true;
  };

  const getFilteredDorms = () => {
    let filteredDorms = dorms.filter(canUserViewDorm);

    const min = Number(minPrice);
    const max = Number(maxPrice);

    if (university) {
      filteredDorms = filteredDorms.filter((dorm) => {
        return dorm.university_name === university;
      });
    }

    if (city) {
      filteredDorms = filteredDorms.filter((dorm) => {
        return dorm.city === city || dorm.area === city;
      });
    }

    if (roomType) {
      filteredDorms = filteredDorms.filter((dorm) => {
        return dormMatchesRoomType(dorm, roomType);
      });
    }

    if (status) {
      filteredDorms = filteredDorms.filter((dorm) => {
        return dorm.availability_status === status;
      });
    }

    if (min > 0 || max > 0) {
      filteredDorms = filteredDorms.filter((dorm) => {
        return dormMatchesPriceRange(dorm, min, max);
      });
    }

    return filteredDorms;
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const min = Number(minPrice);
    const max = Number(maxPrice);

    if (min > 0 && max > 0 && min > max) {
      alert("Minimum price cannot be greater than maximum price.");
    }
  };

  const clearFilters = () => {
    setUniversity("");
    setCity("");
    setRoomType("");
    setStatus("");
    setMinPrice("");
    setMaxPrice("");
  };

  const viewDetails = (dormId) => {
    localStorage.setItem("selectedDormId", dormId);
    localStorage.setItem("selectedHousingId", dormId);

    window.location.href = `/housing-details?id=${dormId}`;
  };

  const handleUniversityChange = (event) => {
    setUniversity(event.target.value);
    setCity("");
  };

  const filteredDorms = getFilteredDorms();
  const cities = university ? universityCities[university] || [] : [];
  const loggedInUserType = getLoggedInUserType();
  const loggedIn = isUserLoggedIn();

  return (
    <div className="housings-page">
      <header className="housings-navbar">
        <div className="housings-logo">
          <h2>Baitly | بيتٌ لي</h2>
        </div>

        <nav>
          <ul className="housings-nav-links">
            <li>
              <a href="/">Home</a>
            </li>

            <li>
              <a href="/housings" className="active">
                Dorms
              </a>
            </li>

            {loggedIn && (
              <li>
                <a href={getDashboardPath()}>Dashboard</a>
              </li>
            )}

            {loggedIn ? (
              <li>
                <a
                  href="/"
                  onClick={(event) => {
                    event.preventDefault();
                    logout();
                  }}
                  className="housings-login-link"
                >
                  Logout
                </a>
              </li>
            ) : (
              <li>
                <a href="/login" className="housings-login-link">
                  Login
                </a>
              </li>
            )}
          </ul>
        </nav>
      </header>

      <section className="housings-page-header">
        <div className="housings-page-header-content">
          <span className="housings-eyebrow">Explore Lebanon Dorms</span>
          <h1>Find a Stay That Feels Like Home</h1>
          <p>
            Browse safe, comfortable, and affordable dorms across Lebanon. Use
            filters to find options that match your role, city, budget, and room
            preference.
          </p>
        </div>
      </section>

      <section className="housing-filter-section">
        <div className="filter-box">
          <div className="filter-heading">
            <div className="filter-title-icon">
              <i className="fa-solid fa-sliders"></i>
            </div>

            <div>
              <h2>Find Your Ideal Dorm</h2>
              <p>
                Filter by university, city or area, room type, price, and
                availability.
              </p>
            </div>
          </div>

          <form className="filter-form" onSubmit={handleSearch}>
            <div className="form-group">
              <label htmlFor="university">
                <i className="fa-solid fa-graduation-cap"></i>
                University
              </label>
              <select
                id="university"
                value={university}
                onChange={handleUniversityChange}
              >
                <option value="">All Universities</option>
                <option value="MU">MU</option>
                <option value="LU">LU</option>
                <option value="UA">UA</option>
                <option value="AUB">AUB</option>
                <option value="LAU">LAU</option>
                <option value="USJ">USJ</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="city">
                <i className="fa-solid fa-location-dot"></i>
                City / Location
              </label>
              <select
                id="city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
              >
                <option value="">All Cities</option>
                {cities.map((cityName) => (
                  <option value={cityName} key={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="roomTypeFilter">
                <i className="fa-solid fa-bed"></i>
                Room Type
              </label>
              <select
                id="roomTypeFilter"
                value={roomType}
                onChange={(event) => setRoomType(event.target.value)}
              >
                <option value="">All Room Types</option>
                <option value="Single Room">Single Room</option>
                <option value="Double Room">Double Room</option>
                <option value="Triple Room">Triple Room</option>
                <option value="Shared Room">Shared Room</option>
                <option value="Studio">Studio</option>
                <option value="Apartment">Apartment</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="status">
                <i className="fa-solid fa-circle-check"></i>
                Availability
              </label>
              <select
                id="status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All</option>
                <option value="Available">Available</option>
                <option value="Full">Full</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="minPrice">
                <i className="fa-solid fa-dollar-sign"></i>
                Min Price
              </label>
              <input
                type="number"
                id="minPrice"
                placeholder="Example: 100"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="maxPrice">
                <i className="fa-solid fa-dollar-sign"></i>
                Max Price
              </label>
              <input
                type="number"
                id="maxPrice"
                placeholder="Example: 300"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              />
            </div>

            <div className="form-group search-btn-group">
              <button type="submit" className="btn primary-btn">
                <i className="fa-solid fa-magnifying-glass"></i>
                Search Now
              </button>

              <button
                type="button"
                className="clear-filter-btn"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="available-housings-section">
        <div className="section-title">
          <span className="housings-eyebrow">Dorm Results</span>
          <h2>Available Dorms</h2>
          <p>
            {loggedInUserType === "student" || loggedInUserType === "employee"
              ? `Showing dorms suitable for your ${loggedInUserType} account.`
              : "Choose a dorm and view its details before booking."}
          </p>
        </div>

        {filteredDorms.length === 0 ? (
          <div className="empty-housings-message">
            <div className="empty-icon">
              <i className="fa-solid fa-building-circle-xmark"></i>
            </div>
            <h3>No dorms found</h3>
            <p>Try changing your search filters.</p>
          </div>
        ) : (
          <div className="available-housings-grid">
            {filteredDorms.map((dorm) => {
              const dormId = dorm.dorm_id;
              const dormName = dorm.dorm_name || "Dorm Name";
              const location = dorm.area || dorm.city || "-";
              const startingPrice = getStartingPrice(dorm);
              const availabilityStatus =
                dorm.availability_status || "Available";
              const eligibilityText = getReadableEligibility(
                dorm.eligibility_requirements
              );
              const displayRoomType = normalizeRoomType(
                dorm.main_room_type ||
                  (dorm.rooms && dorm.rooms[0]
                    ? dorm.rooms[0].room_type
                    : "") ||
                  "-"
              );
              const facilities = dorm.facilities || [];

              return (
                <div className="housings-card" key={dormId}>
                  <div className="housings-image-wrap">
                    <img src={getDormImage(dorm)} alt={dormName} />

                    <span
                      className={
                        availabilityStatus === "Available"
                          ? "housings-status available"
                          : "housings-status full"
                      }
                    >
                      {availabilityStatus}
                    </span>
                  </div>

                  <div className="housings-info">
                    <div className="housings-title-row">
                      <h3>{dormName}</h3>
                    </div>

                    <div className="housings-meta-list">
                      <p>
                        <i className="fa-solid fa-location-dot"></i>
                        {location}
                      </p>


                      <p>
                        <i className="fa-solid fa-user-check"></i>
                        {eligibilityText}
                      </p>

                      <p>
                        <i className="fa-solid fa-bed"></i>
                        {displayRoomType}
                      </p>

                      <p>
                        <i className="fa-solid fa-dollar-sign"></i>
                        Starting from ${startingPrice}/month
                      </p>
                    </div>

                    <div className="housings-facilities">
                      {facilities.length > 0 ? (
                        facilities.slice(0, 3).map((facility) => (
                          <span key={facility}>{facility}</span>
                        ))
                      ) : (
                        <span>Basic facilities</span>
                      )}
                    </div>

                    <button
                      className="housings-card-btn"
                      onClick={() => viewDetails(dormId)}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="housings-why-section">
        <div className="section-title">
          <span className="housings-eyebrow">Why Baitly?</span>
          <h2>What Makes Our Dorms Special?</h2>
          <p>
            Each dorm option is selected to offer comfort, security, and
            convenience.
          </p>
        </div>

        <div className="housings-features-container">
          <div className="housings-feature-box">
            <i className="fa-solid fa-shield-halved"></i>
            <h3>Safe Environment</h3>
            <p>
              All listed accommodations prioritize resident safety and secure
              living conditions.
            </p>
          </div>

          <div className="housings-feature-box">
            <i className="fa-solid fa-wifi"></i>
            <h3>Modern Facilities</h3>
            <p>
              Enjoy services like Wi-Fi, study areas, laundry rooms, and shared
              kitchens.
            </p>
          </div>

          <div className="housings-feature-box">
            <i className="fa-solid fa-map-location-dot"></i>
            <h3>Clear Locations</h3>
            <p>
              Each listing shows city and area information so residents can
              choose the option that best fits their daily routine.
            </p>
          </div>

          <div className="housings-feature-box">
            <i className="fa-solid fa-wallet"></i>
            <h3>Affordable Prices</h3>
            <p>
              Find options that fit different budgets without sacrificing
              comfort.
            </p>
          </div>
        </div>
      </section>

      <footer className="housings-footer">
        <div className="housings-footer-container">
          <div className="housings-footer-box">
            <h3>Baitly | بيتٌ لي</h3>
            <p>
              A modern dorm booking platform that helps students and employees
              find safe, comfortable, and affordable accommodation.
            </p>
          </div>

          <div className="housings-footer-box">
            <h3>Quick Links</h3>
            <ul>
              <li>
                <a href="/">Home</a>
              </li>
              <li>
                <a href="/housings">Dorms</a>
              </li>
              <li>
                <a href="/about">About</a>
              </li>
            </ul>
          </div>

          <div className="housings-footer-box">
            <h3>Contact Info</h3>
            <p>
              <i className="fa-solid fa-envelope"></i> support@baitly.com
            </p>
            <p>
              <i className="fa-solid fa-phone"></i> +961 70 123 456
            </p>
            <p>
              <i className="fa-solid fa-location-dot"></i> Beirut, Lebanon
            </p>
          </div>

          <div className="housings-footer-box">
            <h3>Follow Us</h3>
            <div className="housings-social-icons">
              <a href="/" aria-label="Facebook">
                <i className="fa-brands fa-facebook-f"></i>
              </a>
              <a href="/" aria-label="Instagram">
                <i className="fa-brands fa-instagram"></i>
              </a>
            </div>
          </div>
        </div>

        <div className="housings-footer-bottom">
          <p>&copy; 2026 Baitly | بيتٌ لي. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default HousingsPage;