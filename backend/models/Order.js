const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },
    name: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    quantity: {
        type: Number,
        default: 1,
        min: 1
    },

    // FOOD CUSTOMIZATION
    customizations: [
        {
            groupName: {
                type: String,
                required: true
            },
            optionName: {
                type: String,
                required: true
            },
            extraPrice: {
                type: Number,
                default: 0,
                min: 0
            }
        }
    ],

    customizationPrice: {
        type: Number,
        default: 0,
        min: 0
    }
});

const orderSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        items: {
            type: [orderItemSchema],
            default: []
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0
        },

        couponCode: {
            type: String,
            default: null
        },

        discountAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0
        },

        // DELIVERY DETAILS
        address: {
            type: String,
            required: true
        },

        landmark: {
            type: String,
            default: ""
        },

        phone: {
            type: String,
            required: true
        },

        // CUSTOMER DELIVERY LOCATION
        deliveryLocation: {
            latitude: {
                type: Number,
                default: null
            },
            longitude: {
                type: Number,
                default: null
            }
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Preparing",
                "Out for Delivery",
                "Delivered",
                "Cancelled"
            ],
            default: "Pending"
        },

        estimatedDeliveryAt: {
            type: Date,
            default: null
        },

        statusHistory: {
            type: [
                {
                    status: {
                        type: String,
                        required: true
                    },
                    updatedAt: {
                        type: Date,
                        default: Date.now
                    }
                }
            ],
            default: function () {
                return [
                    {
                        status: "Pending",
                        updatedAt: new Date()
                    }
                ];
            }
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);