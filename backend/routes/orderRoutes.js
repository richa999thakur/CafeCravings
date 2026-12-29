const adminMiddleware = require("../middleware/adminMiddleware");
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Order = require("../models/Order");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

// Create Order API with Food Customization
router.post("/", authMiddleware, async (req, res) => {
    const deductedProducts = [];
    let usedCouponCode = null;

    try {
        const {
            items,
            address,
            phone,
            couponCode,
            landmark,
            deliveryLocation
        } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            });
        }

        if (!address?.trim() || !phone?.trim()) {
            return res.status(400).json({
                message: "Address and phone are required"
            });
        }

        const stockMap = new Map();
        const orderItems = [];
        let subtotal = 0;

        // 1. Validate products and customization
        for (const item of items) {
            const productId = item._id || item.product;
            const quantity = Number(item.quantity || 1);

            if (
                !productId ||
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid product or quantity"
                });
            }

            const product = await Product.findById(productId);

            if (!product || product.available === false) {
                return res.status(400).json({
                    message: "A product is unavailable. Please update your cart."
                });
            }

            stockMap.set(
                String(productId),
                (stockMap.get(String(productId)) || 0) + quantity
            );

            const basePrice = Number(product.price);

            if (!Number.isFinite(basePrice) || basePrice < 0) {
                return res.status(400).json({
                    message: "Invalid product price"
                });
            }

            const selectedCustomizations =
                item.customizations || [];

            if (!Array.isArray(selectedCustomizations)) {
                return res.status(400).json({
                    message: "Invalid customization format"
                });
            }

            const savedCustomizations = [];
            let customizationPrice = 0;

            const groups = product.customizationGroups || [];
            const processedGroups = new Set();

            // 2. Validate selected customization groups
            for (const selected of selectedCustomizations) {
                const group = groups.find(
                    g => String(g._id) === String(selected.groupId)
                );

                if (!group) {
                    return res.status(400).json({
                        message: `Invalid customization group for ${product.name}`
                    });
                }

                if (processedGroups.has(String(group._id))) {
                    return res.status(400).json({
                        message: `Duplicate customization group: ${group.name}`
                    });
                }

                processedGroups.add(String(group._id));

                const selectedOptionIds = selected.optionIds;

                if (!Array.isArray(selectedOptionIds)) {
                    return res.status(400).json({
                        message: "Invalid customization options"
                    });
                }

                if (
                    group.type === "single" &&
                    selectedOptionIds.length > 1
                ) {
                    return res.status(400).json({
                        message: `Only one option allowed for ${group.name}`
                    });
                }

                if (
                    group.required &&
                    selectedOptionIds.length === 0
                ) {
                    return res.status(400).json({
                        message: `${group.name} is required`
                    });
                }

                const uniqueOptionIds = new Set(
                    selectedOptionIds.map(id => String(id))
                );

                if (uniqueOptionIds.size !== selectedOptionIds.length) {
                    return res.status(400).json({
                        message: "Duplicate customization options are not allowed"
                    });
                }

                for (const optionId of selectedOptionIds) {
                    const option = group.options.find(
                        opt => String(opt._id) === String(optionId)
                    );

                    if (!option || option.available === false) {
                        return res.status(400).json({
                            message: `Invalid or unavailable option in ${group.name}`
                        });
                    }

                    const extraPrice = Number(option.extraPrice);

                    if (
                        !Number.isFinite(extraPrice) ||
                        extraPrice < 0
                    ) {
                        return res.status(400).json({
                            message: "Invalid customization price"
                        });
                    }

                    customizationPrice += extraPrice;

                    savedCustomizations.push({
                        groupName: group.name,
                        optionName: option.name,
                        extraPrice
                    });
                }
            }

            // 3. Check required groups
            for (const group of groups) {
                if (
                    group.required &&
                    !processedGroups.has(String(group._id))
                ) {
                    return res.status(400).json({
                        message: `Please select an option for ${group.name}`
                    });
                }
            }

            const finalItemPrice = basePrice + customizationPrice;

            subtotal += finalItemPrice * quantity;

            orderItems.push({
                product: product._id,
                name: product.name,
                price: finalItemPrice,
                quantity,
                customizations: savedCustomizations,
                customizationPrice
            });
        }

        // 4. Validate coupon and calculate discount
        let discountAmount = 0;
        let validCoupon = null;

        if (couponCode && couponCode.trim()) {
            validCoupon = await Coupon.findOne({
                code: couponCode.trim().toUpperCase()
            });

            if (!validCoupon || !validCoupon.isActive) {
                return res.status(400).json({
                    message: "Invalid or inactive coupon"
                });
            }

            if (new Date(validCoupon.expiryDate) <= new Date()) {
                return res.status(400).json({
                    message: "Coupon has expired"
                });
            }

            if (validCoupon.usedCount >= validCoupon.usageLimit) {
                return res.status(400).json({
                    message: "Coupon usage limit reached"
                });
            }

            if (subtotal < validCoupon.minOrderAmount) {
                return res.status(400).json({
                    message: `Minimum order amount is ₹${validCoupon.minOrderAmount}`
                });
            }

            if (validCoupon.discountType === "Percentage") {
                discountAmount =
                    subtotal * validCoupon.discountValue / 100;

                if (validCoupon.maxDiscountAmount != null) {
                    discountAmount = Math.min(
                        discountAmount,
                        validCoupon.maxDiscountAmount
                    );
                }
            } else {
                discountAmount = validCoupon.discountValue;
            }

            discountAmount = Math.min(
                subtotal,
                Math.max(0, discountAmount)
            );
        }

        const finalAmount = subtotal - discountAmount;

        // 5. Deduct stock safely
        for (const [productId, quantity] of stockMap) {
            const product = await Product.findOneAndUpdate(
                {
                    _id: productId,
                    stock: { $gte: quantity },
                    available: { $ne: false }
                },
                {
                    $inc: { stock: -quantity }
                },
                { new: true }
            );

            if (!product) {
                throw new Error(
                    "Product is unavailable or insufficient stock. Please update your cart."
                );
            }

            deductedProducts.push({
                productId,
                quantity
            });
        }

        // 6. Increase coupon usage safely
        if (validCoupon) {
            const updatedCoupon = await Coupon.findOneAndUpdate(
                {
                    _id: validCoupon._id,
                    code: validCoupon.code,
                    isActive: true,
                    expiryDate: { $gt: new Date() },
                    usedCount: { $lt: validCoupon.usageLimit },
                    minOrderAmount: { $lte: subtotal },
                    discountType: validCoupon.discountType,
                    discountValue: validCoupon.discountValue,
                    maxDiscountAmount: validCoupon.maxDiscountAmount
                },
                {
                    $inc: { usedCount: 1 }
                },
                { new: true }
            );

            if (!updatedCoupon) {
                throw new Error(
                    "Coupon is no longer available. Please try again."
                );
            }

            usedCouponCode = validCoupon.code;
        }

        // 7. Save customized order
        const order = new Order({
            user: req.user.id,
            items: orderItems,
            subtotal,
            couponCode: usedCouponCode,
            discountAmount,
            totalPrice: finalAmount,
            address,
            landmark: landmark || "",
            phone,

            deliveryLocation: {
                latitude: Number(deliveryLocation?.latitude),
                longitude: Number(deliveryLocation?.longitude)
            }
        });

        await order.save();

        // REAL-TIME NOTIFICATION TO ALL ADMINS
        try {
            const admins = await User.find({
                role: "admin"
            }).select("_id");

            if (admins.length > 0) {
                const notificationData = admins.map(admin => ({
                    user: admin._id,
                    order: order._id,
                    title: "New Order Received!",
                    message: `A new order of ₹${finalAmount} has been placed.`,
                    status: "New Order",
                    isRead: false
                }));

                const notifications = await Notification.insertMany(
                    notificationData
                );

                const io = req.app.get("io");

                if (io) {
                    notifications.forEach(notification => {
                        io.to(`user:${notification.user}`).emit(
                            "notification:new",
                            notification
                        );
                    });
                }
            }
        } catch (notificationError) {
            console.error(
                "Admin Notification Error:",
                notificationError.message
            );
        }

        // SEND ORDER RESPONSE
        res.status(201).json({
            message: "Customized order placed successfully!",
            order
        });

    } catch (error) {

        // Restore deducted stock if order fails
        for (const item of deductedProducts) {
            await Product.updateOne(
                { _id: item.productId },
                { $inc: { stock: item.quantity } }
            );
        }

        // Restore coupon usage if order fails
        if (usedCouponCode) {
            await Coupon.updateOne(
                { code: usedCouponCode },
                { $inc: { usedCount: -1 } }
            );
        }

        res.status(400).json({
            message: error.message
        });
    }
});
// Get Customer Order History
router.get("/", authMiddleware, async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json({ orders });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Cancel Order API
router.patch("/:id/cancel", authMiddleware, async (req, res) => {
    try {
        const order = await Order.findOne({
            _id: req.params.id,
            user: req.user.id
        });

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (order.status !== "Pending") {
            return res.status(400).json({
                message: "Only pending orders can be cancelled"
            });
        }

        // Restore product stock
        for (const item of order.items) {
            if (!item.product) {
                throw new Error("Product ID missing in order item");
            }

            await Product.findByIdAndUpdate(
                item.product,
                {
                    $inc: { stock: Number(item.quantity) }
                }
            );
        }

        order.status = "Cancelled";

        if (!Array.isArray(order.statusHistory)) {
            order.statusHistory = [];
        }

        order.statusHistory.push({
            status: "Cancelled",
            updatedAt: new Date()
        });

        await order.save();

        const notification = await Notification.create({
            user: order.user,
            order: order._id,
            title: `Order ${status}`,
            message: notificationMessages[status],
            status
        });

        // SEND REAL-TIME NOTIFICATION TO CUSTOMER
        const io = req.app.get("io");

        if (io) {
            io.to(`user:${order.user}`).emit(
                "notification:new",
                notification
            );
        }

        res.status(200).json({
            message: "Order cancelled and stock restored successfully!",
            order
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});
// Admin: Get All Orders
router.get("/admin/all", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({ orders });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch orders"
        });
    }
});

