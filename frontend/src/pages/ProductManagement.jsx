import { useEffect, useState } from "react";
import "./ProductManagement.css";

const initialForm = {
    name: "",
    description: "",
    price: "",
    category: "",
    image: "",
    stock: 20,
    customizationGroups: []
};

function ProductManagement() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(initialForm);

    const token = localStorage.getItem("token");
    const fetchProducts = async () => {
        try {
            const response = await fetch(
                "http://localhost:5000/api/products"
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Products fetch failed");
            }

            setProducts(data.products || []);
        } catch (error) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleChange = (e) => {
        setForm((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };
    // ADD CUSTOMIZATION GROUP
    const addCustomizationGroup = () => {
        setForm((prev) => ({
            ...prev,
            customizationGroups: [
                ...prev.customizationGroups,
                {
                    name: "",
                    type: "single",
                    required: false,
                    options: [
                        {
                            name: "",
                            extraPrice: 0,
                            available: true
                        }
                    ]
                }
            ]
        }));
    };

    // UPDATE GROUP
    const updateGroup = (groupIndex, field, value) => {
        setForm((prev) => ({
            ...prev,
            customizationGroups: prev.customizationGroups.map(
                (group, index) =>
                    index === groupIndex
                        ? { ...group, [field]: value }
                        : group
            )
        }));
    };
    // REMOVE GROUP
    const removeGroup = (groupIndex) => {
        setForm((prev) => ({
            ...prev,
            customizationGroups: prev.customizationGroups.filter(
                (_, index) => index !== groupIndex
            )
        }));
    };

    // ADD OPTION
    const addCustomizationOption = (groupIndex) => {
        setForm((prev) => ({
            ...prev,
            customizationGroups: prev.customizationGroups.map(
                (group, index) =>
                    index === groupIndex
                        ? {
                            ...group,
                            options: [
                                ...group.options,
                                {
                                    name: "",
                                    extraPrice: 0,
                                    available: true
                                }
                            ]
                        }
                        : group
            )
        }));
    };
    // UPDATE OPTION
    const updateCustomizationOption = (
        groupIndex,
        optionIndex,
        field,
        value
    ) => {
        setForm((prev) => ({
            ...prev,
            customizationGroups: prev.customizationGroups.map(
                (group, index) =>
                    index === groupIndex
                        ? {
                            ...group,
                            options: group.options.map(
                                (option, currentIndex) =>
                                    currentIndex === optionIndex
                                        ? {
                                            ...option,
                                            [field]: value
                                        }
                                        : option
                            )
                        }
                        : group
            )
        }));
    };

    // REMOVE OPTION
    const removeCustomizationOption = (groupIndex, optionIndex) => {
        setForm((prev) => ({
            ...prev,
            customizationGroups: prev.customizationGroups.map(
                (group, index) =>
                    index === groupIndex
                        ? {
                            ...group,
                            options: group.options.filter(
                                (_, currentIndex) =>
                                    currentIndex !== optionIndex
                            )
                        }
                        : group
            )
        }));
    };
    // RESET FORM
    const resetForm = () => {
        setForm({
            ...initialForm,
            customizationGroups: []
        });
        setEditingId(null);
    };

    // ADD / UPDATE PRODUCT
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const cleanedGroups = form.customizationGroups.map((group) => ({
                name: group.name.trim(),
                type: group.type,
                required: group.required,
                options: group.options.map((option) => ({
                    name: option.name.trim(),
                    extraPrice: Number(option.extraPrice),
                    available: option.available
                }))
            }));

            if (cleanedGroups.some((group) => !group.name)) {
                throw new Error("Please enter all customization group names.");
            }

            if (
                cleanedGroups.some((group) =>
                    group.options.length === 0 ||
                    group.options.some((option) => !option.name)
                )
            ) {
                throw new Error("Please enter all customization option names.");
            }

            const url = editingId
                ? `http://localhost:5000/api/products/${editingId}`
                : "http://localhost:5000/api/products";

            const response = await fetch(url, {
                method: editingId ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...form,
                    price: Number(form.price),
                    stock: Number(form.stock),
                    customizationGroups: cleanedGroups
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Operation failed");
            }

            alert(data.message);

            resetForm();
            await fetchProducts();

        } catch (error) {
            alert(error.message);
        }
    };

    // EDIT PRODUCT
    const handleEdit = (product) => {
        setEditingId(product._id);

        setForm({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            category: product.category || "",
            image: product.image || "",
            stock: product.stock ?? 20,

            customizationGroups: (product.customizationGroups || []).map(
                (group) => ({
                    _id: group._id,
                    name: group.name || "",
                    type: group.type || "single",
                    required: group.required || false,
                    options: (group.options || []).map((option) => ({
                        _id: option._id,
                        name: option.name || "",
                        extraPrice: option.extraPrice ?? 0,
                        available: option.available !== false
                    }))
                })
            )
        });

        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    // DELETE PRODUCT
    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this product?")) {
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:5000/api/products/${id}`,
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
            fetchProducts();

        } catch (error) {
            alert(error.message);
        }
    };
    // TOGGLE PRODUCT AVAILABILITY
    const toggleAvailability = async (product) => {
        try {
            const response = await fetch(
                `http://localhost:5000/api/products/${product._id}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        available: product.available === false
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Availability update failed");
            }

            alert("Product availability updated!");
            fetchProducts();

        } catch (error) {
            alert(error.message);
        }
    };
    // IMPORT DEFAULT PRODUCTS
    const importDefaultProducts = async () => {
        const defaultProducts = [
            { name: "Cappuccino", price: 120, description: "Rich and creamy freshly brewed coffee.", image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=800", category: "Coffee" },
            { name: "Cold Coffee", price: 149, description: "Chilled coffee with creamy milk and ice.", image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=800", category: "Coffee" },
            { name: "Latte", price: 139, description: "Smooth espresso blended with steamed milk.", image: "https://images.unsplash.com/photo-1461988625982-7e46a099bf4f?w=800", category: "Coffee" },
            { name: "Chocolate Shake", price: 159, description: "Delicious chocolate shake with a creamy texture.", image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=800", category: "Beverages" },
            { name: "Pizza", price: 199, description: "Freshly baked pizza with delicious cheese.", image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800", category: "Food" },
            { name: "Burger", price: 149, description: "Juicy burger with fresh and crispy ingredients.", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800", category: "Food" },
            { name: "French Fries", price: 99, description: "Golden crispy fries with delicious seasoning.", image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=800", category: "Snacks" },
            { name: "Sandwich", price: 129, description: "Fresh vegetable sandwich with creamy filling.", image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=800", category: "Snacks" },
            { name: "Pasta", price: 179, description: "Creamy pasta prepared with fresh ingredients.", image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800", category: "Food" },
            { name: "Chocolate Donut", price: 89, description: "Soft donut covered with delicious chocolate.", image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800", category: "Desserts" },
            { name: "Chocolate Cake", price: 149, description: "Soft and rich chocolate cake.", image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800", category: "Desserts" },
            { name: "Ice Cream", price: 99, description: "Creamy and refreshing ice cream.", image: "https://images.unsplash.com/photo-1501446529957-6226bd447c46?w=800", category: "Desserts" }
        ];
        try {
            if (!token) {
                throw new Error("Please login as admin first.");
            }

            const existingResponse = await fetch(
                "http://localhost:5000/api/products"
            );

            const existingData = await existingResponse.json();

            if (!existingResponse.ok) {
                throw new Error(existingData.message || "Unable to fetch products");
            }

            const existingNames = new Set(
                (existingData.products || []).map(
                    (product) => product.name.trim().toLowerCase()
                )
            );

            let added = 0;
            const failed = [];

            for (const product of defaultProducts) {
                if (existingNames.has(product.name.toLowerCase())) {
                    continue;
                }

                try {
                    const response = await fetch(
                        "http://localhost:5000/api/products",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({
                                ...product,
                                stock: 20,
                                customizationGroups: []
                            })
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        failed.push(
                            `${product.name}: ${data.message || response.status}`
                        );
                    } else {
                        added++;
                        existingNames.add(product.name.toLowerCase());
                    }
                } catch (error) {
                    failed.push(`${product.name}: ${error.message}`);
                }
            }

            await fetchProducts();

            if (added === 0 && failed.length === 0) {
                alert("All 12 default products are already imported successfully!");
            } else {
                alert(
                    `${added} products added successfully.\n` +
                    (failed.length ? failed.join("\n") : "Import completed!")
                );
            }

        } catch (error) {
            console.error("Import Error:", error);
            alert(error.message);
        }
    };

    return (
        <div className="product-management">
            <h1>Product Management</h1>
            <p>Add, edit, view and remove CafeCravings products.</p>

            <button type="button" onClick={importDefaultProducts}>
                Import Default 12 Products
            </button>

            <form className="product-form" onSubmit={handleSubmit}>

                <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>

                <input
                    type="text"
                    name="name"
                    placeholder="Product Name"
                    value={form.name}
                    onChange={handleChange}
                    required
                />

                <textarea
                    name="description"
                    placeholder="Product Description"
                    value={form.description}
                    onChange={handleChange}
                />

                <input
                    type="number"
                    name="price"
                    placeholder="Product Price"
                    min="0"
                    value={form.price}
                    onChange={handleChange}
                    required
                />
                <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                >
                    <option value="">Select Category</option>
                    <option value="Coffee">Coffee</option>
                    <option value="Food">Food</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Desserts">Desserts</option>
                    <option value="Beverages">Beverages</option>
                </select>

                <input
                    type="url"
                    name="image"
                    placeholder="Product Image URL"
                    value={form.image}
                    onChange={handleChange}
                />

                <input
                    type="number"
                    name="stock"
                    placeholder="Stock Quantity"
                    min="0"
                    value={form.stock}
                    onChange={handleChange}
                    required
                />

                {/* FOOD CUSTOMIZATION */}
                <div className="customization-admin-section">

                    <h2>Food Customization</h2>

                    <p>
                        Add extra choices and prices that customers can select.
                    </p>

                    {form.customizationGroups.map((group, groupIndex) => (
                        <div
                            className="customization-admin-group"
                            key={group._id || groupIndex}
                        >

                            <h3>Customization Group {groupIndex + 1}</h3>
                            <label>Group Name</label>

                            <input
                                type="text"
                                placeholder="Example: Choose Toppings"
                                value={group.name}
                                onChange={(e) =>
                                    updateGroup(groupIndex, "name", e.target.value)
                                }
                                required
                            />

                            <label>Selection Type</label>

                            <select
                                value={group.type}
                                onChange={(e) =>
                                    updateGroup(groupIndex, "type", e.target.value)
                                }
                            >
                                <option value="single">Single Selection</option>
                                <option value="multiple">Multiple Selection</option>
                            </select>

                            <label className="customization-required-label">
                                <input
                                    type="checkbox"
                                    checked={group.required}
                                    onChange={(e) =>
                                        updateGroup(
                                            groupIndex,
                                            "required",
                                            e.target.checked
                                        )
                                    }
                                />
                                Required Selection
                            </label>

                            <h4>Customization Options</h4>
                            {group.options.map((option, optionIndex) => (
                                <div
                                    className="customization-admin-option"
                                    key={option._id || optionIndex}
                                >

                                    <input
                                        type="text"
                                        placeholder="Option Name (e.g. Extra Cheese)"
                                        value={option.name}
                                        onChange={(e) =>
                                            updateCustomizationOption(
                                                groupIndex,
                                                optionIndex,
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />

                                    <input
                                        type="number"
                                        placeholder="Extra Price"
                                        min="0"
                                        value={option.extraPrice}
                                        onChange={(e) =>
                                            updateCustomizationOption(
                                                groupIndex,
                                                optionIndex,
                                                "extraPrice",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={option.available}
                                            onChange={(e) =>
                                                updateCustomizationOption(
                                                    groupIndex,
                                                    optionIndex,
                                                    "available",
                                                    e.target.checked
                                                )
                                            }
                                        />
                                        Available
                                    </label>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeCustomizationOption(
                                                groupIndex,
                                                optionIndex
                                            )
                                        }
                                    >
                                        Remove Option
                                    </button>

                                </div>
                            ))}

                            <button
                                type="button"
                                onClick={() =>
                                    addCustomizationOption(groupIndex)
                                }
                            >
                                + Add Option
                            </button>

                            <button
                                type="button"
                                onClick={() => removeGroup(groupIndex)}
                            >
                                Remove Customization Group
                            </button>

                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={addCustomizationGroup}
                    >
                        + Add Customization Group
                    </button>

                </div>
                <button type="submit">
                    {editingId ? "Update Product" : "Add Product"}
                </button>

                {editingId && (
                    <button type="button" onClick={resetForm}>
                        Cancel Edit
                    </button>
                )}

            </form>

            <h2>All Products ({products.length})</h2>

            {loading ? (
                <p>Loading products...</p>
            ) : products.length === 0 ? (
                <p>No products available. Add your first product.</p>
            ) : (
                <div className="product-admin-grid">

                    {products.map((product) => (
                        <div className="product-admin-card" key={product._id}>

                            {product.image && (
                                <img src={product.image} alt={product.name} />
                            )}

                            <h3>{product.name}</h3>

                            <p>{product.description}</p>

                            <p><b>Category:</b> {product.category}</p>

                            <h3>₹{product.price}</h3>

                            <div className="product-stock-info">

                                <p>
                                    Stock: <strong>{product.stock ?? 20}</strong>
                                </p>

                                {Number(product.stock ?? 20) === 0 ? (
                                    <span className="stock-status out">
                                        Out of Stock
                                    </span>
                                ) : Number(product.stock ?? 20) <= 5 ? (
                                    <span className="stock-status low">
                                        Low Stock
                                    </span>
                                ) : (
                                    <span className="stock-status in">
                                        In Stock
                                    </span>
                                )}

                            </div>

                            {product.customizationGroups?.length > 0 && (
                                <div className="admin-product-customizations">
                                    <b>Customizations:</b>

                                    {product.customizationGroups.map(
                                        (group, index) => (
                                            <p key={group._id || index}>
                                                {group.name} (
                                                {group.type === "multiple"
                                                    ? "Multiple"
                                                    : "Single"}
                                                ) - {group.options?.length || 0} options
                                            </p>
                                        )
                                    )}
                                </div>
                            )}

                            <div className="product-admin-actions">
                                <button onClick={() => handleEdit(product)}>
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    className="available-btn"
                                    onClick={() => toggleAvailability(product)}
                                >
                                    {product.available === false
                                        ? "Mark Available"
                                        : "Mark Out of Stock"}
                                </button>

                                <button
                                    className="delete-product-btn"
                                    onClick={() => handleDelete(product._id)}
                                >
                                    Delete
                                </button>

                            </div>

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default ProductManagement;