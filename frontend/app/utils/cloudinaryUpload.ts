export type SignedUpload = {
    cloudName: string;
    apiKey: string;
    folder: string;
    timestamp: number;
    signature: string;
};

export async function uploadReviewImage(file: File) {
    if (!file.type.startsWith("image/")) {
        throw new Error("Please select a valid image file.");
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Review image must be 5 MB or smaller.");
    }

    const publicId = `review-${Date.now()}-${crypto.randomUUID()}`;
    const signResponse = await fetch("/api/user/media/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId }),
    });
    const { upload } = await signResponse.json();
    if (!signResponse.ok || !upload) throw new Error("Could not prepare image upload.");

    const body = new FormData();
    body.append("file", file);
    body.append("api_key", upload.apiKey);
    body.append("timestamp", String(upload.timestamp));
    body.append("signature", upload.signature);
    body.append("folder", upload.folder);
    body.append("public_id", publicId);
    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${upload.cloudName}/auto/upload`,
        { method: "POST", body }
    );
    const result = await response.json();
    if (!response.ok || !result.secure_url) throw new Error("Image upload failed. Please try again.");
    return { url: result.secure_url, publicId: result.public_id };
}
