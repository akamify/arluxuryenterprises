import { adminApi } from "./adminApi";

type SignedUpload = {
    cloudName: string;
    apiKey: string;
    folder: string;
    timestamp: number;
    signature: string;
};

export type UploadedMedia = { url: string; publicId: string };

export type UploadFolder = "products" | "banners" | "settings" | "testimonials";

type UploadOptions = {
    onProgress?: (progress: number) => void;
};

type CloudinaryUploadResult = {
    secure_url?: string;
    url?: string;
    public_id?: string;
    error?: { message?: string };
};

export const formatFileSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${bytes}B`;
};

const getMaxBytes = (folder: UploadFolder) => {
    if (folder === "testimonials" || folder === "products") return 100 * 1024 * 1024;
    if (folder === "settings") return 2 * 1024 * 1024;
    return 5 * 1024 * 1024;
};

const uploadWithProgress = (url: string, body: FormData, onProgress?: (progress: number) => void) =>
    new Promise<CloudinaryUploadResult>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", url);

        request.upload.onprogress = (event) => {
            if (!event.lengthComputable || !onProgress) return;
            onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        };

        request.onerror = () => reject(new Error("Media upload failed. Please try again."));
        request.onload = () => {
            let result: CloudinaryUploadResult = {};
            try {
                result = JSON.parse(request.responseText || "{}") as CloudinaryUploadResult;
            } catch {
                reject(new Error("Media upload failed. Please try again."));
                return;
            }

            if (request.status < 200 || request.status >= 300) {
                reject(new Error(result.error?.message || "Media upload failed. Please try again."));
                return;
            }

            onProgress?.(100);
            resolve(result);
        };

        request.send(body);
    });

export async function uploadAdminMedia(
    file: File,
    folder: UploadFolder = "products",
    options: UploadOptions = {}
): Promise<UploadedMedia> {
    const maxBytes = getMaxBytes(folder);
    const expectedType = folder === "testimonials" ? "video/" : "image/";
    const allowsVideo = folder === "products";
    if (!file.type.startsWith(expectedType)) {
        if (!allowsVideo || !file.type.startsWith("video/")) {
            throw new Error(`Please select a valid ${folder === "testimonials" ? "video" : "image"} file.`);
        }
    }
    if (file.size > maxBytes) {
        throw new Error(
            `${file.type.startsWith("video/") ? "Video" : "Image"} must be ${maxBytes / (1024 * 1024)} MB or smaller.`
        );
    }
    const publicId = `${folder}-${Date.now()}-${crypto.randomUUID()}`;
    const { upload } = await adminApi.post<{ upload: SignedUpload }>("/media/sign", {
        folder,
        publicId,
    });
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", upload.apiKey);
    body.append("timestamp", String(upload.timestamp));
    body.append("signature", upload.signature);
    body.append("folder", upload.folder);
    body.append("public_id", publicId);

    const result = await uploadWithProgress(
        `https://api.cloudinary.com/v1_1/${upload.cloudName}/auto/upload`,
        body,
        options.onProgress
    );
    if (!result.secure_url || !result.public_id) {
        throw new Error("Media upload failed. Please try again.");
    }
    return { url: result.secure_url, publicId: result.public_id };
}
