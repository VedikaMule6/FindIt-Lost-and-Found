
import React, { useEffect, useState } from "react";

function CreatePost({ user, initialType = "Lost", onBack }) {
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "",
        location: "",
        item_date: "",
        type: initialType
    });

    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setFormData(previous => ({
            ...previous,
            type: initialType
        }));
    }, [initialType]);

    // HANDLE FORM INPUTS
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));
    };

    // SELECT IMAGE
    const handleImageChange = (e) => {
        const selectedFile = e.target.files[0];

        if (!selectedFile) return;

        if (!selectedFile.type.startsWith("image/")) {
            alert("Please select a valid image.");
            e.target.value = "";
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            alert("Image size must be less than 5 MB.");
            e.target.value = "";
            return;
        }

        setImage(selectedFile);
        setImagePreview(URL.createObjectURL(selectedFile));
    };

    // REMOVE SELECTED IMAGE
    const removeImage = () => {
        if (imagePreview) {
            URL.revokeObjectURL(imagePreview);
        }

        setImage(null);
        setImagePreview("");
    };

    // SUBMIT POST
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user || !user.user_id) {
            alert("Please login before creating a post.");
            return;
        }

        if (!formData.location.trim()) {
            alert("Please enter the exact location.");
            return;
        }

        if (!formData.location.includes(",")) {
            const confirmLocation = window.confirm(
                "Your location looks like a city name only. " +
                "Please include a landmark, station, college, hospital, " +
                "mall or other exact place. Do you want to continue?"
            );

            if (!confirmLocation) return;
        }

        const postData = new FormData();

        postData.append("user_id", user.user_id);
        postData.append("title", formData.title.trim());
        postData.append("description", formData.description.trim());
        postData.append("category", formData.category);
        postData.append("location", formData.location.trim());
        postData.append("item_date", formData.item_date);
        postData.append("type", formData.type);

        if (image) {
            postData.append("image", image);
        }

        try {
            setLoading(true);

            const response = await fetch(
                "http://localhost:5000/api/items",
                {
                    method: "POST",
                    body: postData
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to publish post."
                );
            }

            alert(result.message || "Post published successfully!");

            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }

            setFormData({
                title: "",
                description: "",
                category: "",
                location: "",
                item_date: "",
                type: initialType
            });

            setImage(null);
            setImagePreview("");

            if (onBack) onBack();

        } catch (error) {
            console.error("Create Post Error:", error);
            alert(error.message || "Unable to connect to the server.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="report-page">
            <div className="report-card">

                <button
                    type="button"
                    className="back-btn"
                    onClick={onBack}
                >
                    ← Back to Home
                </button>

                <h1>Create a Post</h1>

                <p className="report-subtitle">
                    Share a lost or found item with the FindIt community.
                </p>

                <form onSubmit={handleSubmit}>

                    <label>Post Type *</label>
                    <select
                        name="type"
                        value={formData.type}
                        onChange={handleChange}
                        required
                    >
                        <option value="Lost">I Lost an Item</option>
                        <option value="Found">I Found an Item</option>
                    </select>

                    <label>Item Name *</label>
                    <input
                        type="text"
                        name="title"
                        placeholder="Example: Black Leather Wallet"
                        value={formData.title}
                        onChange={handleChange}
                        required
                    />

                    <label>Description *</label>
                    <textarea
                        name="description"
                        placeholder="Describe the item, its colour, brand and identifying details..."
                        value={formData.description}
                        onChange={handleChange}
                        required
                    />

                    <label>Category *</label>
                    <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select Category</option>
                        <option value="Bags">Bags</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Wallets">Wallets</option>
                        <option value="Keys">Keys</option>
                        <option value="Books">Books</option>
                        <option value="Accessories">Accessories</option>
                        <option value="Others">Others</option>
                    </select>

                    <label>Exact Location *</label>
                    <input
                        type="text"
                        name="location"
                        placeholder="Example: Dadar Railway Station, Platform 1, Mumbai"
                        value={formData.location}
                        onChange={handleChange}
                        required
                    />

                    <p className="location-hint">
                        Enter the exact place and city. Examples: college,
                        bus stand, railway station, metro station, hospital,
                        restaurant or mall. FindIt supports locations
                        throughout Maharashtra.
                    </p>

                    <label>Date *</label>
                    <input
                        type="date"
                        name="item_date"
                        value={formData.item_date}
                        onChange={handleChange}
                        max={new Date().toISOString().split("T")[0]}
                        required
                    />

                    <label>Upload Item Photo (Optional)</label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                    />

                    {imagePreview && (
                        <div className="image-preview-container">
                            <p>Image Preview</p>

                            <img
                                src={imagePreview}
                                alt="Selected item"
                                className="create-post-image-preview"
                            />

                            <button
                                type="button"
                                className="remove-image-btn"
                                onClick={removeImage}
                            >
                                Remove Image
                            </button>
                        </div>
                    )}

                    <p className="location-hint">
                        Maximum image size: 5 MB.
                    </p>

                    <button
                        type="submit"
                        className="submit-report"
                        disabled={loading}
                    >
                        {loading ? "Publishing..." : "Publish Post"}
                    </button>

                </form>
            </div>
        </div>
    );
}

export default CreatePost;
