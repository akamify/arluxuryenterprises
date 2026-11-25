export type RawReel = {
  id?: string | number;
  _id?: string | number;
  reel_id?: string | number;
  instagramMediaId?: string | number;
  title?: string;
  caption?: string;
  description?: string;
  text?: string;
  videoUrl?: string;
  video_url?: string;
  mediaUrl?: string;
  media_url?: string;
  thumbnailUrl?: string;
  thumbnail_url?: string;
  coverUrl?: string;
  cover_url?: string;
  permalink?: string;
  timestamp?: string;
  date?: string;
  createdAt?: string;
  username?: string;
  designation?: string;
  name?: string;
};

export type Reel = {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  permalink?: string;
  date: string;
  username?: string;
  designation?: string;
};
