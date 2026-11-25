type MediaTransform = {
    width?: number;
    quality?: string;
};

export function optimizeCloudinaryUrl(url: string, { width, quality = "auto" }: MediaTransform = {}) {
    if (!url || !url.includes("res.cloudinary.com/") || !url.includes("/upload/")) return url;

    const transform = [
        "f_auto",
        `q_${quality}`,
        width ? `c_limit,w_${width}` : "",
    ].filter(Boolean).join(",");

    return url.replace("/upload/", `/upload/${transform}/`);
}

export function getCloudinaryVideoPoster(url: string) {
    const value = String(url || "").trim();
    if (!value || !value.includes("res.cloudinary.com/") || !value.includes("/upload/")) return "";

    return value
        .replace("/upload/", "/upload/so_0,f_jpg,q_auto/")
        .replace(/\.(mp4|mov|webm|m4v)(\?.*)?$/i, ".jpg$2");
}
