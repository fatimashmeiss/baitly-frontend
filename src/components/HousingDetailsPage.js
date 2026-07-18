import { useEffect, useState } from "react";
import "./HousingDetailsPage.css";
import { dormApi, getArrayFromResponse } from "../api/api";

function HousingDetailsPage() {
  const params = new URLSearchParams(window.location.search);
  const idFromUrl = params.get("id");
  const idFromStorage =
    localStorage.getItem("selectedDormId") ||
    localStorage.getItem("selectedHousingId");

  const dormId = Number(idFromUrl || idFromStorage);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [mainImage, setMainImage] = useState("");
  const [dorm, setDorm] = useState(null);
  const [isLoadingDorm, setIsLoadingDorm] = useState(true);
  const [openSections, setOpenSections] = useState({
    overview: true,
    rooms: true,
    facilities: false,
    reviews: false,
  });
  const [openRooms, setOpenRooms] = useState({});

  const formatDateToday = () => {
    return new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDormImage = (imagePath) => {
    const path = imagePath || "images/aub1.jpg";

    if (
      String(path).startsWith("http") ||
      String(path).startsWith("data:")
    ) {
      return path;
    }

    const fileName = path.replace("images/", "").split("/").pop();

    try {
      return require(`../assets/images/${fileName}`);
    } catch {
      return require("../assets/images/aub1.jpg");
    }
  };

  const normalizeStatus = (value, fallback = "Available") => {
    const text = String(value || fallback).trim().toLowerCase();

    if (text === "available") return "Available";
    if (text === "full") return "Full";
    if (text === "visible") return "Visible";
    if (text === "hidden") return "Hidden";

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

    const normalizedImages = images
      .map((image) => {
        if (typeof image === "string") return image;

        return image.image_url || image.url || image.data || "";
      })
      .filter(Boolean);

    const firstImage =
      normalizedImages.length > 0 ? normalizedImages[0] : "";

    return {
      ...dorm,

      dorm_id: dorm.dorm_id || dorm.id,
      dorm_name: dorm.dorm_name || dorm.name || "Dorm Name",

      university_name: dorm.university_name || dorm.university || "",
      city: dorm.city || "",
      area: dorm.area || dorm.location || "",

      dorm_description: dorm.dorm_description || dorm.description || "",
      eligibility_requirements:
        dorm.eligibility_requirements ||
        dorm.eligibility ||
        "Available for students and employees",

      rating: dorm.rating || 0,

      image_url:
        dorm.image_url ||
        dorm.image ||
        dorm.housingImage ||
        firstImage ||
        "images/aub1.jpg",

      images: normalizedImages,

      dorm_type: dorm.dorm_type || dorm.type || "Dorm",
      availability_status: normalizeStatus(
        dorm.availability_status || dorm.status || dorm.availability || "Available"
      ),

      main_room_type: dorm.main_room_type || dorm.roomType || "",
      base_price: dorm.base_price || dorm.price || 0,

      rooms: Array.isArray(dorm.rooms)
        ? dorm.rooms.map((room, index) => {
            return {
              ...room,
              room_id: room.room_id || room.roomId || `${dorm.dorm_id}-${index + 1}`,
              room_number:
                room.room_number || room.roomNumber || `R-${dorm.dorm_id}-${index + 1}`,
              room_type: room.room_type || room.type || dorm.main_room_type || "Room",
              room_capacity: Number(room.room_capacity || room.capacity || 1),
              current_occupancy: Number(
                room.current_occupancy || room.currentOccupancy || 0
              ),
              occupancy_limit: Number(
                room.occupancy_limit ||
                  room.occupancyLimit ||
                  room.capacity ||
                  room.room_capacity ||
                  1
              ),
              room_price: Number(room.room_price || room.price || dorm.base_price || 0),
              availability_status: normalizeStatus(
                room.availability_status ||
                  room.status ||
                  dorm.availability_status ||
                  "Available"
              ),
              available_from: room.available_from || room.availableFrom || "Not specified",
              available_to: room.available_to || room.availableTo || "Not specified",
              image_url: room.image_url || room.image || "",
              facilities: normalizeFacilities(room.facilities),
            };
          })
        : [],

      facilities: normalizeFacilities(dorm.facilities),

      reviews: Array.isArray(dorm.reviews)
        ? dorm.reviews.map((review) => {
            return {
              ...review,
              review_id: review.review_id || review.id,
              dorm_id: review.dorm_id || dorm.dorm_id || dorm.id,
              resident_id: review.resident_id || review.residentId || "",
              resident_name:
                review.resident_name ||
                review.residentName ||
                review.userName ||
                review.resident?.full_name ||
                review.resident?.name ||
                "Resident",
              rating: review.rating || 0,
              review_comment:
                review.review_comment ||
                review.comment ||
                review.description ||
                "",
              review_status: normalizeStatus(
                review.review_status || review.status || "Visible",
                "Visible"
              ),
              created_at: review.created_at || review.createdAt || review.date || "",
            };
          })
        : [],
    };
  };

  useEffect(() => {
    let isMounted = true;

    const loadDormDetails = async () => {
      try {
        const response = await dormApi.getDorms();
        const apiDorms = getArrayFromResponse(response).map(normalizeDorm);

        const foundDorm = apiDorms.find((item) => {
          return Number(item.dorm_id || item.id) === Number(dormId);
        });

        if (isMounted) {
          setDorm(foundDorm || null);
          setIsLoadingDorm(false);

          if (foundDorm) {
            localStorage.setItem("selectedDormId", foundDorm.dorm_id);
            localStorage.setItem("selectedHousingId", foundDorm.dorm_id);
          }
        }
      } catch (error) {
        console.error("Failed to load dorm details from backend:", error);

        if (isMounted) {
          setDorm(null);
          setIsLoadingDorm(false);
        }
      }
    };

    loadDormDetails();

    return () => {
      isMounted = false;
    };
  }, [dormId]);

  const getReviews = () => {
    return dorm && Array.isArray(dorm.reviews) ? dorm.reviews : [];
  };

  const getVisibleReviewsForDorm = (currentDormId) => {
    const reviews = getReviews();

    return reviews.filter((review) => {
      const reviewDormId = Number(review.dorm_id || review.housingId || review.dormId);
      const reviewStatus = review.review_status || review.status || "Visible";

      return reviewDormId === Number(currentDormId) && reviewStatus !== "Hidden";
    });
  };

  const calculateAverageRating = (reviews) => {
    if (reviews.length === 0) return 0;

    const total = reviews.reduce((sum, review) => {
      return sum + Number(review.rating || 0);
    }, 0);

    return (total / reviews.length).toFixed(1);
  };

  const renderStars = (rating) => {
    const value = Math.round(Number(rating) || 0);

    return [1, 2, 3, 4, 5].map((star) => {
      if (star <= value) {
        return <i key={star} className="fa-solid fa-star star-filled"></i>;
      }

      return <i key={star} className="fa-regular fa-star star-empty"></i>;
    });
  };

  const getFacilityIcon = (facility) => {
    const text = String(facility).toLowerCase();

    if (text.includes("wi")) return "fa-wifi";
    if (text.includes("laundry")) return "fa-shirt";
    if (text.includes("kitchen")) return "fa-kitchen-set";
    if (text.includes("safe")) return "fa-shield-halved";
    if (text.includes("air")) return "fa-snowflake";
    if (text.includes("parking")) return "fa-square-parking";
    if (text.includes("study")) return "fa-book";

    return "fa-circle-check";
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
    if (value === "maintenance") return "maintenance_staff";

    return "";
  };

  const isUserLoggedIn = () => {
    return (
      localStorage.getItem("authToken") ||
      localStorage.getItem("loggedInToken") ||
      localStorage.getItem("loggedInResidentId") ||
      localStorage.getItem("loggedInAdminId") ||
      localStorage.getItem("loggedInMaintenanceId") ||
      localStorage.getItem("maintenance_id")
    );
  };

  const getDashboardPath = () => {
    const userType = getLoggedInUserType();

    if (userType === "admin") return "/admin-dashboard";
    if (userType === "maintenance_staff") return "/maintenance-staff-dashboard";

    return "/student-dashboard";
  };

  const logout = () => {
    const confirmLogout = window.confirm("Are you sure you want to log out?");

    if (!confirmLogout) {
      return;
    }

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

  const renderNavbarLinks = () => {
    const loggedIn = isUserLoggedIn();

    return (
      <ul className="details-nav-links">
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
            >
              Logout
            </a>
          </li>
        ) : (
          <li>
            <a href="/login">Login</a>
          </li>
        )}
      </ul>
    );
  };

  const isResidentLoggedInForBooking = () => {
    const role = localStorage.getItem("loggedInRole");
    const userType = localStorage.getItem("loggedInUserType") || role;
    const residentId = localStorage.getItem("loggedInResidentId");
    const email = localStorage.getItem("loggedInUserEmail");
    const user = localStorage.getItem("loggedInUser");

    return (
      (userType === "student" || userType === "employee") &&
      (residentId || email || user)
    );
  };

  const getLoggedInResidentType = () => {
    const value = String(
      localStorage.getItem("loggedInUserType") ||
        localStorage.getItem("loggedInRole") ||
        ""
    ).toLowerCase();

    if (value === "student") return "student";
    if (value === "employee") return "employee";

    return "";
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

  const canCurrentUserBookDorm = () => {
    const userType = getLoggedInResidentType();

    if (!userType || !dorm) return true;

    const eligibility = normalizeEligibility(dorm.eligibility_requirements);

    if (userType === "student") {
      return eligibility === "student" || eligibility === "both";
    }

    if (userType === "employee") {
      return eligibility === "employee" || eligibility === "both";
    }

    return true;
  };

  const getEligibilityErrorMessage = () => {
    const userType = getLoggedInResidentType();
    const eligibilityText = getReadableEligibility(dorm?.eligibility_requirements);

    return `This dorm is not available for your account type. Your account type is ${userType}, while this dorm accepts: ${eligibilityText}.`;
  };

  const bookHousing = () => {
    if (!dorm) {
      alert("Dorm not found.");
      return;
    }

    const userType =
      localStorage.getItem("loggedInUserType") ||
      localStorage.getItem("loggedInRole");

    if (userType === "admin") {
      alert("Admin cannot submit booking requests.");
      return;
    }

    if (isResidentLoggedInForBooking() && !canCurrentUserBookDorm()) {
      alert(getEligibilityErrorMessage());
      return;
    }

    if (!isResidentLoggedInForBooking()) {
      localStorage.setItem("redirectAfterLogin", "booking");
      alert("Please login or register before booking.");
      window.location.href = "/login";
      return;
    }

    if (!selectedRoom) {
      alert("Please select a room first. Availability will be checked after choosing dates.");
      return;
    }

    const residentName = localStorage.getItem("loggedInUser") || "";
    const residentId = localStorage.getItem("loggedInResidentId") || "";
    const email = localStorage.getItem("loggedInUserEmail") || "";

    const bookingId = Date.now();

    const pendingBooking = {
      booking_id: bookingId,

      resident_id: residentId,
      resident_name: residentName,
      email: email,

      dorm_id: dorm.dorm_id,
      dorm_name: dorm.dorm_name,
      dorm_image: dorm.image_url || "images/aub1.jpg",

      university_name: dorm.university_name || "",
      city: dorm.city || "",
      area: dorm.area || "",

      room_id: selectedRoom.room_id,
      room_number: selectedRoom.room_number,
      room_type: selectedRoom.room_type,
      room_price: Number(selectedRoom.room_price),

      available_from: selectedRoom.available_from,
      available_to: selectedRoom.available_to,

      check_in_date: "",
      check_out_date: "",
      total_price: 0,

      booking_status: "Pending",
      document_status: "Pending",
      payment_status: "Pending",

      created_at: formatDateToday(),

      id: bookingId,
      userName: residentName,
      studentName: residentName,
      residentName: residentName,

      userEmail: email,
      studentEmail: email,
      residentEmail: email,

      housingId: dorm.dorm_id,
      housingName: dorm.dorm_name,
      housingImage: dorm.image_url || "images/aub1.jpg",
      university: dorm.university_name || "",
      location: dorm.area || dorm.city || "",

      roomId: selectedRoom.room_id,
      roomNumber: selectedRoom.room_number,
      roomType: selectedRoom.room_type,
      price: Number(selectedRoom.room_price),

      availableFrom: selectedRoom.available_from,
      availableTo: selectedRoom.available_to,

      checkInDate: "",
      checkOutDate: "",
      totalCost: 0,

      status: "Pending",
      documentStatus: "Pending",
      paymentStatus: "Pending",
    };

    localStorage.setItem("pendingBooking", JSON.stringify(pendingBooking));

    window.location.href = "/booking";
  };

  const toggleSection = (sectionName) => {
    setOpenSections((previous) => ({
      ...previous,
      [sectionName]: !previous[sectionName],
    }));
  };

  const toggleRoomDetails = (roomId) => {
    setOpenRooms((previous) => ({
      ...previous,
      [roomId]: !previous[roomId],
    }));
  };

  const getStartingPrice = () => {
    if (!dorm || !Array.isArray(dorm.rooms) || dorm.rooms.length === 0) {
      return Number(dorm?.base_price || 0);
    }

    const prices = dorm.rooms
      .map((room) => Number(room.room_price || 0))
      .filter((price) => price > 0);

    if (prices.length === 0) return Number(dorm.base_price || 0);

    return Math.min(...prices);
  };

  const getAllFacilities = () => {
    if (!dorm) return [];

    const dormFacilities = dorm.facilities || [];
    const roomFacilities = (dorm.rooms || []).flatMap((room) => {
      return room.facilities || [];
    });

    return Array.from(new Set([...dormFacilities, ...roomFacilities])).filter(Boolean);
  };

  const getRoomCountText = () => {
    if (!dorm || !Array.isArray(dorm.rooms)) return "0 rooms";

    if (dorm.rooms.length === 1) return "1 room";

    return `${dorm.rooms.length} rooms`;
  };

  const getSelectedRoomText = () => {
    if (!selectedRoom) return "No room selected yet";

    return `${selectedRoom.room_type} · Room ${selectedRoom.room_number} · $${selectedRoom.room_price}/month`;
  };

  const getShortDescription = () => {
    const text = dorm?.dorm_description || "";

    if (!text) return "No description available.";

    if (text.length <= 130) return text;

    return `${text.substring(0, 130)}...`;
  };

  const renderAccordionHeader = (sectionName, icon, title, subtitle) => {
    const isOpen = openSections[sectionName];

    return (
      <button
        type="button"
        className="accordion-header"
        onClick={() => toggleSection(sectionName)}
        aria-expanded={isOpen}
      >
        <span className="accordion-title">
          <i className={`fa-solid ${icon}`}></i>
          <span>
            <strong>{title}</strong>
            {subtitle && <small>{subtitle}</small>}
          </span>
        </span>

        <i
          className={
            isOpen
              ? "fa-solid fa-chevron-up accordion-arrow"
              : "fa-solid fa-chevron-down accordion-arrow"
          }
        ></i>
      </button>
    );
  };

  if (isLoadingDorm) {
    return (
      <div className="housing-details-page">
        <header className="details-navbar">
          <div className="details-logo">
            <h2>Baitly | بيتٌ لي</h2>
          </div>

          <nav>{renderNavbarLinks()}</nav>
        </header>

        <section className="details-page-header">
          <div className="details-page-header-content">
            <h1>Loading Dorm...</h1>
            <p>Please wait while dorm details are loaded.</p>
          </div>
        </section>
      </div>
    );
  }

  if (!dorm) {
    return (
      <div className="housing-details-page">
        <header className="details-navbar">
          <div className="details-logo">
            <h2>Baitly | بيتٌ لي</h2>
          </div>

          <nav>{renderNavbarLinks()}</nav>
        </header>

        <section className="details-page-header">
          <div className="details-page-header-content">
            <h1>Dorm Not Found</h1>
            <p>The dorm you are looking for does not exist.</p>
          </div>
        </section>
      </div>
    );
  }

  const dormReviews = getVisibleReviewsForDorm(dorm.dorm_id);
  const averageRating = calculateAverageRating(dormReviews);

  const galleryImages =
    dorm.images && dorm.images.length > 0
      ? dorm.images
      : [dorm.image_url, dorm.image_url, dorm.image_url];

  const displayedMainImage = mainImage || dorm.image_url || "images/aub1.jpg";
  const allFacilities = getAllFacilities();

  return (
    <div className="housing-details-page">
      <header className="details-navbar">
        <div className="details-logo">
          <h2>Baitly | بيتٌ لي</h2>
        </div>

        <nav>{renderNavbarLinks()}</nav>
      </header>

      <section className="details-page-header compact-details-header">
        <div className="details-page-header-content">
          <span className="details-eyebrow">{dorm.dorm_type || "Dorm"}</span>
          <h1>{dorm.dorm_name || "Dorm Details"}</h1>
          <p>Check the main details, select a room, and continue to booking.</p>
        </div>
      </section>

      <section className="housing-details-section">
        <div className="housing-details-container">
          <div className="housing-gallery">
            <div className="main-image">
              <img src={getDormImage(displayedMainImage)} alt={dorm.dorm_name} />
            </div>

            <div className="small-images">
              {galleryImages.slice(0, 4).map((image, index) => {
                const imagePath =
                  typeof image === "string"
                    ? image
                    : image.image_url || image.data || dorm.image_url;

                return (
                  <button
                    type="button"
                    className="thumbnail-button"
                    key={`${imagePath}-${index}`}
                    onClick={() => setMainImage(imagePath)}
                    aria-label="Change dorm image"
                  >
                    <img src={getDormImage(imagePath)} alt={dorm.dorm_name} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="housing-details-info">
            <div className="details-summary-header">
              <div>
                <span className="housing-badge">{dorm.dorm_type || "Dorm"}</span>
                <h2>{dorm.dorm_name}</h2>
              </div>

              <span
                className={
                  dorm.availability_status === "Full"
                    ? "details-status full"
                    : "details-status available"
                }
              >
                {dorm.availability_status || "Available"}
              </span>
            </div>

            <div className="details-quick-grid">
              <div className="quick-detail">
                <i className="fa-solid fa-location-dot"></i>
                <span>Location</span>
                <strong>{dorm.area || dorm.city || "-"}</strong>
              </div>

              <div className="quick-detail">
                <i className="fa-solid fa-dollar-sign"></i>
                <span>Starting Price</span>
                <strong>
                  {getStartingPrice() > 0 ? `$${getStartingPrice()}/month` : "-"}
                </strong>
              </div>

              <div className="quick-detail">
                <i className="fa-solid fa-bed"></i>
                <span>Rooms</span>
                <strong>{getRoomCountText()}</strong>
              </div>

              <div className="quick-detail">
                <i className="fa-solid fa-star"></i>
                <span>Rating</span>
                <strong>
                  {dormReviews.length > 0 ? averageRating : dorm.rating || "0.0"} / 5
                </strong>
              </div>
            </div>

            <div className="selected-room-strip">
              <i className="fa-solid fa-circle-check"></i>
              <span>{getSelectedRoomText()}</span>
            </div>

            {!isResidentLoggedInForBooking() && (
              <div className="visitor-note">
                <i className="fa-solid fa-circle-info"></i>
                <span>
                  Visitors can view dorm details. Login or registration is required
                  to submit a booking request.
                </span>
              </div>
            )}

            <div className="details-accordion">
              <div className="accordion-item">
                {renderAccordionHeader(
                  "overview",
                  "fa-circle-info",
                  "Dorm Overview",
                  "Location, eligibility, rating, and description"
                )}

                {openSections.overview && (
                  <div className="accordion-content">
                    <div className="compact-info-list">
                      <p>
                        <i className="fa-solid fa-location-dot"></i>
                        <strong>Location:</strong> {dorm.area || dorm.city || "-"}
                      </p>

                      <p>
                        <i className="fa-solid fa-circle-check"></i>
                        <strong>Availability:</strong>{" "}
                        {dorm.availability_status || "Available"}
                      </p>

                      <p>
                        <i className="fa-solid fa-user-check"></i>
                        <strong>Eligibility:</strong>{" "}
                        {getReadableEligibility(dorm.eligibility_requirements)}
                      </p>

                      <p>
                        <i className="fa-solid fa-star"></i>
                        <strong>Rating:</strong>{" "}
                        <span className="rating-stars">
                          {renderStars(dormReviews.length > 0 ? averageRating : dorm.rating)}
                        </span>{" "}
                        <span className="rating-number">
                          {dormReviews.length > 0
                            ? `${averageRating} / 5 (${dormReviews.length} reviews)`
                            : `${dorm.rating || "0.0"} / 5 (0 reviews)`}
                        </span>
                      </p>
                    </div>

                    <p className="housing-description">
                      {openSections.overview ? dorm.dorm_description || getShortDescription() : getShortDescription()}
                    </p>
                  </div>
                )}
              </div>

              <div className="accordion-item">
                {renderAccordionHeader(
                  "rooms",
                  "fa-bed",
                  "Available Rooms",
                  "Choose one room before booking"
                )}

                {openSections.rooms && (
                  <div className="accordion-content">
                    {dorm.rooms && dorm.rooms.length > 0 ? (
                      <div className="room-types">
                        {dorm.rooms.map((room) => {
                          const isFull = room.availability_status === "Full";
                          const isSelected =
                            selectedRoom && selectedRoom.room_id === room.room_id;
                          const isRoomOpen = !!openRooms[room.room_id];

                          return (
                            <div
                              className={
                                isSelected
                                  ? "room-box selected-room-box"
                                  : "room-box"
                              }
                              key={room.room_id}
                            >
                              <div className="room-compact-row">
                                <div className="room-main-summary">
                                  {room.image_url && (
                                    <img
                                      src={getDormImage(room.image_url)}
                                      alt="Room"
                                      className="room-detail-image"
                                    />
                                  )}

                                  <div>
                                    <h3>{room.room_type}</h3>
                                    <p>
                                      Room {room.room_number} · Capacity{" "}
                                      {room.room_capacity}
                                    </p>
                                    <span
                                      className={
                                        isFull
                                          ? "room-status-pill full"
                                          : "room-status-pill available"
                                      }
                                    >
                                      {room.availability_status}
                                    </span>
                                  </div>
                                </div>

                                <div className="room-price-action">
                                  <strong>${room.room_price} / month</strong>

                                  <button
                                    type="button"
                                    className={
                                      isSelected
                                        ? "select-room-btn selected-room"
                                        : "select-room-btn"
                                    }
                                    onClick={() => setSelectedRoom(room)}
                                  >
                                    {isSelected
                                      ? "Selected"
                                      : isFull
                                      ? "Check Dates"
                                      : "Select"}
                                  </button>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="room-more-btn"
                                onClick={() => toggleRoomDetails(room.room_id)}
                              >
                                {isRoomOpen ? "Hide Details" : "View Details"}
                                <i
                                  className={
                                    isRoomOpen
                                      ? "fa-solid fa-chevron-up"
                                      : "fa-solid fa-chevron-down"
                                  }
                                ></i>
                              </button>

                              {isRoomOpen && (
                                <div className="room-extra-details">
                                  <p>
                                    <strong>Occupancy Limit:</strong>{" "}
                                    {room.occupancy_limit}
                                  </p>
                                  <p>
                                    <strong>Current Occupancy:</strong>{" "}
                                    {room.current_occupancy || 0}
                                  </p>
                                  <p>
                                    <strong>Available From:</strong>{" "}
                                    {room.available_from}
                                  </p>
                                  <p>
                                    <strong>Available To:</strong>{" "}
                                    {room.available_to}
                                  </p>
                                  <p>
                                    <strong>Facilities:</strong>{" "}
                                    {room.facilities && room.facilities.length > 0
                                      ? room.facilities.join(", ")
                                      : "No room facilities listed"}
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="empty-inline">No rooms available for this dorm.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="accordion-item">
                {renderAccordionHeader(
                  "facilities",
                  "fa-wifi",
                  "Facilities",
                  `${allFacilities.length} listed`
                )}

                {openSections.facilities && (
                  <div className="accordion-content">
                    <div className="facilities-container compact-facilities">
                      {allFacilities.length > 0 ? (
                        allFacilities.map((facility) => (
                          <div className="facility-box" key={facility}>
                            <i className={`fa-solid ${getFacilityIcon(facility)}`}></i>
                            <h3>{facility}</h3>
                          </div>
                        ))
                      ) : (
                        <div className="facility-box">
                          <i className="fa-solid fa-circle-info"></i>
                          <h3>No facilities listed</h3>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="accordion-item">
                {renderAccordionHeader(
                  "reviews",
                  "fa-star",
                  "Resident Reviews",
                  `${dormReviews.length} reviews`
                )}

                {openSections.reviews && (
                  <div className="accordion-content">
                    <div className="reviews-container compact-reviews">
                      {dormReviews.length === 0 ? (
                        <div className="review-card">
                          <div className="review-header">
                            <h3>No reviews yet</h3>
                            <span>
                              <i className="fa-solid fa-star"></i> 0.0 / 5
                            </span>
                          </div>
                          <p>
                            Be the first resident to review this dorm after
                            completing a booking.
                          </p>
                        </div>
                      ) : (
                        dormReviews.map((review, index) => (
                          <div className="review-card" key={review.review_id || index}>
                            <div className="review-header">
                              <h3>
                                {review.resident_name ||
                                  review.residentName ||
                                  review.userName ||
                                  "Resident"}
                              </h3>

                              <span className="review-stars">
                                {renderStars(review.rating)}
                                {review.rating} / 5
                              </span>
                            </div>

                            <p>{review.review_comment || review.comment || ""}</p>

                            <small>
                              <i className="fa-solid fa-calendar-days"></i>{" "}
                              {review.created_at ||
                                review.createdAt ||
                                review.date ||
                                ""}
                            </small>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="details-actions">
              <button type="button" className="btn primary-btn" onClick={bookHousing}>
                Book Selected Room
              </button>

              <a href="/housings" className="btn secondary-btn">
                Back to Dorms
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="details-footer">
        <div className="details-footer-container">
          <div className="details-footer-box">
            <h3>Baitly | بيتٌ لي</h3>
            <p>
              A modern dorm booking platform that helps students and employees
              find safe, comfortable, and affordable accommodation.
            </p>
          </div>

          <div className="details-footer-box">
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

          <div className="details-footer-box">
            <h3>Contact Info</h3>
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

          <div className="details-footer-box">
            <h3>Follow Us</h3>
            <div className="details-social-icons">
              <a href="/" aria-label="Facebook">
                <i className="fa-brands fa-facebook-f"></i>
              </a>
              <a href="/" aria-label="Instagram">
                <i className="fa-brands fa-instagram"></i>
              </a>
            </div>
          </div>
        </div>

        <div className="details-footer-bottom">
          <p>&copy; 2026 Baitly | بيتٌ لي. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default HousingDetailsPage;
