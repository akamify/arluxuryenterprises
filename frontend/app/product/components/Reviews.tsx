"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { IoIosClose } from "react-icons/io";
import { IoChevronBack, IoChevronForward } from "react-icons/io5";
import { 
  FaStar, 
  FaRegStar, 
  FaCheckCircle, 
  FaEye, 
  FaThumbsUp, 
  FaRegThumbsUp, 
  FaCamera, 
  FaVideo, 
  FaSlidersH 
} from "react-icons/fa";

type Review = {
  id?: string;
  user: string;
  rating: number;
  date: string;
  text: string;
  images?: string[];
  verified?: boolean;
  helpfulCount?: number;
  helpfulByCurrentUser?: boolean;
};

type SubmitPayload = {
  rating: number;
  text: string;
  images: File[];
  video?: File | null;
};

const maxReviewChars = 150;

const formatFileSize = (bytes: number) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${bytes}B`;
};

const trimText = (text: string, max = 120) =>
  text && text.length > max ? `${text.slice(0, max).trim()}...` : text;

const normalizeRating = (value: number) => {
  const rating = Math.trunc(Number(value || 0));
  if (Number.isNaN(rating)) return 0;
  return Math.max(0, Math.min(5, rating));
};

const formatReviewDateTime = (value: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Generates avatar background color based on name initials
const getAvatarColor = (name: string) => {
  const colors = [
    "bg-gradient-to-br from-indigo-500 to-purple-600",
    "bg-gradient-to-br from-teal-400 to-emerald-600",
    "bg-gradient-to-br from-amber-400 to-orange-500",
    "bg-gradient-to-br from-rose-400 to-pink-600",
    "bg-gradient-to-br from-blue-500 to-cyan-600",
  ];
  let charCodeSum = 0;
  for (let i = 0; i < name.length; i++) {
    charCodeSum += name.charCodeAt(i);
  }
  return colors[charCodeSum % colors.length];
};

function RatingStars({
  rating,
  className = "",
  starClassName = "",
}: {
  rating: number;
  className?: string;
  starClassName?: string;
}) {
  const safeRating = normalizeRating(rating);

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star}>
          {star <= safeRating ? (
            <FaStar className={`text-amber-400 drop-shadow-[0_2px_4px_rgba(245,158,11,0.3)] ${starClassName}`} />
          ) : (
            <FaRegStar className={`text-slate-300 ${starClassName}`} />
          )}
        </span>
      ))}
    </div>
  );
}

export default function Reviews({
  title = "Customer Feedback",
  reviews = [],
  onSubmit,
  onHelpful,
}: {
  title?: string;
  reviews: Review[];
  onSubmit: (payload: SubmitPayload) => Promise<{ ok: boolean; message?: string }>;
  onHelpful?: (review: Review) => Promise<{ ok: boolean; helpful: boolean; helpfulCount: number; message?: string }>;
}) {
  const media = useMemo(
    () =>
      reviews.flatMap((review, reviewIndex) =>
        (review.images || []).map((src, mediaIndex) => ({
          src,
          review,
          idx: `${reviewIndex}-${mediaIndex}`,
        }))
      ),
    [reviews]
  );

  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<"recent" | "high" | "low">("recent");
  const [formOpen, setFormOpen] = useState(false);
  const [formRating, setFormRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [formText, setFormText] = useState("");
  const [imgFiles, setImgFiles] = useState<File[]>([]);
  const [vidFile, setVidFile] = useState<File | null>(null);
  const [formMsg, setFormMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [helpfulState, setHelpfulState] = useState<Record<string, { helpful: boolean; count: number }>>({});

  const canWrite = useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined") return () => {};
      const handler = () => onStoreChange();
      window.addEventListener("storage", handler);
      window.addEventListener("auth:updated", handler as EventListener);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener("auth:updated", handler as EventListener);
      };
    },
    () => (typeof window !== "undefined" ? !!localStorage.getItem("user_token") : true), // Defaulting true for preview
    () => false
  );

  const isMobile = useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined") return () => {};
      const mq = window.matchMedia("(max-width: 767px)");
      const handler = () => onStoreChange();
      if (mq.addEventListener) mq.addEventListener("change", handler);
      else mq.addListener(handler);
      return () => {
        if (mq.removeEventListener) mq.removeEventListener("change", handler);
        else mq.removeListener(handler);
      };
    },
    () => (typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false),
    () => false
  );

  useEffect(() => {
    if (!formOpen && openIdx === null) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFormOpen(false);
        setOpenIdx(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [formOpen, openIdx]);

  const baseLimit = isMobile ? 6 : 9;
  const limit = baseLimit * page;

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    if (sortBy === "high") copy.sort((a, b) => b.rating - a.rating);
    else if (sortBy === "low") copy.sort((a, b) => a.rating - b.rating);
    else copy.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return copy;
  }, [reviews, sortBy]);

  const visibleReviews = sortedReviews.slice(0, limit);

  const avgRatingNumber = reviews.length
    ? (
        reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
        reviews.length
      ).toFixed(1)
    : "0.0";

  const go = (dir: 1 | -1) => {
    if (openIdx === null || media.length === 0) return;
    setOpenIdx((openIdx + dir + media.length) % media.length);
  };

  const getReviewKey = (review: Review, index: number) => review.id || `${review.user}-${review.date}-${index}`;

  const toggleLike = async (review: Review, index: number) => {
    const key = getReviewKey(review, index);
    const current = helpfulState[key] || {
      helpful: Boolean(review.helpfulByCurrentUser),
      count: Number(review.helpfulCount || 0),
    };
    const optimistic = {
      helpful: !current.helpful,
      count: Math.max(0, current.count + (current.helpful ? -1 : 1)),
    };

    setHelpfulState((prev) => ({ ...prev, [key]: optimistic }));

    if (!onHelpful) return;

    const result = await onHelpful(review);
    if (!result.ok) {
      setHelpfulState((prev) => ({ ...prev, [key]: current }));
      return;
    }

    setHelpfulState((prev) => ({
      ...prev,
      [key]: { helpful: result.helpful, count: result.helpfulCount },
    }));
  };

  return (
    <section className="mx-auto w-full max-w-[1280px] px-0 py-8 font-sans antialiased">
      {/* SECTION HEADER */}
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1a1c18] sm:text-3xl">
            {title}
          </h2>
        </div>

        {/* TOP OVERVIEW CARD */}
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#00370c]/10 bg-[#F6FAF4] p-3.5 sm:p-4">
          <div className="flex items-center gap-3 border-r border-[#00370c]/10 pr-4">
            <span className="text-3xl font-black text-[#1a1c18]">{avgRatingNumber}</span>
            <div>
              <RatingStars rating={Number(avgRatingNumber)} starClassName="text-sm" />
              <p className="mt-0.5 text-xs font-semibold text-[#717a6e]">
                {reviews.length} Verified Reviews
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canWrite && (
              <button
                type="button"
                onClick={() => {
                  setFormMsg("");
                  setFormOpen(true);
                }}
                className="group relative inline-flex items-center justify-center overflow-hidden rounded-full bg-[#00370c] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-300 hover:bg-[#0c5019] hover:shadow-[0_8px_20px_rgba(12,80,25,0.2)] active:scale-95"
              >
                <span>Write a Review</span>
              </button>
            )}

            {/* SORT DROPDOWN */}
            <div className="relative flex items-center">
              <FaSlidersH className="pointer-events-none absolute left-3 text-[#717a6e]" size={12} />
              <select
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value as "recent" | "high" | "low");
                  setPage(1);
                }}
                className="cursor-pointer appearance-none rounded-full border border-[#c0c9bb] bg-white py-2 pl-8 pr-8 text-xs font-semibold text-[#41493e] shadow-xs transition hover:border-[#00370c]/30 focus:outline-none focus:ring-2 focus:ring-[#00370c]/20"
              >
                <option value="recent">Most Recent</option>
                <option value="high">Highest Rating</option>
                <option value="low">Lowest Rating</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* MEDIA GALLERY REEL */}
      {media.length > 0 && (
        <div className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Customer Photos ({media.length})
            </span>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
            {media.map((item, index) => (
              <button
                key={item.idx}
                type="button"
                onClick={() => setOpenIdx(index)}
                className="group relative h-20 w-20 flex-shrink-0 cursor-pointer overflow-hidden rounded-xl border border-[#00370c]/10 bg-[#F6FAF4] shadow-sm transition-all hover:scale-105 hover:shadow-md hover:ring-2 hover:ring-[#0c5019] sm:h-24 sm:w-24"
              >
                <img
                  src={item.src}
                  alt="Customer review media"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-[#00370c]/40 opacity-0 backdrop-blur-[2px] transition-opacity group-hover:opacity-100">
                  <FaEye className="text-white drop-shadow" size={16} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* REVIEWS GRID */}
      {visibleReviews.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleReviews.map((review, index) => {
            const hasImage = !!review.images?.length;
            const firstImage = review.images?.[0];
            const initial = review.user ? review.user.charAt(0).toUpperCase() : "U";
            const reviewKey = getReviewKey(review, index);
            const helpful = helpfulState[reviewKey]?.helpful ?? Boolean(review.helpfulByCurrentUser);
            const helpfulCount = helpfulState[reviewKey]?.count ?? Number(review.helpfulCount || 0);

            return (
              <div
                key={index}
                className="group relative flex flex-col justify-between rounded-[20px] border border-[#00370c]/10 bg-[#fafaf2] p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#00370c]/20 hover:shadow-md"
              >
                <div>
                  {/* Stars */}
                  <div className="mb-4">
                    <RatingStars rating={review.rating} starClassName="text-sm" />
                  </div>

                  {/* Review Text & Media */}
                  <div>
                    {hasImage && firstImage ? (
                      <div className="grid grid-cols-[80px_minmax(0,1fr)] gap-3.5">
                        <button
                          type="button"
                          onClick={() => {
                            const flatIdx = media.findIndex(
                              (item) => item.review === review && item.src === firstImage
                            );
                            if (flatIdx >= 0) setOpenIdx(flatIdx);
                          }}
                          className="group/img relative h-20 w-20 overflow-hidden rounded-xl border border-[#00370c]/10 bg-[#F6FAF4] transition-transform hover:scale-105"
                        >
                          <img
                            src={firstImage}
                            alt="review thumbnail"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-[#00370c]/20 opacity-0 group-hover/img:opacity-100">
                            <FaEye className="text-white" size={14} />
                          </div>
                        </button>

                        <p className="line-clamp-3 text-sm leading-relaxed text-[#1a1c18]">
                          {trimText(review.text || "", 110)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed text-[#1a1c18] flex-grow">
                        {trimText(review.text || "", 150)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-5 flex items-center justify-between border-t border-[#00370c]/5 pt-4">
                  {/* Reviewer name + verified */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold text-xs text-white shadow-sm ${getAvatarColor(
                        review.user
                      )}`}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-black uppercase tracking-[0.1em] text-[#1a1c18] truncate">
                        — {review.user}
                      </p>
                      <p className="text-[10px] font-medium text-[#717a6e]">
                        Verified Buyer
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void toggleLike(review, index)}
                    className={`flex items-center gap-1.5 text-xs font-semibold transition shrink-0 ${
                      helpful
                        ? "text-[#0c5019]"
                        : "text-[#717a6e] hover:text-[#00370c]"
                    }`}
                  >
                    {helpful ? (
                      <FaThumbsUp size={12} className="animate-bounce" />
                    ) : (
                      <FaRegThumbsUp size={12} />
                    )}
                    <span>{helpfulCount > 0 ? `Helpful (${helpfulCount})` : "Helpful"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#c0c9bb] bg-[#F6FAF4]/50 p-12 text-center">
          <p className="text-sm font-semibold text-[#717a6e]">
            No reviews match your filter yet. Be the first to leave one!
          </p>
        </div>
      )}

      {/* SHOW MORE BUTTON */}
      {sortedReviews.length > visibleReviews.length && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setPage((prev) => prev + 1)}
            className="inline-flex items-center gap-2 rounded-full border border-[#00370c]/20 bg-transparent text-[#00370c] px-8 py-3 text-sm font-semibold shadow-xs transition hover:bg-[#F6FAF4] active:scale-95"
          >
            <span>Read All Reviews</span>
          </button>
        </div>
      )}

      {/* LIGHTBOX MEDIA MODAL */}
      {openIdx !== null && media[openIdx] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white p-0 animate-in fade-in duration-200 md:p-4"
          onClick={() => setOpenIdx(null)}
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenIdx(null);
            }}
            className="fixed right-4 top-4 z-[70] flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-lg transition hover:bg-slate-50 sm:right-6 sm:top-6"
          >
            <IoIosClose size={28} />
          </button>

          {/* Navigation Arrows */}
          {media.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="fixed left-3 top-1/2 z-[70] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-lg transition hover:bg-slate-50 active:scale-95 sm:left-6"
              >
                <IoChevronBack size={20} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="fixed right-3 top-1/2 z-[70] flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-lg transition hover:bg-slate-50 active:scale-95 sm:right-6"
              >
                <IoChevronForward size={20} />
              </button>
            </>
          )}

          {/* Modal Card Content */}
          <div
            className="grid h-full w-full overflow-hidden bg-white md:max-h-[90vh] md:max-w-4xl md:rounded-2xl md:shadow-2xl md:grid-cols-[1.2fr_0.8fr]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex min-h-[52vh] items-center justify-center bg-white p-4 pt-16 md:max-h-[80vh] md:pt-4">
              <img
                src={media[openIdx].src}
                alt="review lightbox media"
                className="max-h-[56vh] w-full object-contain md:max-h-full"
              />
            </div>

            <div className="flex flex-col justify-between border-t border-slate-100 p-6 md:border-l md:border-t-0">
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full font-bold text-white ${getAvatarColor(
                      media[openIdx].review.user
                    )}`}
                  >
                    {media[openIdx].review.user.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {media[openIdx].review.user}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {formatReviewDateTime(media[openIdx].review.date)}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <RatingStars rating={media[openIdx].review.rating} starClassName="text-sm" />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {media[openIdx].review.text}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <FaCheckCircle size={12} /> Verified Purchase
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WRITE A REVIEW MODAL */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => !submitting && setFormOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-lg font-black text-slate-900">Write a Review</h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={submitting}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <IoIosClose size={24} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="space-y-5">
                {/* Rating Input */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Overall Rating <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => {
                          setFormRating(star);
                          setFormMsg("");
                        }}
                        className="p-1 text-2xl transition-transform hover:scale-125 active:scale-95"
                      >
                        {star <= (hoverRating || formRating) ? (
                          <FaStar className="text-amber-400 drop-shadow-[0_2px_4px_rgba(245,158,11,0.3)]" />
                        ) : (
                          <FaRegStar className="text-slate-300" />
                        )}
                      </button>
                    ))}
                    {formRating > 0 && (
                      <span className="ml-2 text-xs font-bold text-slate-700">
                        {formRating}/5 Stars
                      </span>
                    )}
                  </div>
                </div>

                {/* Review Text */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Your Review <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {formText.length}/{maxReviewChars}
                    </span>
                  </div>
                  <textarea
                    value={formText}
                    maxLength={maxReviewChars}
                    onChange={(e) => setFormText(e.target.value)}
                    placeholder="What did you like or dislike about the product?"
                    className="h-28 w-full resize-none rounded-xl border border-slate-200 p-3 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                {/* File Uploads (Images) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Add Photos (Max 2, optional)
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-indigo-500 hover:bg-indigo-50/30">
                    <FaCamera className="text-slate-400" size={16} />
                    <span>{imgFiles.length > 0 ? `${imgFiles.length} photo(s) selected` : "Upload photos"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) =>
                        setImgFiles(Array.from(e.target.files || []).slice(0, 2))
                      }
                    />
                  </label>
                  {imgFiles.length > 0 ? (
                    <div className="mt-2 grid gap-1 rounded-xl border border-slate-200 bg-white p-2">
                      {imgFiles.map((file) => (
                        <p key={`${file.name}-${file.size}`} className="flex justify-between gap-3 text-[11px] font-semibold text-slate-500">
                          <span className="min-w-0 truncate">{file.name}</span>
                          <span className="shrink-0">{formatFileSize(file.size)}</span>
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* File Upload (Video) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Add Video (Optional)
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-indigo-500 hover:bg-indigo-50/30">
                    <FaVideo className="text-slate-400" size={16} />
                    <span>{vidFile ? vidFile.name : "Upload video clip"}</span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => setVidFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {vidFile ? (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-white p-2 text-[11px] font-semibold text-slate-500">
                      {formatFileSize(vidFile.size)}
                    </p>
                  ) : null}
                </div>

                {/* Error Message */}
                {formMsg && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-bold text-rose-600">
                    {formMsg}
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={submitting}
                className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  if (!formRating || !formText.trim()) {
                    setFormMsg("Please select a rating and write a review.");
                    return;
                  }

                  setSubmitting(true);
                  const res = await onSubmit({
                    rating: normalizeRating(formRating),
                    text: formText.trim(),
                    images: imgFiles,
                    video: vidFile,
                  });
                  setSubmitting(false);

                  if (!res.ok) {
                    setFormMsg(res.message || "Failed to submit review.");
                    return;
                  }

                  setFormOpen(false);
                  setFormRating(0);
                  setFormText("");
                  setImgFiles([]);
                  setVidFile(null);
                }}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white shadow transition hover:bg-indigo-600 active:scale-95 disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
