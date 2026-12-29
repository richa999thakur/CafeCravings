import ProductManagement from "./ProductManagement";
import CouponManagement from "./CouponManagement";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { useState, useEffect } from "react";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    LineChart,
    Line
} from "recharts";
import jsPDF from "jspdf";
import "./Admin.css";

function Admin() {
    const [orders, setOrders] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedOrders, setSelectedOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [customerLoading, setCustomerLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [customerSearch, setCustomerSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [activeTab, setActiveTab] = useState("Dashboard");
    const [showAddProduct, setShowAddProduct] = useState(false);
    const [pendingStatusUpdate, setPendingStatusUpdate] = useState(null);
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    // PRODUCT MANAGEMENT STATES
    const [products, setProducts] = useState([]);
    const [productLoading, setProductLoading] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [reviewLoading, setReviewLoading] = useState(false);
    const [wishlists, setWishlists] = useState([]);
    const [wishlistLoading, setWishlistLoading] = useState(false);
    // GLOBAL DELIVERY COUNTDOWN STATE
    const [countdownEnabled, setCountdownEnabled] = useState(true);
    const [countdownSaving, setCountdownSaving] = useState(false);

    const [productForm, setProductForm] = useState({
        name: "",
        description: "",
        price: "",
        category: "",
        image: ""
    });


    const token = localStorage.getItem("token");
    // FETCH GLOBAL COUNTDOWN SETTING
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

            if (!response.ok) {
                throw new Error(data.message || "Failed to fetch countdown setting");
            }

            setCountdownEnabled(data.countdownEnabled);
        } catch (error) {
            console.error("Countdown Fetch Error:", error);
        }
    };

    // TOGGLE GLOBAL COUNTDOWN
    const toggleCountdown = async () => {
        if (countdownSaving) return;

        try {
            setCountdownSaving(true);

            const response = await fetch(
                "http://localhost:5000/api/settings/countdown",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        enabled: !countdownEnabled
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Countdown update failed");
            }

            setCountdownEnabled(data.countdownEnabled);

        } catch (error) {
            alert(error.message);
        } finally {
            setCountdownSaving(false);
        }
    };

    // FETCH ORDERS
    const fetchOrders = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/orders/admin/all",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch orders");
            }

            setOrders(data.orders || []);
        } catch (error) {
            console.error("Fetch Orders Error:", error);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };
    const fetchProducts = async () => {
        try {
            setProductLoading(true);

            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/products",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch products");
            }

            setProducts(Array.isArray(data) ? data : data.products || []);

        } catch (error) {
            console.error("Fetch Products Error:", error);
            alert(error.message);
        } finally {
            setProductLoading(false);
        }
    };
    // ADD / UPDATE PRODUCT
    const handleProductSubmit = async (e) => {
        e.preventDefault();

        try {
            const token = localStorage.getItem("token");

            const url = editingProduct
                ? `http://localhost:5000/api/products/${editingProduct._id}`
                : "http://localhost:5000/api/products";

            const response = await fetch(url, {
                method: editingProduct ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...productForm,
                    price: Number(productForm.price)
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Product save failed");
            }

            alert(editingProduct
                ? "Product updated successfully!"
                : "Product added successfully!"
            );

            setShowAddProduct(false);
            setEditingProduct(null);

            setProductForm({
                name: "",
                description: "",
                price: "",
                category: "",
                image: ""
            });

            fetchProducts();
        } catch (error) {
            console.error("Product Save Error:", error);
            alert(error.message);
        }
    };


    // EDIT PRODUCT
    const handleEditProduct = (product) => {
        setEditingProduct(product);

        setProductForm({
            name: product.name || "",
            description: product.description || "",
            price: product.price || "",
            category: product.category || "",
            image: product.image || ""
        });

        setShowAddProduct(true);
    };


    // DELETE PRODUCT
    const handleDeleteProduct = async (id) => {
        if (!window.confirm("Are you sure you want to delete this product?")) {
            return;
        }

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `http://localhost:5000/api/products/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const deleteData = await response.json();

            if (!response.ok) {
                throw new Error(deleteData.message || "Delete failed");
            }

            alert("Product deleted successfully!");

            fetchProducts();

        } catch (error) {
            console.error("Delete Product Error:", error);
            alert(error.message);
        }
    };

    // FETCH CUSTOMERS
    const fetchCustomers = async () => {
        setCustomerLoading(true);

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/admin/users",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch customers");
            }

            setCustomers(data.users || []);
        } catch (error) {
            console.error("Fetch Customers Error:", error);
        } finally {
            setCustomerLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
        fetchCustomers();
        fetchProducts();
        fetchReviews();
        fetchWishlists();
        fetchCountdownSetting();
    }, []);

    const fetchReviews = async () => {
        try {
            setReviewLoading(true);

            const response = await fetch(
                "http://localhost:5000/api/reviews/admin/all",
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );

            const data = await response.json();

            if (response.ok && data.success) {
                setReviews(data.reviews || []);
            } else {
                alert(data.message || "Failed to fetch reviews");
            }
        } catch (error) {
            console.error("Fetch Reviews Error:", error);
        } finally {
            setReviewLoading(false);
        }
    };
    // FETCH ALL CUSTOMER WISHLISTS
    const fetchWishlists = async () => {
        try {
            setWishlistLoading(true);

            const response = await fetch(
                "http://localhost:5000/api/wishlist/admin/all",
                {
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to fetch wishlists");
            }

            setWishlists(data.wishlists || []);

        } catch (error) {
            console.error("Fetch Wishlists Error:", error);
            alert(error.message);
        } finally {
            setWishlistLoading(false);
        }
    };
    // DELETE REVIEW
    const handleDeleteReview = async (id) => {
        if (!window.confirm("Are you sure you want to delete this review?")) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/reviews/admin/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Review deletion failed");
            }

            alert("Review deleted successfully!");

            setReviews((previous) =>
                previous.filter((review) => review._id !== id)
            );

        } catch (error) {
            console.error("Delete Review Error:", error);
            alert(error.message);
        }
    };
    // UPDATE ORDER STATUS
    const updateOrderStatus = async (orderId, status) => {
        try {
            const response = await fetch(
                `http://localhost:5000/api/orders/admin/${orderId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ status })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Status update failed");
            }

            alert("Order status updated successfully!");
            fetchOrders();
        } catch (error) {
            alert(error.message);
        }
    };

    // DELETE SINGLE ORDER
    const deleteOrder = async (id) => {
        if (!window.confirm("Are you sure you want to delete this order?")) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/orders/admin/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Delete failed");
            }

            setSelectedOrders(previous => previous.filter(item => item !== id));
            setSelectedOrder(null);
            alert("Order deleted successfully!");
            fetchOrders();
        } catch (error) {
            alert(error.message);
        }
    };

    // DELETE SELECTED ORDERS
    const deleteSelectedOrders = async () => {
        if (selectedOrders.length === 0) {
            alert("Please select at least one order.");
            return;
        }

        if (!window.confirm(`Delete ${selectedOrders.length} selected orders?`)) {
            return;
        }

        let successCount = 0;

        for (const id of selectedOrders) {
            try {
                const response = await fetch(
                    `http://localhost:5000/api/orders/admin/${id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                if (response.ok) {
                    successCount++;
                }
            } catch (error) {
                console.error("Bulk Delete Error:", error);
            }
        }

        alert(`${successCount} order(s) deleted successfully.`);
        setSelectedOrders([]);
        fetchOrders();
    };

    // CSV DOWNLOAD HELPER
    const downloadCSV = (rows, filename) => {
        const csvContent = rows
            .map(row =>
                row.map(value =>
                    `"${String(value ?? "").replace(/"/g, '""')}"`
                ).join(",")
            )
            .join("\n");

        const blob = new Blob(["\uFEFF" + csvContent], {
            type: "text/csv;charset=utf-8;"
        });

        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);

        link.href = url;
        link.download = filename;
        link.click();

        URL.revokeObjectURL(url);
    };

    // EXPORT ORDERS
    const exportOrders = () => {
        if (!orders.length) {
            alert("No orders available to export.");
            return;
        }

        const rows = [
            [
                "Order ID",
                "Customer",
                "Email",
                "Subtotal",
                "Coupon Code",
                "Discount",
                "Final Amount",
                "Status",
                "Date"
            ]
        ];

        orders.forEach(order => {
            const subtotal =
                order.subtotal ??
                order.items?.reduce(
                    (sum, item) =>
                        sum + item.price * (item.quantity || 1),
                    0
                ) ?? 0;

            rows.push([
                order._id,
                order.user?.name || "Unknown",
                order.user?.email || "Unknown",
                subtotal,
                order.couponCode || "No Coupon",
                order.discountAmount || 0,
                order.totalPrice,
                order.status,
                order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : "Not available"
            ]);
        });

        downloadCSV(rows, "CafeCravings_Orders.csv");
    };
    // DOWNLOAD PDF RECEIPT
    const downloadReceipt = (order) => {
        const doc = new jsPDF();

        const receiptItems = Array.isArray(order.items) ? order.items : [];
        const subtotal =
            order.subtotal ??
            receiptItems.reduce(
                (sum, item) =>
                    sum + Number(item.price || 0) * Number(item.quantity || 1),
                0
            );

        const discount = Number(order.discountAmount || 0);

        doc.setFontSize(22);
        doc.setTextColor(92, 53, 32);
        doc.text("CafeCravings", 20, 20);

        doc.setFontSize(15);
        doc.setTextColor(50, 50, 50);
        doc.text("Order Receipt", 20, 32);

        doc.setFontSize(10);
        doc.text(`Order ID: ${order._id}`, 20, 45);
        doc.text(`Customer: ${order.user?.name || "Unknown"}`, 20, 53);
        doc.text(`Email: ${order.user?.email || "Unknown"}`, 20, 61);
        doc.text(`Status: ${order.status}`, 20, 69);
        doc.text(`Phone: ${order.phone || "Not available"}`, 20, 77);
        doc.text(`Address: ${order.address || "Not available"}`, 20, 85);

        let y = 100;

        doc.setFontSize(13);
        doc.text("Ordered Items", 20, y);

        y += 10;
        doc.setFontSize(10);

        receiptItems.forEach((item, index) => {
            if (y > 250) {
                doc.addPage();
                y = 20;
            }

            doc.text(
                `${index + 1}. ${item.name} x ${item.quantity || 1}`,
                20,
                y
            );

            doc.text(
                `Rs.${item.price * (item.quantity || 1)}`,
                160,
                y,
                { align: "right" }
            );

            y += 8;
        });

        y += 10;

        if (y > 250) {
            doc.addPage();
            y = 25;
        }

        doc.setDrawColor(200, 180, 160);
        doc.line(20, y, 190, y);

        y += 12;

        doc.setFontSize(11);
        doc.setTextColor(80, 80, 80);

        doc.text("Subtotal:", 20, y);
        doc.text(`Rs.${subtotal}`, 180, y, { align: "right" });

        y += 9;

        if (order.couponCode) {
            doc.text("Coupon Code:", 20, y);
            doc.text(order.couponCode, 180, y, { align: "right" });
            y += 9;
        }

        if (discount > 0) {
            doc.setTextColor(33, 131, 75);
            doc.text("Coupon Discount:", 20, y);
            doc.text(`- Rs.${discount}`, 180, y, { align: "right" });
            y += 9;
        }

        y += 3;

        doc.setDrawColor(200, 180, 160);
        doc.line(20, y, 190, y);

        y += 12;

        doc.setFontSize(15);
        doc.setTextColor(139, 77, 32);
        doc.text("Final Amount:", 20, y);
        doc.text(`Rs.${order.totalPrice}`, 180, y, {
            align: "right"
        });

        y += 20;

        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        doc.text("Thank you for ordering with CafeCravings!", 20, y);

        doc.save(`CafeCravings_Receipt_${order._id}.pdf`);
    };
    // EXPORT CUSTOMERS
    const exportCustomers = () => {
        if (!customers.length) {
            alert("No customers available to export.");
            return;
        }

        const rows = [
            ["Name", "Email", "Role", "Joined Date"]
        ];

        customers.forEach(customer => {
            rows.push([
                customer.name || "Unknown",
                customer.email || "Unknown",
                customer.role || "user",
                customer.createdAt
                    ? new Date(customer.createdAt).toLocaleDateString()
                    : "Not available"
            ]);
        });

        downloadCSV(rows, "CafeCravings_Customers.csv");
    };
    // DELETE CUSTOMER
    const deleteCustomer = async (id) => {
        if (!window.confirm("Are you sure you want to delete this customer?")) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/auth/admin/users/${id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Customer deletion failed");
            }

            alert("Customer deleted successfully!");
            fetchCustomers();
        } catch (error) {
            alert(error.message);
        }
    };

    // FILTER ORDERS
    const filteredOrders = orders.filter(order => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            (order.user?.name || "").toLowerCase().includes(search) ||
            (order.user?.email || "").toLowerCase().includes(search) ||
            (order._id || "").toLowerCase().includes(search);

        const matchesStatus =
            statusFilter === "All" || order.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // FILTER CUSTOMERS
    const filteredCustomers = customers.filter(customer => {
        const search = customerSearch.toLowerCase();

        return (
            (customer.name || "").toLowerCase().includes(search) ||
            (customer.email || "").toLowerCase().includes(search)
        );
    });

    // STATISTICS
    const totalOrders = orders.length;

    const deliveredOrders = orders.filter(
        order => order.status === "Delivered"
    );

    const pendingOrders = orders.filter(
        order => order.status === "Pending"
    );

    const preparingOrders = orders.filter(
        order => order.status === "Preparing"
    );

    const cancelledOrders = orders.filter(
        order => order.status === "Cancelled"
    );

    const totalRevenue = deliveredOrders.reduce(
        (total, order) => total + Number(order.totalPrice || 0),
        0
    );
    // LOW STOCK STATISTICS

    const lowStockProducts = products.filter(
        product => Number(product.stock) > 0 &&
            Number(product.stock) <= 5
    );

    const outOfStockProducts = products.filter(
        product => Number(product.stock) === 0
    );

    const totalStockProducts = products.filter(
        product => Number(product.stock) > 0
    ).length;

    // SALES CHART
    const salesData = [
        {
            name: "Delivered",
            orders: deliveredOrders.length,
            revenue: totalRevenue
        },
        {
            name: "Pending",
            orders: pendingOrders.length,
            revenue: pendingOrders.reduce(
                (sum, order) => sum + Number(order.totalPrice || 0), 0
            )
        },
        {
            name: "Preparing",
            orders: preparingOrders.length,
            revenue: preparingOrders.reduce(
                (sum, order) => sum + Number(order.totalPrice || 0), 0
            )
        },
        {
            name: "Cancelled",
            orders: cancelledOrders.length,
            revenue: cancelledOrders.reduce(
                (sum, order) => sum + Number(order.totalPrice || 0), 0
            )
        }
    ];

    // MONTHLY SALES
    const monthlySales = Object.values(
        deliveredOrders.reduce((result, order) => {
            const date = order.createdAt
                ? new Date(order.createdAt)
                : new Date();

            const month = date.toLocaleString("default", {
                month: "short",
                year: "numeric"
            });

            if (!result[month]) {
                result[month] = { month, sales: 0 };
            }

            result[month].sales += Number(order.totalPrice || 0);

            return result;
        }, {})
    );

    // EXPORT MONTHLY SALES
    const exportMonthlySales = () => {
        if (!monthlySales.length) {
            alert("No monthly sales data available.");
            return;
        }

        const rows = [["Month", "Delivered Sales"]];

        monthlySales.forEach(item => {
            rows.push([item.month, item.sales]);
        });

        downloadCSV(rows, "CafeCravings_Monthly_Sales.csv");
    };
    // EXPORT SALES REPORT PDF
    const exportSalesReportPDF = () => {
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text("CafeCravings Sales Report", 20, 20);

        doc.setFontSize(11);

        doc.text(
            `Start Date: ${startDate || "All Dates"}`,
            20,
            35
        );

        doc.text(
            `End Date: ${endDate || "All Dates"}`,
            20,
            43
        );

        doc.text(
            `Total Orders: ${filteredSalesOrders.length}`,
            20,
            58
        );

        doc.text(
            `Delivered Orders: ${filteredDeliveredOrders.length}`,
            20,
            68
        );

        doc.text(
            `Total Revenue: Rs. ${filteredTotalRevenue}`,
            20,
            78
        );

        doc.setFontSize(10);
        doc.text(
            "Generated by CafeCravings Admin Dashboard",
            20,
            100
        );

        doc.save("CafeCravings_Sales_Report.pdf");
    };


    // SELECT ALL
    const handleSelectAll = (checked) => {
        setSelectedOrders(
            checked ? filteredOrders.map(order => order._id) : []
        );
    };
    // DATE FILTERED SALES REPORT

    const filteredSalesOrders = orders.filter(order => {
        if (!startDate && !endDate) {
            return true;
        }

        if (!order.createdAt) {
            return false;
        }

        const orderDate = new Date(order.createdAt);

        if (isNaN(orderDate.getTime())) {
            return false;
        }

        const orderDay = new Date(
            orderDate.getFullYear(),
            orderDate.getMonth(),
            orderDate.getDate()
        );

        const start = startDate
            ? new Date(startDate + "T00:00:00")
            : null;

        const end = endDate
            ? new Date(endDate + "T23:59:59.999")
            : null;

        return (
            (!start || orderDay >= start) &&
            (!end || orderDay <= end)
        );
    });

    const filteredDeliveredOrders = filteredSalesOrders.filter(
        order => order.status === "Delivered"
    );

    const filteredTotalRevenue = filteredDeliveredOrders.reduce(
        (total, order) => total + Number(order.totalPrice || 0),
        0
    );
    if (loading) {
        return (
            <div className="admin-loading">
                <div className="admin-spinner"></div>
                <p>Loading Admin Dashboard...</p>
            </div>
        );
    }

    return (
        <div className="admin-layout">

            {/* SIDEBAR */}
            <aside className="admin-sidebar">

                <div className="admin-brand">
                    <div className="brand-icon">C</div>
                    <div>
                        <h2>CafeCravings</h2>
                        <span>ADMIN PANEL</span>
                    </div>
                </div>

                <div className="sidebar-label">MAIN MENU</div>

                {[
                    { name: "Dashboard", icon: "▦" },
                    { name: "Orders", icon: "▤" },
                    { name: "Products", icon: "🛍" },
                    { name: "Coupons", icon: "🎟️" },
                    { name: "Customers", icon: "♙" },
                    { name: "Analytics", icon: "▥" },
                    { name: "Reviews", icon: "⭐" },
                    { name: "Wishlist", icon: "❤️" }
                ].map(item => (
                    <button
                        key={item.name}
                        className={`sidebar-link ${activeTab === item.name ? "active" : ""}`}
                        onClick={() => {
                            setActiveTab(item.name);

                            if (item.name !== "Products" && item.name !== "Coupons") {
                                document.getElementById(
                                    item.name === "Dashboard" ? "dashboard" :
                                        item.name === "Orders" ? "orders" :
                                            item.name === "Customers" ? "customers" :
                                                item.name === "Reviews" ? "reviews" :
                                                    item.name === "Wishlist" ? "wishlists" :
                                                        "analytics"
                                )?.scrollIntoView({ behavior: "smooth" });
                            }
                        }}
                    >
                        <span>{item.icon}</span>
                        {item.name}
                    </button>
                ))}

                <div className="sidebar-bottom">
                    <div className="admin-profile">
                        <div className="profile-avatar">A</div>
                        <div>
                            <strong>Administrator</strong>
                            <small>Store Manager</small>
                        </div>
                    </div>

                    <button
                        className="sidebar-home"
                        onClick={() => window.location.href = "/"}
                    >
                        ← Back to Home
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="admin-main">
                {activeTab === "Products" ? (
                    <ProductManagement />
                ) : activeTab === "Coupons" ? (
                    <CouponManagement />
                ) : (
                    <>

                        {/* TOP HEADER */}
                        <header className="admin-topbar">
                            <div>
                                <span className="admin-breadcrumb">Pages / Admin</span>
                                <h1>Dashboard Overview</h1>
                            </div>

                            <div className="topbar-actions">
                                <span className="admin-live">
                                    <span></span> Live Dashboard
                                </span>

                                <button
                                    className="admin-refresh"
                                    onClick={() => {
                                        fetchOrders();
                                        fetchCustomers();
                                    }}
                                >
                                    ↻ Refresh
                                </button>
                            </div>
                        </header>

                        {/* DASHBOARD */}
                        <section id="dashboard">

                            <div className="welcome-banner">
                                <div>
                                    <span>WELCOME BACK, ADMIN</span>
                                    <h2>Your Cafe at a Glance ☕</h2>
                                    <p>Monitor your orders, customers and business performance.</p>
                                </div>
                                <div className="welcome-decoration">☕</div>
                            </div>
                            {/* GLOBAL DELIVERY COUNTDOWN CONTROL */}
                            <div className="countdown-admin-control">

                                <div className="countdown-admin-info">

                                    <span className="countdown-admin-icon">
                                        ⏱️
                                    </span>

                                    <div>
                                        <h3>Live Delivery Countdown</h3>

                                        <p>
                                            Control countdown visibility for all customers.
                                            The delivery timer continues running when hidden.
                                        </p>

                                        <span
                                            className={`countdown-admin-status ${countdownEnabled ? "enabled" : "disabled"
                                                }`}
                                        >
                                            {countdownEnabled
                                                ? "● Countdown is ON"
                                                : "● Countdown is OFF"}
                                        </span>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    className={`countdown-admin-toggle ${countdownEnabled ? "is-on" : "is-off"
                                        }`}
                                    onClick={toggleCountdown}
                                    disabled={countdownSaving}
                                >
                                    {countdownSaving
                                        ? "Updating..."
                                        : countdownEnabled
                                            ? "Turn OFF"
                                            : "Turn ON"}
                                </button>

                            </div>

                            <div className="admin-section-title">
                                <div>
                                    <h2>Business Overview</h2>
                                    <p>Here is what's happening with your cafe today.</p>
                                </div>
                                <span className="admin-date">
                                    {new Date().toLocaleDateString("en-IN", {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric"
                                    })}
                                </span>
                            </div>

                            {/* STAT CARDS */}
                            <div className="admin-stats">

                                <div className="admin-stat-card">
                                    <div className="stat-top">
                                        <span>Total Orders</span>
                                        <div className="stat-icon brown">▤</div>
                                    </div>
                                    <h3>{totalOrders}</h3>
                                    <small>All received orders</small>
                                </div>

                                <div className="admin-stat-card">
                                    <div className="stat-top">
                                        <span>Total Revenue</span>
                                        <div className="stat-icon green">₹</div>
                                    </div>
                                    <h3>₹{totalRevenue.toLocaleString("en-IN")}</h3>
                                    <small>From delivered orders</small>
                                </div>

                                <div className="admin-stat-card">
                                    <div className="stat-top">
                                        <span>Delivered</span>
                                        <div className="stat-icon green">✓</div>
                                    </div>
                                    <h3>{deliveredOrders.length}</h3>
                                    <small>Successfully completed</small>
                                </div>

                                <div className="admin-stat-card">
                                    <div className="stat-top">
                                        <span>Pending Orders</span>
                                        <div className="stat-icon orange">◷</div>
                                    </div>
                                    <h3>{pendingOrders.length}</h3>
                                    <small>Waiting for processing</small>
                                </div>

                                <div className="admin-stat-card">
                                    <div className="stat-top">
                                        <span>Preparing</span>
                                        <div className="stat-icon blue">♨️</div>
                                    </div>
                                    <h3>{preparingOrders.length}</h3>
                                    <small>Currently in progress</small>
                                </div>

                                <div className="admin-stat-card">
                                    <div className="stat-top">
                                        <span>Customers</span>
                                        <div className="stat-icon purple">♙</div>
                                    </div>
                                    <h3>{customers.length}</h3>
                                    <small>Registered customers</small>
                                </div>

                            </div>
                        </section>
                        {/* ANALYTICS SECTION */}
                        <section className="admin-section analytics-section" id="analytics">

                            <div className="section-header">
                                <div>
                                    <h2>Business Analytics</h2>
                                    <p>Track your cafe sales and order performance.</p>
                                </div>

                                <button onClick={exportMonthlySales}>
                                    Export Monthly Sales
                                </button>
                            </div>
                            {/* SALES REPORT DATE FILTER */}
                            <div className="sales-report-filter">

                                <div className="sales-report-heading">
                                    <h3>Sales Report</h3>
                                    <p>Filter sales by date range</p>
                                </div>

                                <div className="sales-date-controls">

                                    <div>
                                        <label>Start Date</label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            onChange={e => setStartDate(e.target.value)}
                                        />
                                    </div>

                                    <div>
                                        <label>End Date</label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            min={startDate || undefined}
                                            onChange={e => setEndDate(e.target.value)}
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setStartDate("");
                                            setEndDate("");
                                        }}
                                    >
                                        Reset Filter
                                    </button>

                                    <button
                                        type="button"
                                        className="sales-pdf-button"
                                        onClick={exportSalesReportPDF}
                                    >
                                        Download PDF
                                    </button>

                                </div>
                            </div>

                            <div className="sales-report-results">

                                <div>
                                    <span>Filtered Orders</span>
                                    <h3>{filteredSalesOrders.length}</h3>
                                </div>

                                <div>
                                    <span>Delivered Orders</span>
                                    <h3>{filteredDeliveredOrders.length}</h3>
                                </div>

                                <div>
                                    <span>Filtered Revenue</span>
                                    <h3>₹{filteredTotalRevenue.toLocaleString("en-IN")}</h3>
                                </div>

                            </div>
                            {/* INVENTORY STOCK ALERTS */}
                            <div className="stock-alert-summary">

                                <div className="stock-alert-card low-stock">
                                    <div className="stock-alert-icon">⚠️</div>
                                    <div>
                                        <span>Low Stock Products</span>
                                        <h3>{lowStockProducts.length}</h3>
                                        <small>Products with 1–5 items remaining</small>
                                    </div>
                                </div>

                                <div className="stock-alert-card out-stock">
                                    <div className="stock-alert-icon">🚫</div>
                                    <div>
                                        <span>Out of Stock</span>
                                        <h3>{outOfStockProducts.length}</h3>
                                        <small>Products currently unavailable</small>
                                    </div>
                                </div>

                                <div className="stock-alert-card total-stock">
                                    <div className="stock-alert-icon">📦</div>
                                    <div>
                                        <span>Available Products</span>
                                        <h3>{totalStockProducts}</h3>
                                        <small>Products with stock available</small>
                                    </div>
                                </div>

                            </div>

                            {/* ANALYTICS SUMMARY */}
                            <div className="analytics-summary-grid">

                                <div className="analytics-summary-card">
                                    <span>Total Revenue</span>
                                    <h3>₹{totalRevenue.toLocaleString("en-IN")}</h3>
                                    <small>Revenue from delivered orders</small>
                                </div>

                                <div className="analytics-summary-card">
                                    <span>Total Orders</span>
                                    <h3>{totalOrders}</h3>
                                    <small>All customer orders</small>
                                </div>

                                <div className="analytics-summary-card">
                                    <span>Delivered Orders</span>
                                    <h3>{deliveredOrders.length}</h3>
                                    <small>Successfully completed</small>
                                </div>

                                <div className="analytics-summary-card">
                                    <span>Average Order Value</span>
                                    <h3>
                                        ₹{deliveredOrders.length
                                            ? Math.round(totalRevenue / deliveredOrders.length).toLocaleString("en-IN")
                                            : 0}
                                    </h3>
                                    <small>Per delivered order</small>
                                </div>

                            </div>

                            {/* SALES ANALYTICS */}
                            <div className="analytics-grid">

                                <div className="analytics-card">
                                    <div className="analytics-card-header">
                                        <h3>Orders by Status</h3>
                                        <span>Order Overview</span>
                                    </div>

                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={salesData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" />
                                            <YAxis allowDecimals={false} />
                                            <Tooltip />
                                            <Bar
                                                dataKey="orders"
                                                fill="#9b704e"
                                                radius={[6, 6, 0, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="analytics-card">
                                    <div className="analytics-card-header">
                                        <h3>Revenue by Status</h3>
                                        <span>Revenue Overview</span>
                                    </div>

                                    <ResponsiveContainer width="100%" height={300}>
                                        <BarChart data={salesData}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" />
                                            <YAxis />
                                            <Tooltip />
                                            <Bar
                                                dataKey="revenue"
                                                fill="#48a66a"
                                                radius={[6, 6, 0, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                            </div>

                            {/* MONTHLY SALES */}
                            <div className="analytics-card monthly-sales-card">

                                <div className="analytics-card-header">
                                    <div>
                                        <h3>Monthly Sales Trend</h3>
                                        <p>Delivered order revenue over time</p>
                                    </div>
                                </div>

                                <ResponsiveContainer width="100%" height={320}>
                                    <LineChart data={monthlySales}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="month" />
                                        <YAxis />
                                        <Tooltip />
                                        <Line
                                            type="monotone"
                                            dataKey="sales"
                                            stroke="#9b704e"
                                            strokeWidth={3}
                                            dot={{ r: 5 }}
                                            activeDot={{ r: 7 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>

                            </div>

                        </section>
                        {/* ORDERS MANAGEMENT */}
                        <section className="admin-section" id="orders">

                            <div className="section-header">
                                <div>
                                    <h2>Order Management</h2>
                                    <p>Manage customer orders and update order status.</p>
                                </div>

                                <button onClick={exportOrders}>
                                    Export Orders CSV
                                </button>
                            </div>
                            {/* ORDER STATISTICS */}
                            <div className="order-stats-grid">

                                <div className="order-stat-card total">
                                    <span>Total Orders</span>
                                    <h2>{orders.length}</h2>
                                    <small>All customer orders</small>
                                </div>

                                <div className="order-stat-card pending">
                                    <span>Pending Orders</span>
                                    <h2>{orders.filter(o => o.status === "Pending").length}</h2>
                                    <small>Waiting for confirmation</small>
                                </div>

                                <div className="order-stat-card preparing">
                                    <span>Preparing Orders</span>
                                    <h2>{orders.filter(o => o.status === "Preparing").length}</h2>
                                    <small>Currently being prepared</small>
                                </div>

                                <div className="order-stat-card delivered">
                                    <span>Delivered Orders</span>
                                    <h2>{orders.filter(o => o.status === "Delivered").length}</h2>
                                    <small>Successfully completed</small>
                                </div>

                                <div className="order-stat-card cancelled">
                                    <span>Cancelled Orders</span>
                                    <h2>{orders.filter(o => o.status === "Cancelled").length}</h2>
                                    <small>Cancelled customer orders</small>
                                </div>

                            </div>

                            {/* SEARCH AND FILTER */}
                            <div className="order-filters">

                                <input
                                    type="text"
                                    placeholder="Search customer, email or Order ID..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />

                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <option value="All">All Orders</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Preparing">Preparing</option>
                                    <option value="Out for Delivery">Out for Delivery</option>
                                    <option value="Delivered">Delivered</option>
                                    <option value="Cancelled">Cancelled</option>
                                </select>

                                <button
                                    onClick={deleteSelectedOrders}
                                    disabled={selectedOrders.length === 0}
                                >
                                    Delete Selected ({selectedOrders.length})
                                </button>

                            </div>

                            {/* ORDERS TABLE */}
                            {filteredOrders.length === 0 ? (
                                <p>No orders found.</p>
                            ) : (

                                <div className="table-container">

                                    <table>
                                        <thead>
                                            <tr>
                                                <th>
                                                    <input
                                                        type="checkbox"
                                                        checked={
                                                            filteredOrders.length > 0 &&
                                                            filteredOrders.every(order =>
                                                                selectedOrders.includes(order._id)
                                                            )
                                                        }
                                                        onChange={(e) =>
                                                            handleSelectAll(e.target.checked)
                                                        }
                                                    />
                                                </th>
                                                <th>Customer</th>
                                                <th>Order ID</th>
                                                <th>Items</th>
                                                <th>Total</th>
                                                <th>Status</th>
                                                <th>Date</th>
                                                <th>Delivery Location</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {filteredOrders.map((order) => (

                                                <tr key={order._id}>

                                                    <td>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedOrders.includes(order._id)}
                                                            onChange={(e) => {
                                                                setSelectedOrders(previous =>
                                                                    e.target.checked
                                                                        ? [...previous, order._id]
                                                                        : previous.filter(
                                                                            id => id !== order._id
                                                                        )
                                                                );
                                                            }}
                                                        />
                                                    </td>

                                                    <td>
                                                        {order.user?.name || "Unknown"}
                                                        <br />
                                                        <small>
                                                            {order.user?.email || "N/A"}
                                                        </small>
                                                    </td>

                                                    <td>
                                                        {order._id.slice(-8)}
                                                    </td>

                                                    <td>
                                                        {order.items?.map((item, index) => (
                                                            <div key={index}>
                                                                {item.name} x {item.quantity || 1}
                                                            </div>
                                                        ))}
                                                    </td>

                                                    <td>
                                                        ₹{order.totalPrice}
                                                    </td>

                                                    <td>
                                                        <select
                                                            value={order.status}
                                                            onChange={(e) =>
                                                                setPendingStatusUpdate({
                                                                    orderId: order._id,
                                                                    status: e.target.value,
                                                                    oldStatus: order.status
                                                                })
                                                            }
                                                        >
                                                            <option value="Pending">Pending</option>
                                                            <option value="Preparing">Preparing</option>
                                                            <option value="Out for Delivery">Out for Delivery</option>
                                                            <option value="Delivered">Delivered</option>
                                                            <option value="Cancelled">Cancelled</option>
                                                        </select>
                                                    </td>

                                                    <td>
                                                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                                                    </td>

                                                    {/* DELIVERY LOCATION */}
                                                    <td
                                                        className="orders-delivery-column">
                                                        {order.deliveryLocation &&
                                                            order.deliveryLocation.latitude != null &&
                                                            order.deliveryLocation.longitude != null ? (
                                                            <a
                                                                href={`https://www.google.com/maps?q=${order.deliveryLocation.latitude},${order.deliveryLocation.longitude}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="order-location-btn"
                                                            >
                                                                📍 View Map
                                                            </a>
                                                        ) : (
                                                            <span className="location-unavailable">
                                                                Not Available
                                                            </span>
                                                        )}
                                                        <button
                                                            className="order-view-btn view-beside-map-btn"
                                                            onClick={() => setSelectedOrder(order)}
                                                        >
                                                            View
                                                        </button>
                                                    </td>

                                                    {/* ACTIONS */}
                                                    <td className="orders-actions-column">
                                                        <div className="order-action-buttons">

                                                            <button
                                                                className="order-view-btn"
                                                                onClick={() => setSelectedOrder(order)}
                                                            >
                                                                View
                                                            </button>

                                                            <button
                                                                className="order-pdf-btn"
                                                                onClick={() => downloadReceipt(order)}
                                                            >
                                                                PDF
                                                            </button>

                                                            <button
                                                                className="delete-btn"
                                                                onClick={() => deleteOrder(order._id)}
                                                            >
                                                                Delete
                                                            </button>

                                                        </div>
                                                    </td>
                                                </tr>

                                            ))}
                                        </tbody>
                                    </table>

                                </div>
                            )}

                        </section>

                        {/* ORDER DETAILS MODAL */}
                        {selectedOrder && (
                            <div
                                className="order-modal-overlay"
                                onClick={() => setSelectedOrder(null)}
                            >
                                <div
                                    className="order-modal"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div className="order-modal-header">
                                        <div>
                                            <h2>Order Details</h2>
                                            <p>
                                                #{selectedOrder._id.slice(-8).toUpperCase()}
                                            </p>
                                        </div>

                                        <button onClick={() => setSelectedOrder(null)}>
                                            ✕
                                        </button>
                                    </div>

                                    <div className="order-modal-body">

                                        {/* CUSTOMER INFORMATION */}
                                        <section className="admin-order-section">
                                            <h3>Customer Information</h3>

                                            <p>
                                                <strong>Name:</strong>{" "}
                                                {selectedOrder.user?.name || "Unknown"}
                                            </p>

                                            <p>
                                                <strong>Email:</strong>{" "}
                                                {selectedOrder.user?.email || "N/A"}
                                            </p>

                                            <p>
                                                <strong>Phone:</strong>{" "}
                                                {selectedOrder.phone || "Not Available"}
                                            </p>

                                            <p>
                                                <strong>Address:</strong>{" "}
                                                {selectedOrder.address || "Not Available"}
                                            </p>
                                        </section>

                                        <hr />

                                        {/* ORDERED ITEMS */}
                                        <section className="admin-order-section">
                                            <h3>Ordered Items</h3>

                                            {selectedOrder.items?.map((item, index) => (
                                                <div className="order-modal-item" key={index}>
                                                    <div>
                                                        <strong>{item.name}</strong>

                                                        <p>
                                                            Quantity: {item.quantity || 1}
                                                        </p>

                                                        {item.customizations?.map((custom, i) => (
                                                            <p key={i}>
                                                                ✓ {custom.optionName}
                                                                {" "} (+₹{custom.extraPrice || 0})
                                                            </p>
                                                        ))}
                                                    </div>

                                                    <strong>
                                                        ₹{item.price * (item.quantity || 1)}
                                                    </strong>
                                                </div>
                                            ))}
                                        </section>

                                        <hr />

                                        {/* CUSTOMER DELIVERY DETAILS */}
                                        <section className="admin-delivery-details">
                                            <h3>📍 Customer Delivery Location</h3>

                                            <div className="admin-delivery-info">
                                                <p>
                                                    <strong>Delivery Address:</strong>{" "}
                                                    {selectedOrder.address || "Not Available"}
                                                </p>

                                                <p>
                                                    <strong>Landmark:</strong>{" "}
                                                    {selectedOrder.landmark || "Not Provided"}
                                                </p>

                                                <p>
                                                    <strong>Phone:</strong>{" "}
                                                    {selectedOrder.phone || "Not Available"}
                                                </p>
                                            </div>

                                            {selectedOrder.deliveryLocation &&
                                                Number.isFinite(
                                                    Number(selectedOrder.deliveryLocation.latitude)
                                                ) &&
                                                Number.isFinite(
                                                    Number(selectedOrder.deliveryLocation.longitude)
                                                ) &&
                                                selectedOrder.deliveryLocation.latitude !== null &&
                                                selectedOrder.deliveryLocation.longitude !== null ? (

                                                <div className="admin-delivery-map">

                                                    <MapContainer
                                                        center={[
                                                            Number(selectedOrder.deliveryLocation.latitude),
                                                            Number(selectedOrder.deliveryLocation.longitude)
                                                        ]}
                                                        zoom={16}
                                                        scrollWheelZoom={true}
                                                        style={{
                                                            height: "280px",
                                                            width: "100%"
                                                        }}
                                                    >
                                                        <TileLayer
                                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                        />

                                                        <Marker
                                                            position={[
                                                                Number(selectedOrder.deliveryLocation.latitude),
                                                                Number(selectedOrder.deliveryLocation.longitude)
                                                            ]}
                                                        />
                                                    </MapContainer>

                                                    <a
                                                        href={`https://www.google.com/maps?q=${selectedOrder.deliveryLocation.latitude},${selectedOrder.deliveryLocation.longitude}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="admin-open-maps-btn"
                                                    >
                                                        📍 Open Location in Google Maps
                                                    </a>

                                                </div>

                                            ) : (
                                                <p className="admin-no-location">
                                                    Customer location coordinates are not available for this order.
                                                </p>
                                            )}
                                        </section>

                                        <hr />

                                        {/* PAYMENT SUMMARY */}
                                        <div className="admin-order-payment-summary">
                                            <h3>Payment Summary</h3>

                                            <div className="admin-payment-row">
                                                <span>Subtotal</span>
                                                <strong>
                                                    ₹{selectedOrder.subtotal ??
                                                        selectedOrder.items.reduce(
                                                            (sum, item) =>
                                                                sum + item.price * (item.quantity || 1),
                                                            0
                                                        )}
                                                </strong>
                                            </div>

                                            {selectedOrder.couponCode && (
                                                <div className="admin-payment-row">
                                                    <span>Coupon Code</span>
                                                    <strong className="admin-coupon-code">
                                                        {selectedOrder.couponCode}
                                                    </strong>
                                                </div>
                                            )}

                                            {Number(selectedOrder.discountAmount || 0) > 0 && (
                                                <div className="admin-payment-row admin-discount-row">
                                                    <span>Coupon Discount</span>
                                                    <strong>
                                                        - ₹{selectedOrder.discountAmount}
                                                    </strong>
                                                </div>
                                            )}

                                            <div className="admin-payment-final">
                                                <span>Final Amount</span>
                                                <strong>₹{selectedOrder.totalPrice}</strong>
                                            </div>
                                        </div>

                                        {/* ORDER STATUS */}
                                        <section className="admin-order-section">
                                            <p>
                                                <strong>Status:</strong>{" "}
                                                {selectedOrder.status}
                                            </p>

                                            <hr />

                                            <h3>Order Status Timeline</h3>

                                            <div className="order-timeline">
                                                {(
                                                    selectedOrder.statusHistory?.length
                                                        ? selectedOrder.statusHistory
                                                        : [{
                                                            status: "Pending",
                                                            updatedAt: selectedOrder.createdAt
                                                        }]
                                                ).map((history, index) => (
                                                    <div
                                                        className="order-timeline-item"
                                                        key={index}
                                                    >
                                                        <div className="timeline-dot"></div>

                                                        <div className="timeline-content">
                                                            <strong>{history.status}</strong>

                                                            <small>
                                                                {new Date(
                                                                    history.updatedAt
                                                                ).toLocaleString("en-IN")}
                                                            </small>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <p>
                                                <strong>Order Date:</strong>{" "}
                                                {new Date(
                                                    selectedOrder.createdAt
                                                ).toLocaleString("en-IN")}
                                            </p>
                                        </section>

                                    </div>

                                    <button
                                        className="order-modal-close"
                                        onClick={() => setSelectedOrder(null)}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        )}
                        {/* STATUS CONFIRMATION MODAL */}
                        {pendingStatusUpdate && (
                            <div className="order-modal-overlay">
                                <div className="status-confirm-modal">
                                    <div className="status-confirm-icon">!</div>

                                    <h2>Update Order Status?</h2>

                                    <p>
                                        Change order status from{" "}
                                        <strong>{pendingStatusUpdate.oldStatus}</strong>
                                        {" "}to{" "}
                                        <strong>{pendingStatusUpdate.status}</strong>?
                                    </p>

                                    <div className="status-confirm-actions">
                                        <button
                                            className="status-cancel-btn"
                                            onClick={() => setPendingStatusUpdate(null)}
                                        >
                                            No, Cancel
                                        </button>

                                        <button
                                            className="status-confirm-btn"
                                            onClick={async () => {
                                                await updateOrderStatus(
                                                    pendingStatusUpdate.orderId,
                                                    pendingStatusUpdate.status
                                                );
                                                setPendingStatusUpdate(null);
                                            }}
                                        >
                                            Yes, Update
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                        {/* REVIEWS MANAGEMENT */}
                        <section className="admin-section" id="reviews">
                            <div className="section-header">
                                <div>
                                    <h2>Customer Reviews</h2>
                                    <p>Manage all customer product reviews</p>
                                </div>
                            </div>

                            <div className="stats-grid">
                                <div className="stat-card">
                                    <h3>Total Reviews</h3>
                                    <h2>{reviews.length}</h2>
                                </div>

                                <div className="stat-card">
                                    <h3>Average Rating</h3>
                                    <h2>
                                        {reviews.length > 0
                                            ? (
                                                reviews.reduce(
                                                    (sum, review) => sum + Number(review.rating || 0),
                                                    0
                                                ) / reviews.length
                                            ).toFixed(1)
                                            : "0.0"} ⭐
                                    </h2>
                                </div>
                            </div>

                            {reviewLoading ? (
                                <p>Loading reviews...</p>
                            ) : reviews.length === 0 ? (
                                <p>No customer reviews available.</p>
                            ) : (
                                <div className="orders-table-container">
                                    <table className="orders-management-table">
                                        <thead>
                                            <tr>
                                                <th>Customer</th>
                                                <th>Product</th>
                                                <th>Rating</th>
                                                <th>Comment</th>
                                                <th>Date</th>
                                                <th>Delivery Location</th>
                                                <th className="orders-actions-column">Actions</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {reviews.map((review) => (
                                                <tr key={review._id}>
                                                    <td>
                                                        {review.userName ||
                                                            review.user?.name ||
                                                            "Customer"}
                                                    </td>

                                                    <td>{review.productName}</td>

                                                    <td>
                                                        {"⭐".repeat(Number(review.rating || 0))}
                                                    </td>

                                                    <td>{review.comment}</td>

                                                    <td>
                                                        {new Date(
                                                            review.createdAt
                                                        ).toLocaleDateString("en-IN")}
                                                    </td>

                                                    <td>
                                                        {review.deliveryLocation?.latitude != null &&
                                                            review.deliveryLocation?.longitude != null ? (
                                                            <a
                                                                href={`https://www.google.com/maps?q=${review.deliveryLocation.latitude},${review.deliveryLocation.longitude}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="order-location-btn"
                                                            >
                                                                View Map
                                                            </a>
                                                        ) : (
                                                            <span className="location-unavailable">Not Available</span>
                                                        )}
                                                    </td>

                                                    <td className="orders-actions-column">
                                                        <button
                                                            className="delete-btn"
                                                            onClick={() => handleDeleteReview(review._id)}
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                        {/* WISHLIST MANAGEMENT */}
                        <section className="admin-section" id="wishlists">
                            <div className="section-header">
                                <div>
                                    <h2>Customer Wishlists ❤️</h2>
                                    <p>View products saved by your customers.</p>
                                </div>
                            </div>

                            <div className="wishlist-stats">
                                <div className="stat-card">
                                    <h3>{wishlists.length}</h3>
                                    <p>Total Customer Wishlists</p>
                                </div>

                                <div className="stat-card">
                                    <h3>
                                        {wishlists.reduce(
                                            (total, item) => total + (item.products?.length || 0),
                                            0
                                        )}
                                    </h3>
                                    <p>Total Saved Products</p>
                                </div>
                            </div>

                            {wishlistLoading ? (
                                <p>Loading wishlists...</p>
                            ) : wishlists.length === 0 ? (
                                <p>No customer wishlists available.</p>
                            ) : (
                                <div className="wishlist-customer-list">
                                    {wishlists.map((item) => (
                                        <div className="wishlist-customer-card" key={item._id}>
                                            <h3>{item.user?.name || "Unknown Customer"}</h3>
                                            <p>Email: {item.user?.email || "N/A"}</p>
                                            <p>
                                                Saved Products: {item.products?.length || 0}
                                            </p>

                                            <div className="wishlist-product-list">
                                                {item.products?.length > 0 ? (
                                                    item.products.map((product) => (
                                                        <div
                                                            className="wishlist-product"
                                                            key={product._id}
                                                        >
                                                            <strong>{product.name}</strong>
                                                            <span>₹{product.price}</span>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <p>No products saved.</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}

export default Admin;