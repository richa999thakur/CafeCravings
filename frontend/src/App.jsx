import { useState, useEffect } from "react";
import Admin from "./pages/Admin";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Orders from "./pages/Orders";
import { io } from "socket.io-client";
import "./App.css";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap
} from "react-leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Set the default marker icons for Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow
});

const menuItems = [
  {
    name: "Cappuccino",
    price: 120,
    description: "Rich and creamy freshly brewed coffee.",
    image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=800",
    category: "Coffee"
  },
  {
    name: "Cold Coffee",
    price: 149,
    description: "Chilled coffee with creamy milk and ice.",
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=800",
    category: "Coffee"
  },
  {
    name: "Latte",
    price: 139,
    description: "Smooth espresso blended with steamed milk.",
    image: "https://images.unsplash.com/photo-1461988625982-7e46a099bf4f?w=800",
    category: "Coffee"
  },
  {
    name: "Chocolate Shake",
    price: 159,
    description: "Delicious chocolate shake with a creamy texture.",
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=800",
    category: "Beverages"
  },
  {
    name: "Pizza",
    price: 199,
    description: "Freshly baked pizza with delicious cheese.",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800",
    category: "Food"
  },
  {
    name: "Burger",
    price: 149,
    description: "Juicy burger with fresh and crispy ingredients.",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800",
    category: "Food"
  },
  {
    name: "French Fries",
    price: 99,
    description: "Golden crispy fries with delicious seasoning.",
    image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=800",
    category: "Snacks"
  },
  {
    name: "Sandwich",
    price: 129,
    description: "Fresh vegetable sandwich with creamy filling.",
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=800",
    category: "Snacks"
  },
  {
    name: "Pasta",
    price: 179,
    description: "Creamy pasta prepared with fresh ingredients.",
    image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800",
    category: "Food"
  },
  {
    name: "Chocolate Donut",
    price: 89,
    description: "Soft donut covered with delicious chocolate.",
    image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800",
    category: "Desserts"
  },
  {
    name: "Chocolate Cake",
    price: 149,
    description: "Soft and rich chocolate cake.",
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800",
    category: "Desserts"
  },
  {
    name: "Ice Cream",
    price: 99,
    description: "Creamy and refreshing ice cream.",
    image: "https://images.unsplash.com/photo-1501446529957-6226bd447c46?w=800",
    category: "Desserts"
  }
];
// =====================================
// DELIVERY LOCATION PICKER
// =====================================

