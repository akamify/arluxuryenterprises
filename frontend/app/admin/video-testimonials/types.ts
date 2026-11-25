export type VideoTestimonial = {
  _id: string;
  name?: string;
  designation?: string;
  description?: string;
  videoUrl?: string;
  videoPublicId?: string;
  thumbnailUrl?: string;
};

export type TestimonialForm = {
  name: string;
  designation: string;
  description: string;
  videoUrl: string;
  videoPublicId: string;
  thumbnailUrl: string;
  videoFile: File | null;
};
