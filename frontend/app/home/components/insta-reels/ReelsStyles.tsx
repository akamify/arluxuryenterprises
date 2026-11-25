export default function ReelsStyles() {
  return (
    <style jsx global>{`
      .reels-marquee-wrap {
        width: 100%;
        overflow: hidden;
        padding: 8px 0;
      }

      .reels-marquee-track {
        display: flex;
        width: max-content;
        gap: 20px;
        animation: reels-marquee-left 60s linear infinite;
        will-change: transform;
      }

      .reels-marquee-wrap:hover .reels-marquee-track {
        animation-play-state: paused;
      }

      .reel-card {
        position: relative;
        width: 240px;
        aspect-ratio: 9 / 16;
        overflow: hidden;
        border-radius: 16px;
        background: #f1f5f9;
        border: 1px solid rgba(0, 0, 0, 0.06);
        flex-shrink: 0;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
        transition: transform 300ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 300ms cubic-bezier(0.4, 0, 0.2, 1);
      }

      .reel-card:not(.reel-card-skeleton):hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
      }

      .reel-card-skeleton {
        cursor: default;
        background: linear-gradient(180deg, rgba(0, 0, 0, 0.03), rgba(0, 0, 0, 0.2));
        box-shadow: none;
        transition: none;
      }

      .reel-card-gradient {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.5) 70%, rgba(0, 0, 0, 0.85) 100%);
        pointer-events: none;
      }

      .reel-title-clamp,
      .reel-desc-clamp,
      .modal-desc-clamp {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .reel-title-clamp { -webkit-line-clamp: 1; }
      .reel-desc-clamp { -webkit-line-clamp: 3; }
      .modal-desc-clamp { -webkit-line-clamp: 6; }
      .reel-modal-root { overflow-y: auto; overscroll-behavior: contain; }
      .reel-modal-video-shell { position: relative; width: 100%; background: #000; }
      .reel-modal-info { flex: 1; }

      .reel-modal-close,
      .reel-modal-nav {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 9999px;
        border: 1px solid rgba(0, 0, 0, 0.08);
        background: rgba(255, 255, 255, 0.9);
        color: #111;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
        backdrop-filter: blur(10px);
        cursor: pointer;
        transition: all 200ms ease;
      }

      .reel-modal-close:hover,
      .reel-modal-nav:hover {
        background: #ffffff;
        transform: scale(1.05);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
      }

      .reel-modal-close {
        position: fixed;
        top: max(20px, env(safe-area-inset-top));
        right: 20px;
        z-index: 70;
        width: 44px;
        height: 44px;
      }

      .reel-modal-nav {
        position: fixed;
        z-index: 65;
        width: 44px;
        height: 44px;
        top: 50%;
        transform: translateY(-50%);
      }

      .reel-modal-nav-left { left: 20px; }
      .reel-modal-nav-right { right: 20px; }

      .reel-video-top-fade,
      .reel-video-bottom-fade {
        position: absolute;
        inset-inline: 0;
        pointer-events: none;
      }

      .reel-video-top-fade {
        top: 0;
        height: 80px;
        background: linear-gradient(180deg, rgba(0, 0, 0, 0.4), transparent);
      }

      .reel-video-bottom-fade {
        bottom: 0;
        height: 100px;
        background: linear-gradient(0deg, rgba(0, 0, 0, 0.5), transparent);
      }

      @keyframes reels-marquee-left {
        from { transform: translateX(0); }
        to { transform: translateX(-50%); }
      }

      @media (min-width: 768px) {
        .reel-modal-content {
          display: grid;
          grid-template-columns: 340px 1fr;
          max-height: 85vh;
        }
        .reel-modal-video-shell { height: 100%; }
      }

      @media (max-width: 767px) {
        .reels-marquee-track {
          gap: 16px;
          animation-duration: 45s;
        }
        .reel-card { width: 190px; }
        .reel-modal-nav { display: none; }
      }

      @media (prefers-reduced-motion: reduce) {
        .reels-marquee-track {
          animation: none;
          width: auto;
          overflow-x: auto;
        }
      }
    `}</style>
  );
}
