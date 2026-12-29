import { useState } from "react";
import "./Menu.css";

const products = [
    { id: 1, name: "Espresso", category: "Coffee", price: 99, image: "https://images.unsplash.com/photo-1510707577719-ae7c14805e76?w=500" },
    { id: 2, name: "Cappuccino", category: "Coffee", price: 149, image: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=500" },
    { id: 3, name: "Cold Coffee", category: "Coffee", price: 129, image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=500" },
    { id: 4, name: "Chocolate Shake", category: "Shakes", price: 159, image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500" },
    { id: 5, name: "Oreo Shake", category: "Shakes", price: 179, image: "https://images.unsplash.com/photo-1577805947697-89e18249d767?w=500" },
    { id: 6, name: "Strawberry Shake", category: "Shakes", price: 159, image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500" },
    { id: 7, name: "Veg Burger", category: "Burger", price: 99, image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500" },
    { id: 8, name: "Cheese Burger", category: "Burger", price: 139, image: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=500" },
    { id: 9, name: "Margherita Pizza", category: "Pizza", price: 199, image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=500" },
    { id: 10, name: "Farmhouse Pizza", category: "Pizza", price: 249, image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500" },
    { id: 11, name: "Veg Sandwich", category: "Snacks", price: 89, image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500" },
    { id: 12, name: "French Fries", category: "Snacks", price: 79, image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500" },
    { id: 13, name: "Garlic Bread", category: "Snacks", price: 119, image: "https://images.unsplash.com/photo-1619531040576-f9416740661b?w=500" },
    { id: 14, name: "Chocolate Brownie", category: "Desserts", price: 99, image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500" },
    { id: 15, name: "Chocolate Cake", category: "Desserts", price: 149, image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=500" },
    { id: 16, name: "Donut", category: "Desserts", price: 79, image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=500" },
    { id: 17, name: "Masala Tea", category: "Tea", price: 49, image: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=500" },
    { id: 18, name: "Green Tea", category: "Tea", price: 59, image: "https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500" }
];

function Menu() {
    const [category, setCategory] = useState("All");

    const categories = ["All", "Coffee", "Shakes", "Burger", "Pizza", "Snacks", "Desserts", "Tea"];

    const filteredProducts =
        category === "All"
            ? products
            : products.filter((product) => product.category === category);

    const addToCart = (product) => {
        const cart = JSON.parse(localStorage.getItem("cart")) || [];
        const existing = cart.find((item) => item.id === product.id);

        if (existing) {
            existing.quantity = (existing.quantity || 1) + 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }

        localStorage.setItem("cart", JSON.stringify(cart));
        alert(`${product.name} added to cart!`);
    };

    return (
        <div className="menu-page">
            <div className="menu-heading">
                <h1>Our Delicious Menu</h1>
                <p>Freshly prepared with love at CafeCravings.</p>
            </div>

            <div className="menu-filters">
                {categories.map((item) => (
                    <button
                        key={item}
                        className={category === item ? "active" : ""}
                        onClick={() => setCategory(item)}
                    >
                        {item}
                    </button>
                ))}
            </div>

            <div className="menu-grid">
                {filteredProducts.map((product) => (
                    <div className="product-card" key={product.id}>
                        <img src={product.image} alt={product.name} />
                        <div className="product-info">
                            <span>{product.category}</span>
                            <h3>{product.name}</h3>
                            <div className="product-bottom">
                                <strong>₹{product.price}</strong>
                                <button onClick={() => addToCart(product)}>
                                    Add to Cart +
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Menu;