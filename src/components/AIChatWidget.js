import React, { useEffect, useRef, useState } from "react";
import "./AIChatWidget.css";
import { aiChatApi, dormApi, getArrayFromResponse } from "../api/api";
import { housingsData } from "../data/housingsData";

const OUT_OF_SCOPE_REPLY =
  "Sorry, I can only help with Baitly dorm-related questions and website actions. You can ask me about finding a dorm, room prices, booking steps, payments, reviews, maintenance requests, notifications, or how to use Baitly.";

const GREETING_REPLY =
  "Hi! I’m Baitly Bot 🤖 I can help you find suitable dorms, compare room prices, understand booking steps, payments, reviews, maintenance requests, and other Baitly website actions.";

function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text:
        "Hi! I’m Baitly Bot 🤖 Tell me your city, budget, room type, and whether you are a student or employee, and I’ll suggest suitable dorms for you.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const chatBodyRef = useRef(null);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen]);

  const getStoredRole = () => {
    return String(
      localStorage.getItem("loggedInRole") ||
        localStorage.getItem("loggedInUserType") ||
        ""
    ).toLowerCase();
  };

  const shouldHideChatbot = () => {
    const role = getStoredRole();

    const hasAdminId = localStorage.getItem("loggedInAdminId");
    const hasMaintenanceId =
      localStorage.getItem("loggedInMaintenanceId") ||
      localStorage.getItem("maintenance_id");

    if (role.includes("admin")) return true;

    if (
      role.includes("maintenance") ||
      role.includes("maintenance_staff") ||
      role.includes("staff")
    ) {
      return true;
    }

    if (hasAdminId) return true;
    if (hasMaintenanceId) return true;

    return false;
  };

  const getUserType = () => {
    const value = String(
      localStorage.getItem("loggedInUserType") ||
        localStorage.getItem("loggedInRole") ||
        ""
    ).toLowerCase();

    if (value.includes("student")) return "student";
    if (value.includes("employee")) return "employee";

    return "";
  };

  const normalizeMessage = (value) => {
    return String(value || "").trim().toLowerCase();
  };

  const isGreetingOnly = (message) => {
    const cleanMessage = normalizeMessage(message)
      .replace(/[^a-z0-9\u0600-\u06FF\s]/g, "")
      .trim();

    const greetings = [
      "hi",
      "hello",
      "hey",
      "salam",
      "مرحبا",
      "اهلا",
      "أهلا",
      "هلا",
      "hi bot",
      "hello bot",
      "hi baitly",
      "hello baitly",
      "what can you do",
      "how can you help",
      "help",
    ];

    return greetings.includes(cleanMessage);
  };

  const isMessageInBaitlyScope = (message) => {
    const text = normalizeMessage(message);

    const allowedKeywords = [
      "baitly",
      "dorm",
      "dorms",
      "housing",
      "house",
      "room",
      "rooms",
      "stay",
      "accommodation",
      "student",
      "students",
      "employee",
      "employees",
      "worker",
      "university",
      "campus",
      "city",
      "area",
      "location",
      "beirut",
      "hamra",
      "hadath",
      "fanar",
      "byblos",
      "jbeil",
      "tripoli",
      "saida",
      "sidon",
      "zahle",
      "zgharta",
      "ghobeiry",
      "ras maska",
      "budget",
      "price",
      "prices",
      "cost",
      "cheap",
      "affordable",
      "expensive",
      "single",
      "double",
      "triple",
      "shared",
      "studio",
      "apartment",
      "private",
      "available",
      "availability",
      "facilities",
      "facility",
      "wifi",
      "wi-fi",
      "laundry",
      "parking",
      "kitchen",
      "study",
      "booking",
      "book",
      "reserve",
      "reservation",
      "check-in",
      "check out",
      "check-out",
      "document",
      "documents",
      "upload",
      "payment",
      "payments",
      "pay",
      "stripe",
      "review",
      "reviews",
      "rating",
      "ratings",
      "maintenance",
      "request",
      "requests",
      "notification",
      "notifications",
      "login",
      "log in",
      "register",
      "registration",
      "account",
      "profile",
      "dashboard",
      "admin",
      "resident",
      "حجز",
      "سكن",
      "غرفة",
      "غرف",
      "طالب",
      "موظف",
      "جامعة",
      "دفع",
      "صيانة",
      "مراجعة",
      "تقييم",
      "اشعار",
      "إشعار",
      "تسجيل",
    ];

    const hasAllowedKeyword = allowedKeywords.some((keyword) => {
      return text.includes(keyword);
    });

    if (hasAllowedKeyword) return true;

    const hasNumber = /\b\d{2,5}\b/.test(text);
    const hasHousingClue =
      text.includes("$") ||
      text.includes("under") ||
      text.includes("below") ||
      text.includes("around") ||
      text.includes("near") ||
      text.includes("looking for");

    return hasNumber && hasHousingClue;
  };

  const getLocalScopeReply = (userMessage) => {
    if (isGreetingOnly(userMessage)) {
      return GREETING_REPLY;
    }

    if (!isMessageInBaitlyScope(userMessage)) {
      return OUT_OF_SCOPE_REPLY;
    }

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

  const normalizeRoomType = (value) => {
    const text = String(value || "").toLowerCase();

    if (text.includes("single")) return "single";
    if (text.includes("double")) return "double";
    if (text.includes("triple")) return "triple";
    if (text.includes("shared")) return "shared";
    if (text.includes("studio")) return "studio";
    if (text.includes("apartment")) return "apartment";

    return "";
  };

  const normalizeDorm = (dorm) => {
    const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

    return {
      ...dorm,
      dorm_id: dorm.dorm_id || dorm.id,
      dorm_name: dorm.dorm_name || dorm.name || "Dorm Name",
      city: dorm.city || dorm.location || "",
      area: dorm.area || "",
      university_name: dorm.university_name || dorm.university || "",
      eligibility_requirements:
        dorm.eligibility_requirements ||
        dorm.eligibility ||
        "Students and Employees",
      availability_status:
        dorm.availability_status || dorm.status || dorm.availability || "Available",
      base_price: Number(dorm.base_price || dorm.price || 0),
      rooms: rooms.map((room) => ({
        ...room,
        room_id: room.room_id || room.roomId,
        room_number: room.room_number || room.roomNumber || "",
        room_type: room.room_type || room.type || "Room",
        room_price: Number(room.room_price || room.price || dorm.base_price || 0),
        availability_status:
          room.availability_status || room.status || "Available",
      })),
    };
  };

  const getStartingPrice = (dorm) => {
    const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];

    const prices = rooms
      .map((room) => Number(room.room_price || room.price || 0))
      .filter((price) => price > 0);

    if (prices.length > 0) return Math.min(...prices);

    return Number(dorm.base_price || dorm.price || 0);
  };

  const extractRequestFacts = (text) => {
    const lower = String(text || "").toLowerCase();

    const cities = [
      "beirut",
      "hamra",
      "hadath",
      "fanar",
      "byblos",
      "zahle",
      "zgharta",
      "ghobeiry",
      "ras maska",
      "tripoli",
    ];

    const city = cities.find((item) => lower.includes(item)) || "";

    const requestedUserType = lower.includes("employee")
      ? "employee"
      : lower.includes("student")
      ? "student"
      : getUserType();

    const roomType = normalizeRoomType(lower);

    const moneyMatches = lower.match(/\d+/g) || [];
    const numbers = moneyMatches.map((item) => Number(item)).filter(Boolean);
    const budget = numbers.length > 0 ? Math.max(...numbers) : 0;

    return {
      city,
      userType: requestedUserType,
      roomType,
      budget,
    };
  };

  const getDormsForFallback = async () => {
    try {
      const response = await dormApi.getDorms();
      const apiDorms = getArrayFromResponse(response).map(normalizeDorm);

      if (apiDorms.length > 0) return apiDorms;
    } catch (error) {
      console.warn("Could not load dorms for local AI fallback:", error);
    }

    const savedDorms = JSON.parse(localStorage.getItem("dorms") || "[]");
    const savedHousings = JSON.parse(localStorage.getItem("housings") || "[]");

    if (Array.isArray(savedDorms) && savedDorms.length > 0) {
      return savedDorms.map(normalizeDorm);
    }

    if (Array.isArray(savedHousings) && savedHousings.length > 0) {
      return savedHousings.map(normalizeDorm);
    }

    return housingsData.map(normalizeDorm);
  };

  const getLocalRecommendation = async (userMessage) => {
    const facts = extractRequestFacts(userMessage);
    const dorms = await getDormsForFallback();

    if (!dorms || dorms.length === 0) {
      return "I could not load dorm listings right now. Please make sure Laravel is running, then try again.";
    }

    const scoredDorms = dorms
      .map((dorm) => {
        const rooms = Array.isArray(dorm.rooms) ? dorm.rooms : [];
        const startingPrice = getStartingPrice(dorm);
        const eligibility = normalizeEligibility(dorm.eligibility_requirements);

        const availableRooms = rooms.filter((room) => {
          return String(room.availability_status || "Available").toLowerCase() !== "full";
        });

        const matchingRooms = availableRooms.filter((room) => {
          const roomType = normalizeRoomType(room.room_type || room.type);
          const roomPrice = Number(room.room_price || room.price || startingPrice || 0);

          const matchesRoomType = !facts.roomType || roomType === facts.roomType;
          const matchesBudget = !facts.budget || !roomPrice || roomPrice <= facts.budget;

          return matchesRoomType && matchesBudget;
        });

        let score = 0;

        if (facts.city) {
          const cityText = `${dorm.city || ""} ${dorm.area || ""}`.toLowerCase();
          if (cityText.includes(facts.city)) score += 4;
        }

        if (facts.userType) {
          if (eligibility === facts.userType || eligibility === "both") score += 3;
          else score -= 4;
        }

        if (facts.roomType && matchingRooms.length > 0) score += 3;
        if (facts.budget && startingPrice > 0 && startingPrice <= facts.budget) score += 2;
        if (availableRooms.length > 0) score += 2;

        return {
          dorm,
          score,
          startingPrice,
          matchingRooms,
          availableRooms,
        };
      })
      .filter((item) => {
        if (facts.userType) {
          const eligibility = normalizeEligibility(item.dorm.eligibility_requirements);
          if (eligibility !== facts.userType && eligibility !== "both") return false;
        }

        if (facts.city) {
          const cityText = `${item.dorm.city || ""} ${item.dorm.area || ""}`.toLowerCase();
          if (!cityText.includes(facts.city)) return false;
        }

        if (facts.roomType && item.matchingRooms.length === 0) return false;
        if (facts.budget && item.startingPrice > facts.budget) return false;

        return true;
      })
      .sort((a, b) => b.score - a.score || a.startingPrice - b.startingPrice)
      .slice(0, 3);

    if (scoredDorms.length === 0) {
      return (
        "I checked the current Baitly dorm listings, but I could not find an exact match.\n" +
        "Try changing one detail, for example: a higher budget, another city, or another room type."
      );
    }

    const intro = "I checked the current Baitly dorm listings. These options look suitable:";

    const lines = scoredDorms.map((item, index) => {
      const dorm = item.dorm;
      const roomNames =
        item.matchingRooms.length > 0
          ? item.matchingRooms
              .slice(0, 2)
              .map((room) => room.room_type || "Room")
              .join(", ")
          : item.availableRooms
              .slice(0, 2)
              .map((room) => room.room_type || "Room")
              .join(", ") || "Rooms available";

      return `${index + 1}. ${dorm.dorm_name} — ${dorm.area || dorm.city || "Lebanon"} — from $${item.startingPrice || 0}/month — ${roomNames}\n/housing-details?id=${dorm.dorm_id}`;
    });

    return `${intro}\n\n${lines.join("\n\n")}`;
  };

  const sendMessage = async (customMessage) => {
    const userMessage = String(customMessage || input).trim();

    if (!userMessage || isLoading) return;

    setMessages((prev) => [
      ...prev,
      {
        sender: "user",
        text: userMessage,
      },
    ]);

    setInput("");

    const localScopeReply = getLocalScopeReply(userMessage);

    if (localScopeReply) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: localScopeReply,
        },
      ]);

      return;
    }

    setIsLoading(true);

    try {
      const data = await aiChatApi.sendMessage({
        message: userMessage,
        user_type: getUserType(),
        resident_id: localStorage.getItem("loggedInResidentId") || "",
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text:
            data.reply ||
            data.message ||
            "I could not find a suitable recommendation right now.",
        },
      ]);
    } catch (error) {
      const fallbackReply = await getLocalRecommendation(userMessage);

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: fallbackReply,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      sendMessage();
    }
  };

  const openDormLink = (text) => {
    const match = String(text).match(/\/housing-details\?id=(\d+)/);

    if (!match) return;

    const dormId = match[1];

    localStorage.setItem("selectedDormId", dormId);
    localStorage.setItem("selectedHousingId", dormId);

    window.location.href = `/housing-details?id=${dormId}`;
  };

  if (shouldHideChatbot()) {
    return null;
  }

  return (
    <>
      {isOpen && (
        <div className="ai-chat-overlay" onClick={() => setIsOpen(false)} />
      )}

      {isOpen && (
        <div className="ai-chat-window">
          <div className="ai-chat-header">
            <div className="ai-chat-header-left">
              <div className="ai-chat-mini-bot">
                <span className="mini-bot-eye mini-left-eye"></span>
                <span className="mini-bot-eye mini-right-eye"></span>
                <span className="mini-bot-smile"></span>
              </div>

              <div>
                <h3>Baitly Bot</h3>
                <p>Find the dorm that feels like home</p>
              </div>
            </div>

            <button
              className="ai-chat-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              ×
            </button>
          </div>

          <div className="ai-chat-body" ref={chatBodyRef}>
            {messages.map((message, index) => (
              <div
                key={index}
                className={
                  message.sender === "user"
                    ? "ai-chat-message ai-user-message"
                    : "ai-chat-message ai-bot-message"
                }
              >
                {message.text.split("\n").map((line, lineIndex) => {
                  const isDormLink = line.includes("/housing-details?id=");

                  return (
                    <p
                      key={lineIndex}
                      className={isDormLink ? "ai-chat-dorm-link" : ""}
                      onClick={() => openDormLink(line)}
                    >
                      {line || " "}
                    </p>
                  );
                })}
              </div>
            ))}

            {messages.length === 1 && (
              <div className="ai-chat-suggestions">
                <button
                  type="button"
                  onClick={() => sendMessage("I am a student in Beirut with budget 300, single room")}
                >
                  Student · Beirut · $300
                </button>

                <button
                  type="button"
                  onClick={() => sendMessage("I am an employee in Byblos looking for a studio under 500")}
                >
                  Employee · Byblos · Studio
                </button>

                <button
                  type="button"
                  onClick={() => sendMessage("Show me shared rooms in Hadath under 250")}
                >
                  Shared · Hadath · $250
                </button>
              </div>
            )}

            {isLoading && (
              <div className="ai-chat-message ai-bot-message ai-thinking">
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}
          </div>

          <div className="ai-chat-input-area">
            <input
              type="text"
              placeholder="Example: student in Beirut, budget 300, single room"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
            />

            <button onClick={() => sendMessage()} disabled={isLoading}>
              <i className="fa-solid fa-paper-plane"></i>
            </button>
          </div>
        </div>
      )}

      {!isOpen && (
        <button
          className="ai-chat-bubble"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI chatbot"
          title="Chat with Baitly Bot"
        >
          <span className="ai-bubble-shadow"></span>

          <span className="ai-floating-dots">
            <span></span>
            <span></span>
            <span></span>
          </span>

          <span className="ai-bot-head">
            <span className="ai-bot-antenna"></span>
            <span className="ai-bot-ear ai-left-ear"></span>
            <span className="ai-bot-ear ai-right-ear"></span>

            <span className="ai-bot-face">
              <span className="ai-bot-eye ai-left-eye"></span>
              <span className="ai-bot-eye ai-right-eye"></span>
              <span className="ai-bot-mouth"></span>
            </span>
          </span>
        </button>
      )}
    </>
  );
}

export default AIChatWidget;