function LocationPicker({ position, setPosition }) {

  useMapEvents({
    click(e) {
      setPosition([
        e.latlng.lat,
        e.latlng.lng
      ]);
    }
  });

  return (
    <Marker
      position={position}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const location = e.target.getLatLng();

          setPosition([
            location.lat,
            location.lng
          ]);
        }
      }}
    />
  );
}
function MapCenterUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    map.setView(position, 16, {
      animate: true
    });
  }, [position, map]);

  return null;
}
function App() {
  const [showAdmin, setShowAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [profileRefresh, setProfileRefresh] = useState(0);
  const [products, setProducts] = useState(menuItems);
  const [sortOrder, setSortOrder] = useState("default");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [averageRating, setAverageRating] = useState(0);
  const [deliveryLocation, setDeliveryLocation] = useState([
    20.5937,
    78.9629
  ]);
  // =====================================
  // GET CUSTOMER CURRENT LOCATION
  // =====================================

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser!");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDeliveryLocation([
          position.coords.latitude,
          position.coords.longitude
        ]);

        alert("Current location selected successfully!");
      },
      (error) => {
        alert(
          "Unable to get location. Please allow location permission or select manually on the map."
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  };
  const [landmark, setLandmark] = useState("");
  const [productQuantity, setProductQuantity] = useState(1);
  const [customizationSelections, setCustomizationSelections] = useState({});
  const [customizationError, setCustomizationError] = useState("");
  const [wishlist, setWishlist] = useState(() => {
    try {
      const savedWishlist = localStorage.getItem("cafeCravingsWishlist");
      return savedWishlist ? JSON.parse(savedWishlist) : [];
    } catch (error) {
      return [];
    }
  });
  const [showWishlist, setShowWishlist] = useState(false);
  useEffect(() => {
    localStorage.setItem(
      "cafeCravingsWishlist",
      JSON.stringify(wishlist)
    );
  }, [wishlist]);

  const [user, setUser] = useState(null);
  // Notification States
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [countdownEnabled, setCountdownEnabled] = useState(true);

  const unreadCount = notifications.filter(
    (notification) => !notification.isRead
  ).length;
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  // COUPON STATES
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);


  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products"
        );

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();

        console.log("API Products:", data.products);

        setProducts(data.products || []);
      } catch (error) {
        console.error("Products Fetch Error:", error);
      }
    };

    fetchProducts();
  }, [showAdmin]);
  // Fetch Customer Notifications
  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        setNotifications([]);
        return;
      }

      const response = await fetch(
        "http://localhost:5000/api/orders/notifications",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok) {
        setNotifications(data.notifications || []);
      }
    } catch (error) {
      console.error("Notification Fetch Error:", error);
    }
  };

  // Mark One Notification as Read
  const markNotificationAsRead = async (notificationId) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `http://localhost:5000/api/orders/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notification) =>
            notification._id === notificationId
              ? { ...notification, isRead: true }
              : notification
          )
        );
      }
    } catch (error) {
      console.error("Mark Notification Read Error:", error);
    }
  };
  // Mark All Notifications as Read
  const markAllNotificationsAsRead = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:5000/api/orders/notifications/read-all",
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notification) => ({
            ...notification,
            isRead: true
          }))
        );
      }
    } catch (error) {
      console.error("Mark All Read Error:", error);
    }
  };
  // Load Notifications after Login
  useEffect(() => {
    if (user) {
      fetchNotifications();
    } else {
      setNotifications([]);
    }
  }, [user]);
  // REAL-TIME SOCKET.IO NOTIFICATIONS
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!user || !token) {
      return;
    }

    const socket = io("http://localhost:5000", {
      auth: {
        token
      }
    });

    socket.on("connect", () => {
      console.log("Real-Time Notifications Connected!");
    });

    socket.on("notification:new", (notification) => {
      console.log("New Real-Time Notification:", notification);

      setNotifications((prev) => [
        notification,
        ...prev.filter(
          (item) => item._id !== notification._id
        )
      ]);
    });
    // REAL-TIME COUNTDOWN VISIBILITY
    socket.on("countdown:visibility", (data) => {
      setCountdownEnabled(data.enabled);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket Connection Error:", error.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);
  // FETCH GLOBAL COUNTDOWN VISIBILITY
  useEffect(() => {
    if (!user) {
      setCountdownEnabled(true);
      return;
    }

    const token = localStorage.getItem("token");

    const fetchCountdownSetting = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/settings/countdown",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (response.ok) {
          setCountdownEnabled(data.countdownEnabled);
        }
      } catch (error) {
        console.error("Countdown Setting Error:", error);
      }
    };

    fetchCountdownSetting();
  }, [user]);

  const categories = ["All", "Coffee", "Food", "Snacks", "Desserts"];

  const filteredProducts = products
    .filter((item) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch = search === "" ||
        item.name.toLowerCase().includes(search);

      const matchesCategory =
        activeCategory === "All" ||
        item.category === activeCategory;

      const isAvailable = item.available !== false;

      return matchesSearch && matchesCategory && isAvailable;
    })
    .sort((a, b) => {
      if (sortOrder === "lowToHigh") {
        return a.price - b.price;
      }

      if (sortOrder === "highToLow") {
        return b.price - a.price;
      }

      return 0;
    });
  const isAdmin = String(user?.role || "").toLowerCase() === "admin";
  console.log("USER DATA:", user);
  console.log("USER ROLE:", user?.role);
  const totalPrice = cart.reduce(
    (total, item) => total + item.price * (item.quantity || 1),
    0
  );

  const addToCart = (item, quantity = 1) => {
    try {
      if (!item || !item._id) {
        alert("Product information is missing!");
        return false;
      }

      const groups = item.customizationGroups || [];

      // Validate required groups
      for (const group of groups) {
        const groupId = String(group._id);

        const selectedOptions =
          customizationSelections[groupId]?.optionIds || [];

        if (group.required && selectedOptions.length === 0) {
          const message = `Please select an option for ${group.name}.`;
          setCustomizationError(message);
          alert(message);
          return false;
        }

        if (
          group.type === "single" &&
          selectedOptions.length > 1
        ) {
          alert(`Select only one option for ${group.name}.`);
          return false;
        }
      }

      // Prepare customizations
      const customizations = [];
      let customizationPrice = 0;
      const customizationNames = [];

      groups.forEach((group) => {
        const groupId = String(group._id);

        const optionIds =
          customizationSelections[groupId]?.optionIds || [];

        if (optionIds.length > 0) {
          const validOptionIds = [];

          optionIds.forEach((optionId) => {
            const option = group.options?.find(
              (opt) => String(opt._id) === String(optionId)
            );

            if (option && option.available !== false) {
              validOptionIds.push(String(option._id));

              customizationPrice += Number(option.extraPrice || 0);
              customizationNames.push(option.name);
            }
          });

          if (validOptionIds.length > 0) {
            customizations.push({
              groupId,
              optionIds: validOptionIds
            });
          }
        }
      });

      const unitPrice =
        Number(item.price) + customizationPrice;

      const newCartItem = {
        ...item,
        product: item._id,
        price: unitPrice,
        customizationPrice,
        customizations,
        customizationNames,
        quantity: Number(quantity) || 1
      };

      const customizationKey = JSON.stringify(
        customizations
          .map((group) => ({
            groupId: group.groupId,
            optionIds: [...group.optionIds].sort()
          }))
          .sort((a, b) =>
            a.groupId.localeCompare(b.groupId)
          )
      );

      setCart((prevCart) => {
        const existingIndex = prevCart.findIndex((cartItem) => {
          const existingKey = JSON.stringify(
            (cartItem.customizations || [])
              .map((group) => ({
                groupId: String(group.groupId),
                optionIds: [...(group.optionIds || [])]
                  .map(String)
                  .sort()
              }))
              .sort((a, b) =>
                a.groupId.localeCompare(b.groupId)
              )
          );

          return (
            String(cartItem.product || cartItem._id) ===
            String(item._id) &&
            existingKey === customizationKey
          );
        });

        if (existingIndex !== -1) {
          return prevCart.map((cartItem, index) =>
            index === existingIndex
              ? {
                ...cartItem,
                quantity:
                  Number(cartItem.quantity || 1) +
                  newCartItem.quantity
              }
              : cartItem
          );
        }

        return [...prevCart, newCartItem];
      });

      setCustomizationError("");
      alert(`${item.name} added to cart successfully!`);

      return true;

    } catch (error) {
      console.error("Add To Cart Error:", error);
      alert("Unable to add product. Please try again.");
      return false;
    }
  };
  const removeFromCart = (index) => {
    setCart((previous) =>
      previous.filter((item, i) => i !== index)
    );
  };
  // APPLY COUPON
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      alert("Please enter a coupon code!");
      return;
    }

    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    try {
      setCouponLoading(true);

      const token = localStorage.getItem("token");

      if (!token) {
        alert("Please login first!");
        setShowLogin(true);
        return;
      }

      const response = await fetch(
        "http://localhost:5000/api/coupons/validate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            code: couponCode.trim().toUpperCase(),
            orderAmount: totalPrice
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setAppliedCoupon(null);
        throw new Error(data.message || "Invalid coupon!");
      }

      setAppliedCoupon({
        code: couponCode.trim().toUpperCase(),
        discount: data.discount,
        finalAmount: data.finalAmount,
        orderAmount: totalPrice
      });
      alert("Coupon applied successfully!");

    } catch (error) {
      setAppliedCoupon(null);
      alert(error.message);
    } finally {
      setCouponLoading(false);
    }
  };
  const handleLogin = async (email, password) => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ email, password })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Login failed!");
        return;
      }

      localStorage.setItem("token", data.token);

      const profileResponse = await fetch(
        "http://localhost:5000/api/auth/profile",
        {
          headers: {
            Authorization: `Bearer ${data.token}`
          }
        }
      );

      const profileData = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error("Unable to fetch user profile");
      }

      // FETCH CUSTOMER WISHLIST
      const wishlistResponse = await fetch(
        "http://localhost:5000/api/wishlist",
        {
          headers: {
            Authorization: `Bearer ${data.token}`
          }
        }
      );

      const wishlistData = await wishlistResponse.json();

      if (!wishlistResponse.ok) {
        throw new Error(
          wishlistData.message || "Unable to fetch wishlist"
        );
      }

      setWishlist(
        (wishlistData.wishlist?.products || []).map(
          product => typeof product === "object"
            ? product._id
            : product
        )
      );

      setUser(profileData.user);
      setShowLogin(false);
      setShowRegister(false);

      alert("Login successful!");

    } catch (error) {
      alert(error.message);
    }
  };
  const fetchReviews = async (product) => {
    try {
      const productId = product._id || product.name;

      const response = await fetch(
        `http://localhost:5000/api/reviews/${productId}`
      );

      const data = await response.json();

      if (response.ok) {
        setReviews(data);

        const average = data.length > 0
          ? data.reduce((sum, item) => sum + item.rating, 0) / data.length
          : 0;

        setAverageRating(average);
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
    }
  };
  const handleSubmitReview = async () => {
    if (!selectedProduct) return;

    if (!reviewComment.trim()) {
      alert("Please write your review!");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login first!");
      setShowLogin(true);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/reviews",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            productId: selectedProduct._id || selectedProduct.name,
            productName: selectedProduct.name,
            rating,
            comment: reviewComment
          })
        }
      );

      const data = await response.json();

      if (response.ok) {
        alert("Review submitted successfully!");

        setReviewComment("");
        setRating(5);

        fetchReviews(selectedProduct);
      } else {
        alert(data.message || "Failed to submit review");
      }
    } catch (error) {
      console.error("Review Error:", error);
      alert("Something went wrong!");
    }
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    if (!address.trim() || !phone.trim()) {
      alert("Please enter address and phone number!");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      alert("Enter valid 10-digit phone number!");
      return;
    }

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("Please login first!");
        setShowLogin(true);
        return;
      }

      const response = await fetch(
        "http://localhost:5000/api/orders",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              product: item.product || item._id,
              name: item.name,
              price: item.price,
              quantity: item.quantity || 1,
              customizations: item.customizations || [],
              customizationPrice: item.customizationPrice || 0
            })),
            address,
            landmark,
            phone,

            deliveryLocation: {
              latitude: deliveryLocation[0],
              longitude: deliveryLocation[1]
            },

            couponCode:
              appliedCoupon && appliedCoupon.orderAmount === totalPrice
                ? appliedCoupon.code
                : null
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Order failed");
      }

      setCart([]);
      setAddress("");
      setLandmark("");
      setPhone("");
      setAppliedCoupon(null);
      setCouponCode("");
      setDeliveryLocation([20.5937, 78.9629]);

      alert("Order placed successfully!");
    } catch (error) {
      alert(error.message);
    }
  };
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setUser(null);
        return;
      }

      try {
        const response = await fetch(
          "http://localhost:5000/api/auth/profile",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (response.ok) {
          console.log("PROFILE RESPONSE:", data);
          setUser(data.user);
          console.log("Logged in user:", data.user);
        } else {
          localStorage.removeItem("token");
          setUser(null);
        }
      } catch (error) {
        console.log("Profile Error:", error);
      }
    };

    fetchProfile();
  }, [showLogin, showRegister, profileRefresh]);

  const handleLogout = () => {
    localStorage.removeItem("token");

    setUser(null);
    setWishlist([]);
    setShowOrders(false);
    setShowAdmin(false);
    setShowWishlist(false);

    alert("Logout successful!");
  };

  const goHome = () => {
    setShowOrders(false);
    setShowAdmin(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const toggleWishlist = async (product) => {
    const productId = product._id;

    if (!productId) {
      alert("Product ID not found");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please login to use wishlist");
      return;
    }

    const isAlreadyWishlisted = wishlist.includes(productId);

    try {
      const response = await fetch(
        isAlreadyWishlisted
          ? `http://localhost:5000/api/wishlist/remove/${productId}`
          : "http://localhost:5000/api/wishlist/add",
        {
          method: isAlreadyWishlisted ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          ...(isAlreadyWishlisted
            ? {}
            : { body: JSON.stringify({ productId }) })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Wishlist update failed");
      }

      setWishlist((prev) =>
        isAlreadyWishlisted
          ? prev.filter((id) => id !== productId)
          : [...prev, productId]
      );

    } catch (error) {
      console.error("Wishlist Error:", error);
      alert(error.message);
    }
  };
  if (showLogin) {
    return (
      <Login
        onRegister={() => {
          setShowLogin(false);
          setShowRegister(true);
        }}
        onLogin={handleLogin}
      />
    );
  }

  if (showRegister) {
    return (
      <Register
        onLogin={() => {
          setShowRegister(false);
          setShowLogin(true);
        }}
      />
    );
  }

  return (
    <div className="app">

      {/* NAVIGATION */}
      <nav className="site-navbar">

        <div className="nav-brand" onClick={goHome}>
          <span className="brand-icon">☕</span>
          <span>Cafe<span>Cravings</span></span>
        </div>

        <div className="nav-links">
          <button onClick={goHome}>Home</button>

          <a href="#menu" onClick={() => {
            setShowOrders(false);
            setShowAdmin(false);
          }}>
            Menu
          </a>

          <a href="#about">About</a>

          <button onClick={() => {
            setShowOrders(true);
            setShowAdmin(false);
          }}>
            My Orders
          </button>
          {isAdmin && (
            <button
              onClick={() => {
                setShowAdmin(true);
                setShowOrders(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Admin Dashboard
            </button>
          )}
        </div>

        <div className="nav-actions">
          {/* NOTIFICATION BUTTON */}
          {user && (
            <div className="notification-wrapper">
              <button
                className="notification-nav-btn"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  fetchNotifications();
                }}
              >
                🔔
                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          )}
          <button
            className="cart-nav-button"
            onClick={() => {
              setShowOrders(false);
              setShowAdmin(false);
              document.getElementById("cart")?.scrollIntoView({
                behavior: "smooth"
              });
            }}

          >
            🛒 Cart <span>{cart.length}</span>
          </button>
          <button
            className="wishlist-nav-btn"
            onClick={() => setShowWishlist(true)}
          >
            ❤️ Wishlist ({wishlist.length})
          </button>

          {user ? (
            <button className="nav-login-button" onClick={handleLogout}>
              Logout
            </button>
          ) : (
            <button
              className="nav-login-button"
              onClick={() => setShowLogin(true)}
            >
              Login
            </button>
          )}
        </div>

      </nav>
      {/* NOTIFICATION PANEL */}
      {showNotifications && user && (
        <div className="notification-panel">

          <div className="notification-header">
            <h3>🔔 Notifications</h3>

            <button onClick={() => setShowNotifications(false)}>
              ✕
            </button>
          </div>

          <button
            className="mark-all-read-btn"
            onClick={markAllNotificationsAsRead}
            disabled={unreadCount === 0}
          >
            Mark All as Read
          </button>

          <div className="notification-list">

            {notifications.length === 0 ? (
              <p className="no-notifications">
                No notifications yet.
              </p>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-item ${notification.isRead ? "read" : "unread"
                    }`}
                  onClick={() =>
                    markNotificationAsRead(notification._id)
                  }
                >
                  <h4>{notification.title}</h4>

                  <p>{notification.message}</p>

                  <small>
                    {new Date(notification.createdAt).toLocaleString()}
                  </small>
                </div>
              ))
            )}

          </div>
        </div>
      )}

      {/* USER PAGES */}

      {showAdmin && isAdmin ? (
        <Admin />
      ) : showOrders ? (
        <Orders
          user={user}
          countdownEnabled={countdownEnabled}
        />
      ) : (
        <>

          {/* HERO SECTION */}
          <section className="home-hero" id="home">

            <div className="hero-content">

              <span className="hero-tag">
                ✦ WELCOME TO CAFÉCRAVINGS
              </span>

              {user && (
                <p className="welcome-message">
                  Welcome back, {user.name}!
                </p>
              )}

              <h1>
                Every Sip Tells
                <br />
                <span>A Delicious Story.</span>
              </h1>

              <p className="hero-description">
                Experience the perfect blend of freshly brewed coffee,
                delicious food and unforgettable moments.
              </p>

              <div className="hero-buttons">
                <button
                  className="primary-hero-button"
                  onClick={() =>
                    document.getElementById("menu")?.scrollIntoView({
                      behavior: "smooth"
                    })
                  }
                >
                  Explore Our Menu →
                </button>

                <a href="#about" className="secondary-hero-button">
                  Discover More
                </a>
              </div>

              <div className="hero-features">
                <div>
                  <strong>Fresh</strong>
                  <span>Daily Ingredients</span>
                </div>

                <div>
                  <strong>Quality</strong>
                  <span>Made With Love</span>
                </div>

                <div>
                  <strong>Delicious</strong>
                  <span>Every Single Bite</span>
                </div>
              </div>

            </div>

            <div className="hero-image-wrapper">
              <img
                src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1000"
                alt="Freshly brewed coffee"
              />

              <div className="hero-image-label">
                <span>☕</span>
                <div>
                  <strong>Freshly Brewed</strong>
                  <p>Made just for you</p>
                </div>
              </div>
            </div>

          </section>

          {/* MENU SECTION */}
          <section className="premium-menu-section" id="menu">

            <div className="section-heading">
              <span>OUR COLLECTION</span>
              <h2>Explore Our Special Menu</h2>
              <p>
                Handpicked favourites, freshly prepared for your happiness.
              </p>
            </div>

            <select
              className="premium-sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="default">Default Sorting</option>
              <option value="lowToHigh">Price: Low to High</option>
              <option value="highToLow">Price: High to Low</option>
            </select>
            <div className="premium-category-filter">

              {categories.map((category) => (
                <button
                  key={category}
                  className={activeCategory === category ? "active" : ""}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}

            </div>

            <div className="premium-search-container">
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span>🔍</span>
            </div>


            <div className="premium-menu-grid">


              {filteredProducts.length === 0 ? (
                <div className="no-products-found">
                  <h2>🔍 No Products Found</h2>
                  <p>Sorry! We couldn't find any matching products.</p>
                </div>
              ) : (
                filteredProducts.map((item) => (
                  <article className="premium-food-card" key={item._id || item.name}>

                    <div className="food-image-wrapper">
                      <button
                        className="wishlist-btn"
                        onClick={() => toggleWishlist(item)}
                        title="Add to Wishlist"
                      >
                        {wishlist.includes(item._id || item.name) ? "❤️" : "🤍"}
                      </button>
                      <img
                        src={item.image || "https://placehold.co/400x300?text=CafeCravings"}
                        alt={item.name}
                      />
                      <span className="food-category">
                        {item.category}
                      </span>
                    </div>

                    <div className="food-card-content">

                      <h3>{item.name}</h3>

                      <p>{item.description}</p>

                      <div className="food-card-bottom">
                        <strong>₹{item.price}</strong>

                        <div className="food-card-buttons">

                          <button
                            className="view-details-btn"
                            onClick={() => {
                              setSelectedProduct(item);
                              fetchReviews(item);
                              setRating(5);
                              setReviewComment("");
                            }}
                          >
                            View Details
                          </button>

                          <button
                            onClick={() => {
                              if (item.customizationGroups?.length > 0) {
                                setCustomizationSelections({});
                                setCustomizationError("");
                                setProductQuantity(1);
                                setSelectedProduct(item);
                              } else {
                                addToCart(item);
                              }
                            }}
                          >
                            + Add to Cart
                          </button>
                        </div>
                      </div>

                    </div>

                  </article>
                ))
              )}

            </div>

          </section>
          {selectedProduct && (
            <div className="product-details-overlay">

              <div className="product-details-modal">

                <button
                  className="close-details"
                  onClick={() => setSelectedProduct(null)}
                >
                  ✕
                </button>

                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                />

                <h2>{selectedProduct.name}</h2>

                <p>{selectedProduct.description}</p>
                {/* FOOD CUSTOMIZATION */}
                {selectedProduct.customizationGroups?.length > 0 && (
                  <div className="customization-section">
                    <h3 className="customization-heading">
                      Customize Your Food 🍕
                    </h3>

                    {selectedProduct.customizationGroups.map((group) => (
                      <div className="customization-group" key={group._id}>
                        <div className="customization-group-title">
                          <span>{group.name}</span>

                          <span
                            className={
                              group.required
                                ? "customization-required"
                                : "customization-optional"
                            }
                          >
                            {group.required ? "Required" : "Optional"}
                          </span>
                        </div>

                        {group.options
                          ?.filter((option) => option.available !== false)
                          .map((option) => {
                            const selectedOptions =
                              customizationSelections[group._id]?.optionIds || [];

                            const isSelected = selectedOptions.includes(
                              option._id
                            );

                            return (
                              <label
                                className="customization-option"
                                key={option._id}
                              >
                                <span className="customization-option-left">
                                  <input
                                    type={
                                      group.type === "multiple"
                                        ? "checkbox"
                                        : "radio"
                                    }
                                    name={`customization-${group._id}`}
                                    checked={isSelected}
                                    onChange={(e) => {
                                      setCustomizationError("");

                                      setCustomizationSelections((prev) => {
                                        const currentOptions =
                                          prev[group._id]?.optionIds || [];

                                        let updatedOptions;

                                        if (group.type === "multiple") {
                                          updatedOptions = e.target.checked
                                            ? [...currentOptions, option._id]
                                            : currentOptions.filter(
                                              (id) => id !== option._id
                                            );
                                        } else {
                                          updatedOptions = [option._id];
                                        }

                                        return {
                                          ...prev,
                                          [group._id]: {
                                            optionIds: updatedOptions
                                          }
                                        };
                                      });
                                    }}
                                  />

                                  {option.name}
                                </span>

                                <span className="customization-extra-price">
                                  {Number(option.extraPrice) > 0
                                    ? `+ ₹${option.extraPrice}`
                                    : "Free"}
                                </span>
                              </label>
                            );
                          })}
                      </div>
                    ))}

                    {customizationError && (
                      <p className="customization-error">
                        {customizationError}
                      </p>
                    )}
                  </div>
                )}

                <h3>₹{selectedProduct.price}</h3>
                <div className="product-quantity-selector">

                  <button
                    onClick={() => setProductQuantity((q) => Math.max(1, q - 1))}
                  >
                    −
                  </button>

                  <span>{productQuantity}</span>

                  <button
                    onClick={() => setProductQuantity((q) => q + 1)}
                  >
                    +
                  </button>

                </div>

                {(() => {
                  const extraPrice = (selectedProduct.customizationGroups || []).reduce(
                    (total, group) => {
                      const selectedIds =
                        customizationSelections[group._id]?.optionIds || [];

                      return total + (group.options || [])
                        .filter(
                          (option) =>
                            selectedIds.includes(option._id) &&
                            option.available !== false
                        )
                        .reduce(
                          (sum, option) => sum + Number(option.extraPrice || 0),
                          0
                        );
                    },
                    0
                  );

                  return (
                    <h3>
                      Total: ₹{(Number(selectedProduct.price) + extraPrice) * productQuantity}
                    </h3>
                  );
                })()}
                {/* PRODUCT REVIEWS SECTION */}

                <div className="product-reviews">

                  <h2>Customer Reviews ⭐</h2>

                  <h3>
                    ⭐ {averageRating.toFixed(1)} / 5
                    <span> ({reviews.length} Reviews)</span>
                  </h3>

                  <div className="rating-input">
                    <p>Give Your Rating:</p>

                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        onClick={() => setRating(star)}
                        style={{
                          cursor: "pointer",
                          fontSize: "28px",
                          color: star <= rating ? "#f5a623" : "#ccc"
                        }}
                      >
                        ★
                      </span>
                    ))}
                  </div>

                  <textarea
                    placeholder="Write your review..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />

                  <button onClick={handleSubmitReview}>
                    Submit Review
                  </button>

                  <div className="all-reviews">

                    {reviews.length === 0 ? (
                      <p>No reviews yet. Be the first to review!</p>
                    ) : (
                      reviews.map((review) => (
                        <div className="single-review" key={review._id}>
                          <h4>{review.userName}</h4>

                          <p style={{ color: "#f5a623" }}>
                            {"★".repeat(review.rating)}
                            {"☆".repeat(5 - review.rating)}
                          </p>

                          <p>{review.comment}</p>

                          <small>
                            {new Date(review.createdAt).toLocaleDateString()}
                          </small>
                        </div>
                      ))
                    )}

                  </div>

                </div>

                <span>{selectedProduct.category}</span>

                <button
                  className="details-add-cart"
                  onClick={() => {
                    const added = addToCart(selectedProduct, productQuantity);

                    if (added) {
                      setSelectedProduct(null);
                      setCustomizationSelections({});
                      setCustomizationError("");
                      setProductQuantity(1);
                    }
                  }}
                >
                  + Add to Cart
                </button>

              </div>
            </div>
          )}
          {showWishlist && (
            <section className="wishlist-section">
              <h2>My Wishlist ❤️</h2>

              <button onClick={() => setShowWishlist(false)}>
                Close ×
              </button>

              <div className="premium-menu-grid">
                {products.filter((item) =>
                  wishlist.includes(item._id || item.name)
                ).length === 0 ? (
                  <p>Your Wishlist is Empty ❤️</p>
                ) : (
                  products
                    .filter((item) =>
                      wishlist.includes(item._id || item.name)
                    )
                    .map((item) => (
                      <article
                        className="premium-food-card"
                        key={item._id || item.name}
                      >
                        <img src={item.image} alt={item.name} />

                        <h3>{item.name}</h3>

                        <p>{item.description}</p>

                        <strong>₹{item.price}</strong>

                        <button onClick={() => {
                          setCustomizationSelections({});
                          setCustomizationError("");
                          setProductQuantity(1);
                          setSelectedProduct(item);

                          fetchReviews(item);
                          setRating(5);
                          setReviewComment("");
                        }}>
                          View Details
                        </button>
                        <button
                          onClick={() => {
                            if (item.customizationGroups?.length > 0) {
                              setCustomizationSelections({});
                              setCustomizationError("");
                              setProductQuantity(1);
                              setSelectedProduct(item);
                            } else {
                              addToCart(item, 1);
                            }
                          }}
                        >
                          + Add to Cart
                        </button>

                        <button onClick={() => toggleWishlist(item)}>
                          Remove
                        </button>
                      </article>
                    ))
                )}
              </div>
            </section>
          )}

          {/* ABOUT SECTION */}
          <section className="premium-about-section" id="about">

            <div className="about-image">
              <img
                src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=900"
                alt="Cafe coffee"
              />
            </div>

            <div className="about-content">
              <span>OUR STORY</span>

              <h2>
                Made With Passion,
                <br />
                Served With Love.
              </h2>

              <p>
                Welcome to CafeCravings, your little corner of happiness.
                We believe every cup of coffee and every delicious meal
                deserves to be special.
              </p>


            </div>

          </section>

          {/* CART SECTION */}
          <section className="premium-cart-section" id="cart">

            <div className="section-heading">
              <span>YOUR SELECTION</span>
              <h2>Your Shopping Cart</h2>
              <p>Review your favourites before placing your order.</p>
            </div>

            <div className="cart-layout">

              <div className="cart-items-panel">

                <h3>Cart Items ({cart.length})</h3>

                {cart.length === 0 ? (
                  <div className="empty-cart">
                    <span>🛒</span>
                    <h3>Your cart is waiting!</h3>
                    <p>Add your favourite food and coffee to get started.</p>
                    <button
                      onClick={() =>
                        document.getElementById("menu")?.scrollIntoView({
                          behavior: "smooth"
                        })
                      }
                    >
                      Explore Menu
                    </button>
                  </div>
                ) : (
                  cart.map((item, index) => (
                    <div className="cart-item" key={index}>

                      <div>
                        <h4>{item.name}</h4>

                        <p>
                          Base Price: ₹
                          {Number(item.price) - Number(item.customizationPrice || 0)}
                        </p>

                        {item.customizationNames?.length > 0 && (
                          <div className="cart-customization-details">
                            <strong>Selected Customizations:</strong>

                            {item.customizationNames.map((name, i) => (
                              <p key={i}>✓ {name}</p>
                            ))}

                            <p>
                              Extra Customization: +₹
                              {item.customizationPrice}
                            </p>
                          </div>
                        )}

                        <strong>
                          Unit Price: ₹{item.price}
                        </strong>

                        <div className="quantity-controls">
                          <button
                            onClick={() => {
                              setCart((previous) =>
                                previous.map((cartItem, i) =>
                                  i === index
                                    ? {
                                      ...cartItem,
                                      quantity: Math.max(
                                        1,
                                        (cartItem.quantity || 1) - 1
                                      )
                                    }
                                    : cartItem
                                )
                              );
                            }}
                          >
                            −
                          </button>

                          <span>{item.quantity || 1}</span>

                          <button
                            onClick={() => {
                              setCart((previous) =>
                                previous.map((cartItem, i) =>
                                  i === index
                                    ? {
                                      ...cartItem,
                                      quantity: (cartItem.quantity || 1) + 1
                                    }
                                    : cartItem
                                )
                              );
                            }}
                          >
                            +
                          </button>
                        </div>

                        <p>
                          Item Total: ₹
                          {Number(item.price) * (item.quantity || 1)}
                        </p>
                      </div>

                      <button onClick={() => removeFromCart(index)}>
                        Remove
                      </button>

                    </div>
                  ))
                )}

              </div>

              <div className="checkout-panel">

                <h3>Order Summary</h3>
                {/* PREMIUM COUPON SECTION */}
                <div className="coupon-section">

                  <div className="coupon-heading">
                    <div className="coupon-icon">
                      🎟️
                    </div>

                    <div>
                      <h4>Have a Coupon?</h4>
                      <span className="coupon-subtitle">
                        Unlock exclusive savings on your order
                      </span>
                    </div>
                  </div>

                  <p className="coupon-description">
                    Enter your promo code below and enjoy special discounts.
                  </p>

                  <div className="coupon-input-group">
                    <input
                      type="text"
                      placeholder="Enter coupon code"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        setAppliedCoupon(null);
                      }}
                    />

                    <button
                      type="button"
                      className="coupon-apply-button"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading || cart.length === 0}
                    >
                      {couponLoading ? "Applying..." : "APPLY"}
                    </button>
                  </div>

                  {appliedCoupon && appliedCoupon.orderAmount === totalPrice && (
                    <div className="coupon-success">
                      <p>
                        ✓ Coupon {appliedCoupon.code} applied successfully!
                      </p>

                      <span>
                        You saved ₹{appliedCoupon.discount}
                      </span>

                      <button
                        type="button"
                        className="coupon-remove-button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponCode("");
                        }}
                      >
                        ✕ Remove Coupon
                      </button>
                    </div>
                  )}

                </div>

                <div className="checkout-total">
                  <span>Total Items</span>
                  <strong>{cart.length}</strong>
                </div>

                <div className="checkout-total">
                  <span>Subtotal</span>
                  <strong>₹{totalPrice}</strong>
                </div>

                {appliedCoupon && appliedCoupon.orderAmount === totalPrice && (
                  <div className="checkout-total coupon-discount">
                    <span>Coupon Discount</span>
                    <strong>- ₹{appliedCoupon.discount}</strong>
                  </div>
                )}

                <div className="checkout-total grand-total">
                  <span>Payable Amount</span>
                  <strong>
                    ₹{
                      appliedCoupon && appliedCoupon.orderAmount === totalPrice
                        ? appliedCoupon.finalAmount
                        : totalPrice
                    }
                  </strong>
                </div>
                <div className="checkout-details">
                  <h4>Delivery Details</h4>

                  <div className="delivery-location-heading">
                    <label>Choose Delivery Location</label>

                    <button
                      type="button"
                      className="current-location-button"
                      onClick={handleCurrentLocation}
                    >
                      📍 Use Current Location
                    </button>
                  </div>

                  <p className="delivery-map-hint">
                    Tap on the map or drag the pin to select your delivery location.
                  </p>

                  <div className="delivery-map-wrapper">
                    <MapContainer
                      center={deliveryLocation}
                      zoom={5}
                      scrollWheelZoom={true}
                      style={{ height: "280px", width: "100%" }}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />

                      <MapCenterUpdater position={deliveryLocation} />

                      <LocationPicker
                        position={deliveryLocation}
                        setPosition={setDeliveryLocation}
                      />
                    </MapContainer>
                  </div>

                  <div className="selected-coordinates">
                    <span>Selected Coordinates</span>
                    <strong>
                      {deliveryLocation[0].toFixed(5)},{" "}
                      {deliveryLocation[1].toFixed(5)}
                    </strong>
                  </div>

                  <label>Delivery Address</label>
                  <textarea
                    placeholder="Enter your complete delivery address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows="3"
                  />

                  <label>Landmark (Optional)</label>
                  <input
                    type="text"
                    placeholder="Enter nearby landmark"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                  />

                  <label>Phone Number</label>
                  <input
                    type="tel"
                    placeholder="Enter 10-digit phone number"
                    value={phone}
                    maxLength="10"
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, ""))
                    }
                  />
                </div>
                <button
                  className="place-order-button"
                  onClick={handlePlaceOrder}
                >
                  Place Order →
                </button>

                <p className="secure-checkout">
                  ✓ Secure order submission
                </p>

              </div>

            </div>

          </section>

          {/* FOOTER */}
          <footer className="premium-footer">

            <div className="footer-content">
              <div>
                <h2>☕ CafeCravings</h2>
                <p>Fresh Coffee. Delicious Moments.</p>
              </div>

              <div>
                <h4>Quick Links</h4>
                <a href="#home">Home</a>
                <a href="#menu">Menu</a>
                <a href="#about">About Us</a>
              </div>

              <div>
                <h4>Contact</h4>
                <p>Thank you for visiting CafeCravings.</p>
                <p>Made with ♥ for coffee lovers.</p>
              </div>
            </div>

            <div className="footer-bottom">
              © 2026 CafeCravings. All Rights Reserved.
            </div>

          </footer>

        </>
      )}

    </div>
  );
}

export default App;