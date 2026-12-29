import { useEffect, useState } from "react";
import "./Orders.css";

function Orders({ user, countdownEnabled }) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [currentTime, setCurrentTime] = useState(Date.now());

    // FETCH CUSTOMER ORDERS
    const fetchOrders = async (isManualRefresh = false) => {
        try {
            if (isManualRefresh) setRefreshing(true);

            const token = localStorage.getItem("token");

            const response = await fetch(
                "http://localhost:5000/api/orders",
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
            if (isManualRefresh) alert(error.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
            setLastUpdated(new Date());
        }
    };

    // AUTO REFRESH EVERY 15 SECONDS
    useEffect(() => {
        fetchOrders();

        const interval = setInterval(() => {
            fetchOrders();
        }, 15000);

        return () => clearInterval(interval);
    }, []);

    // LIVE COUNTDOWN CLOCK
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    // CANCEL ORDER
    const handleCancelOrder = async (id) => {
        if (!window.confirm("Are you sure you want to cancel this order?")) {
            return;
        }

        try {
            const token = localStorage.getItem("token");

            const response = await fetch(
                `http://localhost:5000/api/orders/${id}/cancel`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Cancellation failed");
            }

            alert("Order cancelled successfully!");
            await fetchOrders();

        } catch (error) {
            alert(error.message);
        }
    };

    const trackingSteps = [
        "Pending",
        "Preparing",
        "Out for Delivery",
        "Delivered"
    ];

    // FORMAT DELIVERY COUNTDOWN
    const formatCountdown = (deliveryTime) => {
        const remaining = Math.max(
            0,
            new Date(deliveryTime).getTime() - currentTime
        );

        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);

        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    };

    // ORDER TRACKING HISTORY
    const getTrackingSteps = (order) => {
        if (order.status === "Cancelled") {
            return order.statusHistory?.length
                ? order.statusHistory
                : [
                    { status: "Pending", updatedAt: order.createdAt },
                    { status: "Cancelled", updatedAt: order.updatedAt }
                ];
        }

        return order.statusHistory?.length
            ? order.statusHistory
            : [
                { status: "Pending", updatedAt: order.createdAt }
            ];
    };

    // LOADING
    if (loading) {
        return (
            <div className="orders-loading">
                <div className="loading-spinner"></div>
                <h2>Loading Your Orders...</h2>
            </div>
        );
    }

    return (
        <div className="orders-page">

            {/* PAGE HEADING */}
            <div className="orders-heading">
                <div>
                    <span className="orders-tag">CAFECRAVINGS</span>
                    <h1>My Orders</h1>
                    <p className="orders-subtitle">
                        Your delicious moments, all in one place!
                    </p>
                </div>

                <button
                    className="refresh-orders"
                    onClick={() => fetchOrders(true)}
                    disabled={refreshing}
                >
                    {refreshing ? "Refreshing..." : "↻ Refresh Orders"}
                </button>
            </div>

            {/* ORDER SUMMARY */}
            <div className="orders-summary">

                <div className="summary-box">
                    <span>📦</span>
                    <div>
                        <h3>{orders.length}</h3>
                        <p>Total Orders</p>
                    </div>
                </div>

                <div className="summary-box">
                    <span>🟢</span>
                    <div>
                        <h3>
                            {orders.filter(o => o.status === "Pending").length}
                        </h3>
                        <p>Pending Orders</p>
                    </div>
                </div>

                <div className="summary-box">
                    <span>❌</span>
                    <div>
                        <h3>
                            {orders.filter(o => o.status === "Cancelled").length}
                        </h3>
                        <p>Cancelled Orders</p>
                    </div>
                </div>

            </div>

            {/* EMPTY ORDERS */}
            {orders.length === 0 ? (
                <div className="empty-orders">
                    <div className="empty-icon">☕</div>
                    <h2>No Orders Yet!</h2>
                    <p>Your food journey starts here.</p>
                </div>
            ) : (

                <div className="orders-list">

                    {orders.map((order) => {
                        const history = getTrackingSteps(order);
                        const currentStep = trackingSteps.indexOf(order.status);

                        return (
                            <div className="order-card" key={order._id}>

                                {/* ORDER HEADER */}
                                <div className="order-header">
                                    <div>
                                        <span className="order-label">
                                            YOUR ORDER
                                        </span>
                                        <h3>Order Details</h3>
                                    </div>

                                    <span
                                        className={`order-status ${order.status === "Cancelled"
                                            ? "cancelled"
                                            : order.status === "Delivered"
                                                ? "delivered"
                                                : order.status === "Preparing"
                                                    ? "preparing"
                                                    : "pending"
                                            }`}
                                    >
                                        {order.status}
                                    </span>
                                </div>

                                <p className="order-id">
                                    Order ID: {order._id}
                                </p>

                                {/* CUSTOMER DETAILS */}
                                <div className="order-customer-details">
                                    <p>
                                        <strong>Customer:</strong>{" "}
                                        {user?.name || "Customer"}
                                    </p>

                                    <p>
                                        <strong>Delivery Address:</strong>{" "}
                                        {order.address || "Not available"}
                                    </p>

                                    <p>
                                        <strong>Phone:</strong>{" "}
                                        {order.phone || "Not available"}
                                    </p>
                                </div>

                                {/* ORDER ITEMS AND FOOD CUSTOMIZATION */}
                                <div className="order-items">

                                    {order.items.map((item, index) => (
                                        <div className="order-item" key={index}>

                                            <div className="order-item-details">

                                                <strong>{item.name}</strong>

                                                <small>
                                                    Quantity: {item.quantity || 1}
                                                </small>

                                                {/* FOOD CUSTOMIZATION LIST */}
                                                {item.customizations?.length > 0 && (
                                                    <div className="order-customizations">

                                                        <strong>
                                                            Food Customization
                                                        </strong>

                                                        {item.customizations.map(
                                                            (custom, customIndex) => (
                                                                <div
                                                                    className="order-customization-option"
                                                                    key={customIndex}
                                                                >
                                                                    <span>
                                                                        {custom.groupName
                                                                            ? `${custom.groupName}: `
                                                                            : ""}
                                                                        {custom.optionName}
                                                                    </span>

                                                                    <span>
                                                                        + ₹{Number(
                                                                            custom.extraPrice || 0
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            )
                                                        )}

                                                        <small className="customization-total">
                                                            Customization Charges: ₹
                                                            {Number(
                                                                item.customizationPrice ??
                                                                item.customizations.reduce(
                                                                    (sum, custom) =>
                                                                        sum + Number(
                                                                            custom.extraPrice || 0
                                                                        ),
                                                                    0
                                                                )
                                                            )}
                                                        </small>

                                                    </div>
                                                )}

                                            </div>

                                            <strong>
                                                ₹{Number(item.price || 0) *
                                                    (item.quantity || 1)}
                                            </strong>

                                        </div>
                                    ))}

                                </div>

                                {/* CUSTOMER ORDER TRACKING */}
                                <div className="customer-order-tracking">

                                    <div className="tracking-heading">

                                        {lastUpdated && (
                                            <small className="tracking-last-updated">
                                                Last updated:{" "}
                                                {lastUpdated.toLocaleTimeString("en-IN")}
                                            </small>
                                        )}

                                        <div className="auto-refresh-indicator">
                                            <span className="refresh-status-dot"></span>
                                            Auto-refresh enabled · Every 15 seconds
                                        </div>

                                        <h3>Order Tracking</h3>

                                        <button
                                            className="tracking-refresh-btn"
                                            onClick={() => fetchOrders(true)}
                                            disabled={refreshing}
                                            type="button"
                                        >
                                            {refreshing ? "Refreshing..." : "↻ Refresh"}
                                        </button>

                                    </div>

                                    {order.status === "Cancelled" ? (

                                        <div className="tracking-cancelled">
                                            <span>✕</span>
                                            <div>
                                                <strong>Order Cancelled</strong>
                                                <small>
                                                    This order has been cancelled.
                                                </small>
                                            </div>
                                        </div>

                                    ) : (

                                        <>

                                            {/* ORDER PROGRESS BAR */}
                                            <div className="order-progress-section">

                                                <div className="order-progress-heading">
                                                    <strong>Order Progress</strong>

                                                    <span>
                                                        {currentStep >= 0
                                                            ? `${Math.round(
                                                                ((currentStep + 1) /
                                                                    trackingSteps.length) * 100
                                                            )}%`
                                                            : "0%"}
                                                    </span>
                                                </div>

                                                <div className="order-progress-track">
                                                    <div
                                                        className="order-progress-fill"
                                                        style={{
                                                            width: currentStep >= 0
                                                                ? `${((currentStep + 1) /
                                                                    trackingSteps.length) * 100}%`
                                                                : "0%"
                                                        }}
                                                    />
                                                </div>

                                                <div className="order-progress-labels">
                                                    <span>Order Placed</span>
                                                    <span>Delivered</span>
                                                </div>

                                            </div>

                                            {/* ESTIMATED DELIVERY TIME */}
                                            {(order.status !== "Out for Delivery" || countdownEnabled) && (
                                                <div className="order-eta-box">

                                                    <span className="order-eta-icon">
                                                        🕒
                                                    </span>

                                                    <div>
                                                        <strong>
                                                            {order.status === "Delivered"
                                                                ? "Order Delivered!"
                                                                : "Estimated Delivery Time"}
                                                        </strong>

                                                        <h3 className="order-eta-time">
                                                            {order.status === "Out for Delivery" &&
                                                                order.estimatedDeliveryAt
                                                                ? formatCountdown(order.estimatedDeliveryAt)
                                                                : order.status === "Delivered"
                                                                    ? "Successfully Delivered"
                                                                    : "Waiting for Dispatch"}
                                                        </h3>

                                                        <p>
                                                            {order.status === "Pending"
                                                                ? "Your order is waiting for confirmation."
                                                                : order.status === "Preparing"
                                                                    ? "Your delicious food is being prepared."
                                                                    : order.status === "Out for Delivery"
                                                                        ? "Your order is on the way. Please be ready!"
                                                                        : "Enjoy your delicious food!"}
                                                        </p>

                                                        {order.status === "Out for Delivery" &&
                                                            order.estimatedDeliveryAt && (
                                                                <small className="live-eta-label">
                                                                    🚚 Live countdown · Estimated arrival
                                                                </small>
                                                            )}

                                                    </div>

                                                </div>
                                            )}
                                            {/* CUSTOMER TIMELINE */}
                                            <div className="customer-timeline">

                                                {trackingSteps.map((step, index) => {

                                                    const completed = currentStep >= index;
                                                    const isCurrent = currentStep === index;

                                                    const historyItem = history
                                                        .filter(item => item.status === step)
                                                        .slice(-1)[0];

                                                    return (
                                                        <div
                                                            className={`customer-timeline-step ${completed ? "completed" : ""
                                                                } ${isCurrent ? "current" : ""
                                                                }`}
                                                            key={step}
                                                        >

                                                            <div className="customer-timeline-icon">
                                                                {completed ? "✓" : index + 1}
                                                            </div>

                                                            <div className="customer-timeline-info">
                                                                <strong>{step}</strong>

                                                                <small>
                                                                    {historyItem
                                                                        ? new Date(
                                                                            historyItem.updatedAt
                                                                        ).toLocaleString("en-IN")
                                                                        : "Waiting"}
                                                                </small>

                                                                {isCurrent &&
                                                                    order.status !== "Delivered" && (
                                                                        <span className="tracking-current-label">
                                                                            Current Status
                                                                        </span>
                                                                    )}
                                                            </div>

                                                        </div>
                                                    );
                                                })}

                                            </div>

                                        </>
                                    )}

                                </div>

                                {/* DELIVERY STATUS */}
                                <div className="estimated-delivery">
                                    <span>🚚</span>

                                    <div>
                                        <strong>Delivery Status</strong>
                                        <small>
                                            {order.status === "Pending"
                                                ? "Your order has been received and is waiting for confirmation."
                                                : order.status === "Preparing"
                                                    ? "Your delicious food is being freshly prepared."
                                                    : order.status === "Out for Delivery"
                                                        ? "Your order is on the way! Get ready to receive it."
                                                        : order.status === "Delivered"
                                                            ? "Your order has been delivered! Enjoy your food."
                                                            : "This order was cancelled."}
                                        </small>
                                    </div>
                                </div>

                                {/* PAYMENT SUMMARY */}
                                <div className="order-footer">

                                    <div>
                                        <small>Order Date</small>
                                        <p>
                                            {new Date(order.createdAt)
                                                .toLocaleDateString("en-IN")}
                                        </p>
                                    </div>

                                    <div className="order-total">

                                        <small>Payment Summary</small>

                                        <div className="order-price-breakdown">

                                            <div>
                                                <span>Subtotal</span>

                                                <strong>
                                                    ₹{order.subtotal ??
                                                        order.items.reduce(
                                                            (sum, item) =>
                                                                sum +
                                                                item.price *
                                                                (item.quantity || 1),
                                                            0
                                                        )}
                                                </strong>
                                            </div>

                                            {order.discountAmount > 0 && (
                                                <>
                                                    <div className="order-coupon-code">
                                                        <span>Coupon Applied</span>
                                                        <strong>
                                                            {order.couponCode}
                                                        </strong>
                                                    </div>

                                                    <div className="order-discount">
                                                        <span>Discount</span>
                                                        <strong>
                                                            - ₹{order.discountAmount}
                                                        </strong>
                                                    </div>
                                                </>
                                            )}

                                            <div className="order-final-total">
                                                <span>Final Amount</span>
                                                <h3>₹{order.totalPrice}</h3>
                                            </div>

                                        </div>
                                    </div>

                                </div>

                                {/* CANCEL ORDER */}
                                {order.status === "Pending" && (
                                    <button
                                        className="cancel-btn"
                                        onClick={() =>
                                            handleCancelOrder(order._id)
                                        }
                                    >
                                        Cancel Order
                                    </button>
                                )}

                            </div>
                        );
                    })}

                </div>
            )}

        </div>
    );
}

export default Orders;