// Admin: Update Order Status + Create Notification
router.patch(
    "/admin/:id/status",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const { status } = req.body;

            const allowedStatuses = [
                "Pending",
                "Preparing",
                "Out for Delivery",
                "Delivered",
                "Cancelled"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    message: "Invalid order status"
                });
            }

            const order = await Order.findById(req.params.id);

            if (!order) {
                return res.status(404).json({
                    message: "Order not found"
                });
            }

            const oldStatus = order.status;

            if (oldStatus === status) {

                // FIX MISSING DELIVERY COUNTDOWN
                if (
                    status === "Out for Delivery" &&
                    !order.estimatedDeliveryAt
                ) {
                    order.estimatedDeliveryAt = new Date(
                        Date.now() + 20 * 60 * 1000
                    );

                    await order.save();

                    return res.status(200).json({
                        message: "20-minute delivery countdown started!",
                        order
                    });
                }

                return res.status(200).json({
                    message: "Order status is already " + status,
                    order
                });
            }
            order.status = status;
            // SET LIVE DELIVERY COUNTDOWN
            if (status === "Out for Delivery") {
                order.estimatedDeliveryAt = new Date(
                    Date.now() + 20 * 60 * 1000
                );
            } else {
                order.estimatedDeliveryAt = null;
            }

            if (oldStatus !== status) {
                order.statusHistory.push({
                    status: status,
                    updatedAt: new Date()
                });
            }

            await order.save();

            const notificationMessages = {
                Pending: "Your order is pending.",
                Preparing: "Great news! Your food is being prepared.",
                "Out for Delivery": "Your order is on the way! Our delivery partner is bringing it to you.",
                Delivered: "Your order has been delivered. Enjoy your food!",
                Cancelled: "Your order has been cancelled."
            };

            await Notification.create({
                user: order.user,
                order: order._id,
                title: `Order ${status}`,
                message: notificationMessages[status],
                status
            });

            res.status(200).json({
                message: "Order status updated and notification sent!",
                order
            });

        } catch (error) {
            res.status(500).json({
                message: error.message
            });
        }
    }
);

// Customer: Get Notifications
router.get("/notifications", authMiddleware, async (req, res) => {
    try {
        const notifications = await Notification.find({
            user: req.user.id
        })
            .populate("order")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            notifications
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Customer: Mark One Notification as Read
router.patch("/notifications/:id/read", authMiddleware, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user.id
            },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.status(200).json({
            success: true,
            notification
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Customer: Mark All Notifications as Read
router.patch("/notifications/read-all", authMiddleware, async (req, res) => {
    try {
        await Notification.updateMany(
            {
                user: req.user.id,
                isRead: false
            },
            { isRead: true }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Admin: Delete Order
router.delete("/admin/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        await Order.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Order deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;