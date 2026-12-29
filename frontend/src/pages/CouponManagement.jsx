import { useEffect, useState } from "react";
import "./CouponManagement.css";

function CouponManagement() {
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        code: "",
        discountType: "Percentage",
        discountValue: "",
        minOrderAmount: 0,
        maxDiscountAmount: "",
        expiryDate: "",
        usageLimit: 100
    });

    const token = localStorage.getItem("token");

    const fetchCoupons = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/coupons",
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to load coupons");
            }

            setCoupons(data);
        } catch (error) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCoupons();
    }, []);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const resetForm = () => {
        setForm({
            code: "",
            discountType: "Percentage",
            discountValue: "",
            minOrderAmount: 0,
            maxDiscountAmount: "",
            expiryDate: "",
            usageLimit: 100
        });

        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                ...form,
                code: form.code.trim().toUpperCase(),
                discountValue: Number(form.discountValue),
                minOrderAmount: Number(form.minOrderAmount),
                maxDiscountAmount:
                    form.maxDiscountAmount === ""
                        ? null
                        : Number(form.maxDiscountAmount),
                usageLimit: Number(form.usageLimit)
            };

            if (
                !payload.code ||
                !payload.discountValue ||
                !payload.expiryDate ||
                payload.discountValue <= 0 ||
                payload.minOrderAmount < 0 ||
                payload.usageLimit <= 0
            ) {
                alert("Please enter valid coupon details.");
                return;
            }

            if (
                payload.discountType === "Percentage" &&
                payload.discountValue > 100
            ) {
                alert("Percentage discount cannot exceed 100%.");
                return;
            }

            const response = await fetch(
                editingId
                    ? `http://localhost:5000/api/coupons/${editingId}`
                    : "http://localhost:5000/api/coupons",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Coupon operation failed");
            }

            alert(data.message || "Coupon saved successfully!");

            resetForm();
            fetchCoupons();

        } catch (error) {
            alert(error.message);
        }
    };

    const handleEdit = (coupon) => {
        setEditingId(coupon._id);

        setForm({
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            minOrderAmount: coupon.minOrderAmount,
            maxDiscountAmount: coupon.maxDiscountAmount ?? "",
            expiryDate: new Date(coupon.expiryDate)
                .toISOString()
                .split("T")[0],
            usageLimit: coupon.usageLimit
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this coupon?")) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/coupons/${id}`,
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

            alert(data.message);
            fetchCoupons();

        } catch (error) {
            alert(error.message);
        }
    };

    const toggleStatus = async (coupon) => {
        try {
            const response = await fetch(
                `http://localhost:5000/api/coupons/${coupon._id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        isActive: !coupon.isActive
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Status update failed");
            }

            fetchCoupons();

        } catch (error) {
            alert(error.message);
        }
    };

    if (loading) {
        return <div>Loading Coupons...</div>;
    }

    return (
        <div className="coupon-management">

            <div className="coupon-header">
                <div>
                    <h2>Coupon Management</h2>
                    <p>Create and manage discount coupons</p>
                </div>

                <div className="coupon-total">
                    Total Coupons: {coupons.length}
                </div>
            </div>

            <form className="coupon-form" onSubmit={handleSubmit}>

                <h3>{editingId ? "Edit Coupon" : "Create New Coupon"}</h3>

                <div className="coupon-form-grid">

                    <div>
                        <label>Coupon Code</label>
                        <input
                            name="code"
                            value={form.code}
                            onChange={handleChange}
                            placeholder="WELCOME20"
                            required
                        />
                    </div>

                    <div>
                        <label>Discount Type</label>
                        <select
                            name="discountType"
                            value={form.discountType}
                            onChange={handleChange}
                        >
                            <option value="Percentage">Percentage (%)</option>
                            <option value="Fixed">Fixed Amount (₹)</option>
                        </select>
                    </div>

                    <div>
                        <label>Discount Value</label>
                        <input
                            type="number"
                            name="discountValue"
                            value={form.discountValue}
                            onChange={handleChange}
                            min="1"
                            required
                        />
                    </div>

                    <div>
                        <label>Minimum Order Amount (₹)</label>
                        <input
                            type="number"
                            name="minOrderAmount"
                            value={form.minOrderAmount}
                            onChange={handleChange}
                            min="0"
                        />
                    </div>

                    <div>
                        <label>Maximum Discount (₹)</label>
                        <input
                            type="number"
                            name="maxDiscountAmount"
                            value={form.maxDiscountAmount}
                            onChange={handleChange}
                            min="0"
                            placeholder="Optional"
                        />
                    </div>

                    <div>
                        <label>Expiry Date</label>
                        <input
                            type="date"
                            name="expiryDate"
                            value={form.expiryDate}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div>
                        <label>Usage Limit</label>
                        <input
                            type="number"
                            name="usageLimit"
                            value={form.usageLimit}
                            onChange={handleChange}
                            min="1"
                            required
                        />
                    </div>

                </div>

                <div className="coupon-form-actions">
                    <button type="submit">
                        {editingId ? "Update Coupon" : "Create Coupon"}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                        >
                            Cancel Edit
                        </button>
                    )}
                </div>

            </form>

            <div className="coupon-list">

                <h3>All Coupons</h3>

                {coupons.length === 0 ? (
                    <p>No coupons found.</p>
                ) : (
                    coupons.map((coupon) => (
                        <div className="coupon-card" key={coupon._id}>

                            <div>
                                <h3>{coupon.code}</h3>

                                <p>
                                    Discount: {coupon.discountValue}
                                    {coupon.discountType === "Percentage"
                                        ? "%"
                                        : "₹"}
                                </p>

                                <p>
                                    Minimum Order: ₹{coupon.minOrderAmount}
                                </p>

                                <p>
                                    Used: {coupon.usedCount} / {coupon.usageLimit}
                                </p>

                                <p>
                                    Expires: {new Date(
                                        coupon.expiryDate
                                    ).toLocaleDateString("en-IN")}
                                </p>

                                <span>
                                    {coupon.isActive ? "Active" : "Inactive"}
                                </span>
                            </div>

                            <div className="coupon-card-actions">

                                <button
                                    type="button"
                                    onClick={() => handleEdit(coupon)}
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    onClick={() => toggleStatus(coupon)}
                                >
                                    {coupon.isActive ? "Deactivate" : "Activate"}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleDelete(coupon._id)}
                                >
                                    Delete
                                </button>

                            </div>

                        </div>
                    ))
                )}

            </div>

        </div>
    );
}

export default CouponManagement;