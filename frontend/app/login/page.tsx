"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  User,
} from "lucide-react";

import { getUserToken, setUserAuth } from "../utils/auth";

type Step = "email" | "otp";

const authBase = "/api/auth";

const googleClientId =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

const GOOGLE_SCRIPT_SRC =
  "https://accounts.google.com/gsi/client";

type GoogleCredentialResponse = {
  credential?: string;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (
              response: GoogleCredentialResponse
            ) => void;
          }) => void;

          renderButton: (
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?:
                | "outline"
                | "filled_blue"
                | "filled_black";
              size?: "large" | "medium" | "small";
              shape?:
                | "rectangular"
                | "pill"
                | "circle"
                | "square";
              text?:
                | "signin_with"
                | "signup_with"
                | "continue_with"
                | "signin";
              logo_alignment?: "left" | "center";
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

function getErrorMessage(
  error: unknown,
  fallback: string
) {
  if (
    error instanceof Error &&
    error.message
  ) {
    return error.message;
  }

  return fallback;
}

function isSafeNextPath(
  value: string | null
): value is string {
  if (!value) return false;
  if (!value.startsWith("/")) return false;
  if (value.startsWith("//")) return false;

  return true;
}

export default function LoginPage() {
  const router = useRouter();

  /*
   * IMPORTANT:
   *
   * Wrapper aur actual Google target separate hain.
   *
   * Wrapper width measure hoti hai.
   * Google target ke andar Google iframe inject karta hai.
   */
  const googleButtonWrapperRef =
    useRef<HTMLDivElement | null>(null);

  const googleButtonRef =
    useRef<HTMLDivElement | null>(null);

  const nextPathRef =
    useRef("/profile");

  const [step, setStep] =
    useState<Step>("email");

  const [email, setEmail] =
    useState("");

  const [otp, setOtp] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [info, setInfo] =
    useState("");

  const [cooldown, setCooldown] =
    useState(0);

  const [nextPath, setNextPath] =
    useState("/profile");

  const [googleReady, setGoogleReady] =
    useState(false);

  /*
   * ------------------------------------------------------------
   * Keep latest redirect path in ref
   * ------------------------------------------------------------
   */

  useEffect(() => {
    nextPathRef.current = nextPath;
  }, [nextPath]);

  /*
   * ------------------------------------------------------------
   * OTP resend countdown
   * ------------------------------------------------------------
   */

  useEffect(() => {
    if (!cooldown) return;

    const id = window.setInterval(() => {
      setCooldown((value) =>
        value > 0 ? value - 1 : 0
      );
    }, 1000);

    return () => {
      window.clearInterval(id);
    };
  }, [cooldown]);

  /*
   * ------------------------------------------------------------
   * Read ?next=
   * ------------------------------------------------------------
   */

  useEffect(() => {
    if (
      typeof window === "undefined"
    ) {
      return;
    }

    const params =
      new URLSearchParams(
        window.location.search
      );

    const next =
      params.get("next");

    if (isSafeNextPath(next)) {
      setNextPath(next);

      nextPathRef.current =
        next;
    }
  }, []);

  /*
   * ------------------------------------------------------------
   * Already logged in
   * ------------------------------------------------------------
   */

  useEffect(() => {
    const token =
      getUserToken();

    if (token) {
      router.replace(
        "/profile"
      );
    }
  }, [router]);

  /*
   * ------------------------------------------------------------
   * Complete login
   * ------------------------------------------------------------
   */

  const completeLogin =
    useCallback(
      (
        token: string,
        fallbackEmail: string
      ) => {
        setUserAuth(
          token || "",
          fallbackEmail || ""
        );

        window.dispatchEvent(
          new Event(
            "auth:changed"
          )
        );

        window.dispatchEvent(
          new Event(
            "auth:updated"
          )
        );

        setInfo(
          "Login successful. Redirecting..."
        );

        router.replace(
          nextPathRef.current ||
            "/profile"
        );
      },
      [router]
    );

  /*
   * ------------------------------------------------------------
   * Verify Google token with backend
   * ------------------------------------------------------------
   */

  const verifyGoogleCredential =
    useCallback(
      async (
        credential: string
      ) => {
        setError("");
        setInfo("");
        setLoading(true);

        try {
          const response =
            await fetch(
              `${authBase}/user/google`,
              {
                method: "POST",

                headers: {
                  "Content-Type":
                    "application/json",
                },

                body: JSON.stringify({
                  credential,
                }),
              }
            );

          const data =
            await response.json();

          if (
            !response.ok ||
            !data.status
          ) {
            throw new Error(
              data.message ||
                "Google login failed."
            );
          }

          completeLogin(
            data.token || "",
            data.email || ""
          );
        } catch (err) {
          setError(
            getErrorMessage(
              err,
              "Google login failed."
            )
          );
        } finally {
          setLoading(false);
        }
      },
      [completeLogin]
    );

  /*
   * ============================================================
   * GOOGLE SIGN IN
   * ============================================================
   *
   * FIXES:
   *
   * 1. First page load par text missing issue
   * 2. Mobile right side overflow
   * 3. Google iframe width mismatch
   * 4. Initial 0/small width measurement
   * 5. Orientation change
   * 6. Responsive resize
   * 7. Existing Google script case
   * 8. Next.js dev StrictMode case
   *
   * IMPORTANT:
   *
   * Google button target ki width measure nahi karte.
   * Stable parent wrapper ki width measure karte hain.
   *
   * Actual button two requestAnimationFrame ke baad render hota hai.
   */

  useEffect(() => {
    if (
      !googleClientId ||
      typeof window ===
        "undefined"
    ) {
      return;
    }

    let destroyed = false;

    let initialized = false;

    let resizeObserver:
      | ResizeObserver
      | null = null;

    let resizeFrame = 0;

    let firstFrame = 0;
    let secondFrame = 0;

    let retryTimer:
      | ReturnType<
          typeof setTimeout
        >
      | null = null;

    let readyTimer:
      | ReturnType<
          typeof setTimeout
        >
      | null = null;

    let googlePoll:
      | ReturnType<
          typeof setInterval
        >
      | null = null;

    let pollTimeout:
      | ReturnType<
          typeof setTimeout
        >
      | null = null;

    let lastRenderedWidth = 0;

    /*
     * ----------------------------------------------------------
     * Render actual Google button
     * ----------------------------------------------------------
     */

    const renderGoogleButton =
      () => {
        if (destroyed) {
          return;
        }

        const wrapper =
          googleButtonWrapperRef.current;

        const target =
          googleButtonRef.current;

        const googleId =
          window.google?.accounts
            ?.id;

        if (
          !wrapper ||
          !target ||
          !googleId
        ) {
          return;
        }

        /*
         * Measure stable OUTER wrapper.
         *
         * Do NOT measure Google target.
         */
        const rect =
          wrapper.getBoundingClientRect();

        const availableWidth =
          Math.floor(
            rect.width
          );

        /*
         * Page layout first render par
         * kabhi width zero/small aa sakti hai.
         *
         * Us condition me Google button
         * immediately render nahi karenge.
         */
        if (
          availableWidth <
          200
        ) {
          if (retryTimer) {
            clearTimeout(
              retryTimer
            );
          }

          retryTimer =
            setTimeout(() => {
              renderGoogleButton();
            }, 100);

          return;
        }

        /*
         * Google's standard responsive
         * button maximum 400px rakho.
         */
        const buttonWidth =
          Math.min(
            availableWidth,
            400
          );

        /*
         * Same size already rendered hai
         * to unnecessary iframe recreate
         * nahi karna.
         */
        if (
          Math.abs(
            lastRenderedWidth -
              buttonWidth
          ) < 2 &&
          target
            .childElementCount >
            0
        ) {
          return;
        }

        lastRenderedWidth =
          buttonWidth;

        /*
         * Old iframe/button clear.
         */
        target.innerHTML = "";

        /*
         * Google target exact calculated
         * width par rakho.
         */
        target.style.width =
          `${buttonWidth}px`;

        target.style.maxWidth =
          "100%";

        target.style.minWidth =
          "0";

        /*
         * Explicit `type: standard`
         * bahut important hai.
         *
         * Isse icon-only Google button
         * variation avoid hoti hai.
         */
        googleId.renderButton(
          target,
          {
            type: "standard",

            theme: "outline",

            size: "large",

            shape:
              "rectangular",

            text:
              "continue_with",

            logo_alignment:
              "left",

            width:
              buttonWidth,
          }
        );

        /*
         * Google iframe usually synchronously
         * insert karta hai.
         *
         * Small delay ke baad ready state set
         * karenge so first paint complete ho.
         */
        if (readyTimer) {
          clearTimeout(
            readyTimer
          );
        }

        readyTimer =
          setTimeout(() => {
            if (destroyed) {
              return;
            }

            const currentTarget =
              googleButtonRef.current;

            if (
              currentTarget &&
              currentTarget
                .childElementCount >
                0
            ) {
              setGoogleReady(
                true
              );
            } else {
              /*
               * Extremely slow case:
               * retry render.
               */
              lastRenderedWidth =
                0;

              renderGoogleButton();
            }
          }, 30);
      };

    /*
     * ----------------------------------------------------------
     * Safe resize scheduling
     * ----------------------------------------------------------
     */

    const scheduleRender =
      () => {
        if (destroyed) {
          return;
        }

        window.cancelAnimationFrame(
          resizeFrame
        );

        resizeFrame =
          window.requestAnimationFrame(
            () => {
              renderGoogleButton();
            }
          );
      };

    /*
     * ----------------------------------------------------------
     * Setup responsive observer
     * ----------------------------------------------------------
     */

    const setupResponsiveButton =
      () => {
        if (destroyed) {
          return;
        }

        const wrapper =
          googleButtonWrapperRef.current;

        if (!wrapper) {
          retryTimer =
            setTimeout(() => {
              setupResponsiveButton();
            }, 50);

          return;
        }

        resizeObserver?.disconnect();

        /*
         * IMPORTANT:
         *
         * Observe WRAPPER.
         *
         * Google target ko observe karne par
         * iframe inject hone ke baad observer
         * unnecessary/racy re-render kar sakta hai.
         */
        resizeObserver =
          new ResizeObserver(
            () => {
              scheduleRender();
            }
          );

        resizeObserver.observe(
          wrapper
        );

        /*
         * TWO frames wait.
         *
         * Frame 1:
         * React/browser layout.
         *
         * Frame 2:
         * final responsive width.
         */
        firstFrame =
          window.requestAnimationFrame(
            () => {
              secondFrame =
                window.requestAnimationFrame(
                  () => {
                    renderGoogleButton();
                  }
                );
            }
          );

        /*
         * Additional fallback for
         * slower mobile browsers.
         */
        retryTimer =
          setTimeout(() => {
            renderGoogleButton();
          }, 180);
      };

    /*
     * ----------------------------------------------------------
     * Initialize Google Identity Services
     * ----------------------------------------------------------
     */

    const initializeGoogle =
      () => {
        if (
          destroyed ||
          initialized
        ) {
          return;
        }

        const googleId =
          window.google?.accounts
            ?.id;

        if (!googleId) {
          return;
        }

        initialized = true;

        googleId.initialize({
          client_id:
            googleClientId,

          callback: (
            response:
              GoogleCredentialResponse
          ) => {
            if (
              response.credential
            ) {
              void verifyGoogleCredential(
                response.credential
              );
            } else {
              setError(
                "Google login failed."
              );
            }
          },
        });

        /*
         * IMPORTANT:
         *
         * googleReady true yaha nahi.
         *
         * Actual button successfully
         * render hone ke baad true hoga.
         */
        setupResponsiveButton();
      };

    /*
     * ----------------------------------------------------------
     * Try immediately
     * ----------------------------------------------------------
     */

    if (
      window.google?.accounts
        ?.id
    ) {
      initializeGoogle();
    } else {
      /*
       * Find existing script.
       */
      let script =
        document.querySelector<HTMLScriptElement>(
          `script[src="${GOOGLE_SCRIPT_SRC}"]`
        );

      /*
       * Script doesn't exist:
       * create once.
       */
      if (!script) {
        script =
          document.createElement(
            "script"
          );

        script.src =
          GOOGLE_SCRIPT_SRC;

        script.async = true;
        script.defer = true;

        document.head.appendChild(
          script
        );
      }

      /*
       * Handle script load.
       */
      const handleScriptLoad =
        () => {
          initializeGoogle();
        };

      const handleScriptError =
        () => {
          if (destroyed) {
            return;
          }

          setGoogleReady(
            false
          );

          setError(
            "Google login script failed to load."
          );
        };

      script.addEventListener(
        "load",
        handleScriptLoad
      );

      script.addEventListener(
        "error",
        handleScriptError
      );

      /*
       * Important fallback:
       *
       * Existing script ka `load` event
       * already fire ho chuka ho sakta hai,
       * but window.google next microtask/frame
       * me available ho.
       */
      googlePoll =
        setInterval(() => {
          if (
            window.google
              ?.accounts?.id
          ) {
            if (googlePoll) {
              clearInterval(
                googlePoll
              );

              googlePoll =
                null;
            }

            initializeGoogle();
          }
        }, 50);

      /*
       * Stop polling after 5 sec.
       */
      pollTimeout =
        setTimeout(() => {
          if (googlePoll) {
            clearInterval(
              googlePoll
            );

            googlePoll =
              null;
          }
        }, 5000);

      /*
       * Save cleanup listeners through
       * custom cleanup below.
       */
      const originalCleanup =
        () => {
          script?.removeEventListener(
            "load",
            handleScriptLoad
          );

          script?.removeEventListener(
            "error",
            handleScriptError
          );
        };

      /*
       * Cleanup
       */
      return () => {
        destroyed = true;

        originalCleanup();

        setGoogleReady(
          false
        );

        if (retryTimer) {
          clearTimeout(
            retryTimer
          );
        }

        if (readyTimer) {
          clearTimeout(
            readyTimer
          );
        }

        if (googlePoll) {
          clearInterval(
            googlePoll
          );
        }

        if (pollTimeout) {
          clearTimeout(
            pollTimeout
          );
        }

        window.cancelAnimationFrame(
          resizeFrame
        );

        window.cancelAnimationFrame(
          firstFrame
        );

        window.cancelAnimationFrame(
          secondFrame
        );

        resizeObserver?.disconnect();
      };
    }

    /*
     * Cleanup when Google was already loaded.
     */
    return () => {
      destroyed = true;

      setGoogleReady(false);

      if (retryTimer) {
        clearTimeout(
          retryTimer
        );
      }

      if (readyTimer) {
        clearTimeout(
          readyTimer
        );
      }

      if (googlePoll) {
        clearInterval(
          googlePoll
        );
      }

      if (pollTimeout) {
        clearTimeout(
          pollTimeout
        );
      }

      window.cancelAnimationFrame(
        resizeFrame
      );

      window.cancelAnimationFrame(
        firstFrame
      );

      window.cancelAnimationFrame(
        secondFrame
      );

      resizeObserver?.disconnect();
    };
  }, [verifyGoogleCredential]);

  /*
   * ============================================================
   * SEND OTP
   * ============================================================
   */

  const sendOtp =
    async () => {
      setError("");
      setInfo("");

      const emailVal =
        email
          .trim()
          .toLowerCase();

      if (!emailVal) {
        setError(
          "Please enter your email address."
        );

        return;
      }

      setLoading(true);

      try {
        const response =
          await fetch(
            `${authBase}/user/send-otp`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify({
                email:
                  emailVal,
              }),
            }
          );

        const data =
          await response.json();

        if (
          !response.ok ||
          !data.status
        ) {
          throw new Error(
            data.message ||
              "Could not send OTP."
          );
        }

        setEmail(emailVal);

        setInfo(
          "OTP sent successfully. Please check your email inbox."
        );

        setStep("otp");

        setCooldown(30);
      } catch (err) {
        setError(
          getErrorMessage(
            err,
            "Could not send OTP."
          )
        );
      } finally {
        setLoading(false);
      }
    };

  /*
   * ============================================================
   * VERIFY OTP
   * ============================================================
   */

  const verifyOtp =
    async () => {
      setError("");
      setInfo("");

      const emailVal =
        email
          .trim()
          .toLowerCase();

      const otpVal =
        otp.trim();

      if (!emailVal) {
        setError(
          "Please enter your email address."
        );

        return;
      }

      if (
        otpVal.length !== 4
      ) {
        setError(
          "Please enter the 4-digit OTP sent to your email."
        );

        return;
      }

      setLoading(true);

      try {
        const response =
          await fetch(
            `${authBase}/user/verify-otp`,
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify({
                email:
                  emailVal,

                otp:
                  otpVal,
              }),
            }
          );

        const data =
          await response.json();

        if (
          !response.ok ||
          !data.status
        ) {
          throw new Error(
            data.message ||
              "OTP verification failed."
          );
        }

        completeLogin(
          data.token || "",
          data.email ||
            emailVal
        );
      } catch (err) {
        setError(
          getErrorMessage(
            err,
            "OTP verification failed."
          )
        );
      } finally {
        setLoading(false);
      }
    };

  /*
   * ============================================================
   * FORM SUBMIT
   * ============================================================
   */

  const onSubmit = (
    event:
      FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (loading) {
      return;
    }

    if (
      step === "email"
    ) {
      void sendOtp();

      return;
    }

    void verifyOtp();
  };

  /*
   * ============================================================
   * CHANGE EMAIL
   * ============================================================
   */

  const changeEmail =
    () => {
      setStep("email");

      setOtp("");

      setError("");
      setInfo("");

      setCooldown(0);
    };

  /*
   * ============================================================
   * UI
   * ============================================================
   */

  return (
    <main
      className="
        flex
        min-h-screen
        w-full
        min-w-0
        items-center
        justify-center
        overflow-x-hidden
        bg-gradient-to-b
        from-white
        via-slate-50/50
        to-white
        px-2
        py-6
        font-sans
        text-slate-900
        sm:px-6
        lg:px-8
      "
    >
      <div
        className="
          mx-auto
          grid
          w-full
          min-w-0
          max-w-5xl
          items-center
          gap-12
          lg:grid-cols-2
        "
      >
        {/* =====================================================
            LEFT SIDE
        ====================================================== */}

        <section
          className="
            hidden
            min-w-0
            flex-col
            justify-between
            space-y-8
            pr-4
            lg:flex
          "
        >
          <div className="space-y-4">
            <span
              className="
                inline-flex
                items-center
                gap-1.5
                rounded-full
                border
                border-teal-100/60
                bg-teal-50
                px-3.5
                py-1
                text-xs
                font-bold
                text-[#1d7d73]
                shadow-sm
              "
            >
              <ShieldCheck
                size={14}
              />

              Passwordless Secure
              Login
            </span>

            <h1
              className="
                text-3xl
                font-black
                tracking-tight
                text-slate-900
                sm:text-4xl
              "
            >
              Seamless access,
              lightning fast.
            </h1>

            <p
              className="
                text-sm
                font-medium
                leading-relaxed
                text-slate-600
              "
            >
              Access your orders,
              track shipments, save
              favorite products, and
              manage your profile
              securely without the
              hassle of remembering
              passwords.
            </p>
          </div>

          <div
            className="
              grid
              min-w-0
              grid-cols-3
              gap-3.5
              pt-2
            "
          >
            {/* Orders */}

            <div
              className="
                min-w-0
                rounded-2xl
                border
                border-slate-100
                bg-white/80
                p-4
                shadow-[0_4px_20px_rgba(0,0,0,0.03)]
                backdrop-blur-sm
                transition-all
                hover:border-teal-500/20
                hover:shadow-md
              "
            >
              <div
                className="
                  mb-3
                  flex
                  h-8
                  w-8
                  items-center
                  justify-center
                  rounded-xl
                  bg-teal-50
                  text-[#1d7d73]
                "
              >
                <ShoppingBag
                  size={16}
                />
              </div>

              <p
                className="
                  text-xs
                  font-bold
                  text-slate-900
                "
              >
                Orders
              </p>

              <p
                className="
                  mt-0.5
                  text-[11px]
                  font-medium
                  text-slate-500
                "
              >
                Track purchases
              </p>
            </div>

            {/* Wishlist */}

            <div
              className="
                min-w-0
                rounded-2xl
                border
                border-slate-100
                bg-white/80
                p-4
                shadow-[0_4px_20px_rgba(0,0,0,0.03)]
                backdrop-blur-sm
                transition-all
                hover:border-teal-500/20
                hover:shadow-md
              "
            >
              <div
                className="
                  mb-3
                  flex
                  h-8
                  w-8
                  items-center
                  justify-center
                  rounded-xl
                  bg-teal-50
                  text-[#1d7d73]
                "
              >
                <CheckCircle2
                  size={16}
                />
              </div>

              <p
                className="
                  text-xs
                  font-bold
                  text-slate-900
                "
              >
                Wishlist
              </p>

              <p
                className="
                  mt-0.5
                  text-[11px]
                  font-medium
                  text-slate-500
                "
              >
                Save products
              </p>
            </div>

            {/* Profile */}

            <div
              className="
                min-w-0
                rounded-2xl
                border
                border-slate-100
                bg-white/80
                p-4
                shadow-[0_4px_20px_rgba(0,0,0,0.03)]
                backdrop-blur-sm
                transition-all
                hover:border-teal-500/20
                hover:shadow-md
              "
            >
              <div
                className="
                  mb-3
                  flex
                  h-8
                  w-8
                  items-center
                  justify-center
                  rounded-xl
                  bg-teal-50
                  text-[#1d7d73]
                "
              >
                <User size={16} />
              </div>

              <p
                className="
                  text-xs
                  font-bold
                  text-slate-900
                "
              >
                Profile
              </p>

              <p
                className="
                  mt-0.5
                  text-[11px]
                  font-medium
                  text-slate-500
                "
              >
                Manage details
              </p>
            </div>
          </div>
        </section>

        {/* =====================================================
            AUTH CARD
        ====================================================== */}

        <section
          className="
            w-full
            min-w-0
            max-w-full
          "
        >
          <form
            onSubmit={onSubmit}
            className="
              w-full
              min-w-0
              max-w-full
              overflow-hidden
              rounded-[1.5rem]
              border
              border-slate-100
              bg-white
              shadow-[0_25px_60px_-15px_rgba(0,0,0,0.08)]
            "
          >
            {/* Header */}

            <div
              className="
                border-b
                border-slate-100
                bg-[#1d7d73]
                px-6
                py-8
                text-white
                sm:px-8
              "
            >
              <h2
                className="
                  text-2xl
                  font-bold
                  tracking-tight
                  text-white
                "
              >
                {step ===
                "email"
                  ? "Welcome back"
                  : "Enter verification code"}
              </h2>

              <p
                className="
                  mt-1.5
                  text-xs
                  font-medium
                  leading-relaxed
                  text-teal-100/90
                "
              >
                {step ===
                "email"
                  ? "Enter your email address to receive a secure 4-digit verification code."
                  : `We've sent a 4-digit code to ${email}. Check your inbox or spam folder.`}
              </p>
            </div>

            {/* =================================================
                FORM BODY
            ================================================== */}

            <div
              className="
                grid
                w-full
                min-w-0
                max-w-full
                gap-5
                p-5
                sm:p-8
              "
            >
              {/* Email */}

              <div
                className="
                  grid
                  w-full
                  min-w-0
                  gap-2
                "
              >
                <label
                  className="
                    text-xs
                    font-bold
                    uppercase
                    tracking-wider
                    text-slate-700
                  "
                >
                  Email Address
                </label>

                <div
                  className="
                    relative
                    w-full
                    min-w-0
                  "
                >
                  <span
                    className="
                      pointer-events-none
                      absolute
                      inset-y-0
                      left-0
                      flex
                      items-center
                      pl-3.5
                      text-slate-400
                    "
                  >
                    <Mail
                      size={16}
                    />
                  </span>

                  <input
                    type="email"
                    value={email}
                    placeholder="name@example.com"
                    autoComplete="email"
                    disabled={
                      step ===
                        "otp" ||
                      loading
                    }
                    onChange={(
                      event
                    ) => {
                      setEmail(
                        event.target
                          .value
                      );

                      setError("");
                      setInfo("");
                    }}
                    className="
                      h-12
                      w-full
                      min-w-0
                      rounded-xl
                      border
                      border-slate-200
                      bg-slate-50/50
                      pl-10
                      pr-3
                      text-sm
                      font-semibold
                      text-slate-900
                      outline-none
                      transition
                      placeholder:text-slate-400
                      hover:border-slate-300
                      focus:border-[#1d7d73]
                      focus:bg-white
                      focus:ring-4
                      focus:ring-teal-500/10
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  />
                </div>

                {step ===
                  "otp" && (
                  <button
                    type="button"
                    disabled={
                      loading
                    }
                    onClick={
                      changeEmail
                    }
                    className="
                      w-fit
                      cursor-pointer
                      pt-0.5
                      text-xs
                      font-bold
                      text-slate-500
                      transition
                      hover:text-[#1d7d73]
                      disabled:opacity-60
                    "
                  >
                    Change email
                    address
                  </button>
                )}
              </div>

              {/* OTP */}

              {step === "otp" && (
                <div
                  className="
                    grid
                    w-full
                    min-w-0
                    gap-2
                  "
                >
                  <label
                    className="
                      text-xs
                      font-bold
                      uppercase
                      tracking-wider
                      text-slate-700
                    "
                  >
                    4-Digit
                    Verification Code
                  </label>

                  <div
                    className="
                      relative
                      w-full
                      min-w-0
                    "
                  >
                    <span
                      className="
                        pointer-events-none
                        absolute
                        inset-y-0
                        left-0
                        flex
                        items-center
                        pl-3.5
                        text-slate-400
                      "
                    >
                      <Lock
                        size={16}
                      />
                    </span>

                    <input
                      value={otp}
                      placeholder="••••"
                      maxLength={4}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      disabled={
                        loading
                      }
                      onChange={(
                        event
                      ) => {
                        setOtp(
                          event.target.value
                            .replace(
                              /\D/g,
                              ""
                            )
                            .slice(
                              0,
                              4
                            )
                        );

                        setError(
                          ""
                        );

                        setInfo(
                          ""
                        );
                      }}
                      className="
                        h-12
                        w-full
                        min-w-0
                        rounded-xl
                        border
                        border-slate-200
                        bg-slate-50/50
                        pl-10
                        pr-3
                        text-center
                        text-2xl
                        font-black
                        tracking-[12px]
                        text-slate-900
                        outline-none
                        transition
                        placeholder:text-slate-300
                        hover:border-slate-300
                        focus:border-[#1d7d73]
                        focus:bg-white
                        focus:ring-4
                        focus:ring-teal-500/10
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                      "
                    />
                  </div>
                </div>
              )}

              {/* Error */}

              {error && (
                <div
                  className="
                    w-full
                    min-w-0
                    break-words
                    rounded-xl
                    border
                    border-rose-200
                    bg-rose-50/80
                    px-4
                    py-3
                    text-xs
                    font-bold
                    text-rose-700
                  "
                >
                  {error}
                </div>
              )}

              {/* Info */}

              {info && (
                <div
                  className="
                    w-full
                    min-w-0
                    break-words
                    rounded-xl
                    border
                    border-emerald-200
                    bg-emerald-50/80
                    px-4
                    py-3
                    text-xs
                    font-bold
                    text-emerald-700
                  "
                >
                  {info}
                </div>
              )}

              {/* =================================================
                  EMAIL STEP
              ================================================== */}

              {step ===
              "email" ? (
                <div
                  className="
                    grid
                    w-full
                    min-w-0
                    max-w-full
                    gap-3
                    pt-1
                  "
                >
                  {/* Email button */}

                  <button
                    type="submit"
                    disabled={
                      loading
                    }
                    className="
                      flex
                      h-12
                      w-full
                      min-w-0
                      items-center
                      justify-center
                      gap-2
                      rounded-xl
                      bg-[#1d7d73]
                      px-5
                      text-sm
                      font-semibold
                      text-white
                      shadow-md
                      shadow-teal-900/15
                      transition-all
                      hover:bg-[#16645c]
                      hover:shadow-lg
                      hover:shadow-teal-900/25
                      active:scale-[0.98]
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  >
                    <span>
                      {loading
                        ? "Sending Code..."
                        : "Continue with Email"}
                    </span>

                    {!loading && (
                      <ArrowRight
                        size={16}
                      />
                    )}
                  </button>

                  {/* Divider */}

                  <div
                    className="
                      flex
                      w-full
                      min-w-0
                      items-center
                      gap-3
                    "
                  >
                    <span
                      className="
                        h-px
                        min-w-0
                        flex-1
                        bg-slate-200
                      "
                    />

                    <span
                      className="
                        shrink-0
                        text-[11px]
                        font-bold
                        uppercase
                        tracking-wider
                        text-slate-400
                      "
                    >
                      or
                    </span>

                    <span
                      className="
                        h-px
                        min-w-0
                        flex-1
                        bg-slate-200
                      "
                    />
                  </div>

                  {/* =============================================
                      GOOGLE BUTTON
                  ============================================== */}

                  {googleClientId ? (
                    <div
                      ref={
                        googleButtonWrapperRef
                      }
                      className="
                        relative
                        flex
                        min-h-[40px]
                        w-full
                        min-w-0
                        max-w-full
                        items-center
                        justify-center
                      "
                    >
                      {/* Loading placeholder */}

                      {!googleReady && (
                        <div
                          className="
                            absolute
                            inset-0
                            flex
                            h-[40px]
                            w-full
                            items-center
                            justify-center
                            gap-3
                            rounded-md
                            border
                            border-slate-200
                            bg-white
                            text-sm
                            font-medium
                            text-slate-500
                          "
                        >
                          <div
                            className="
                              h-4
                              w-4
                              animate-spin
                              rounded-full
                              border-2
                              border-slate-200
                              border-t-[#4285F4]
                            "
                          />

                          <span>
                            Loading
                            Google...
                          </span>
                        </div>
                      )}

                      <div
                        ref={
                          googleButtonRef
                        }
                        className={`
                          flex
                          min-h-[40px]
                          min-w-0
                          max-w-full
                          items-center
                          justify-center
                          transition-opacity
                          duration-150

                          ${
                            googleReady
                              ? "opacity-100"
                              : "opacity-0"
                          }

                          ${
                            loading
                              ? "pointer-events-none opacity-60"
                              : ""
                          }
                        `}
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="
                        flex
                        h-11
                        w-full
                        min-w-0
                        items-center
                        justify-center
                        gap-3
                        rounded-xl
                        border
                        border-slate-200
                        bg-white
                        px-3
                        text-center
                        text-sm
                        font-semibold
                        text-slate-500
                        opacity-70
                        sm:px-5
                      "
                    >
                      Google login not
                      configured
                    </button>
                  )}

                  {/* Back */}

                  <a
                    href="/"
                    className="
                      flex
                      h-11
                      w-full
                      min-w-0
                      items-center
                      justify-center
                      gap-2
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      px-5
                      text-xs
                      font-bold
                      uppercase
                      tracking-wider
                      text-slate-700
                      transition
                      hover:border-[#1d7d73]
                      hover:text-[#1d7d73]
                    "
                  >
                    <ArrowLeft
                      size={14}
                    />

                    <span>
                      Back to Home
                    </span>
                  </a>
                </div>
              ) : (
                /* ==============================================
                   OTP STEP
                =============================================== */

                <div
                  className="
                    grid
                    w-full
                    min-w-0
                    gap-2.5
                    pt-1
                  "
                >
                  <button
                    type="submit"
                    disabled={
                      loading
                    }
                    className="
                      flex
                      h-12
                      w-full
                      min-w-0
                      items-center
                      justify-center
                      gap-2
                      rounded-xl
                      bg-[#1d7d73]
                      px-5
                      text-sm
                      font-semibold
                      text-white
                      shadow-md
                      shadow-teal-900/15
                      transition-all
                      hover:bg-[#16645c]
                      hover:shadow-lg
                      hover:shadow-teal-900/25
                      active:scale-[0.98]
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  >
                    <span>
                      {loading
                        ? "Verifying..."
                        : "Verify & Sign In"}
                    </span>
                  </button>

                  {/* Resend */}

                  <button
                    type="button"
                    disabled={
                      loading ||
                      cooldown > 0
                    }
                    onClick={() =>
                      void sendOtp()
                    }
                    className="
                      flex
                      h-11
                      w-full
                      min-w-0
                      items-center
                      justify-center
                      gap-1.5
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      px-3
                      text-xs
                      font-bold
                      text-slate-700
                      transition
                      hover:border-[#1d7d73]
                      hover:text-[#1d7d73]
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  >
                    <RefreshCw
                      size={13}
                      className={
                        cooldown > 0
                          ? "animate-spin"
                          : ""
                      }
                    />

                    <span>
                      {cooldown > 0
                        ? `Resend (${cooldown}s)`
                        : "Resend Code"}
                    </span>
                  </button>

                  {/* Back */}

                  <a
                    href="/"
                    className="
                      mt-1
                      flex
                      h-11
                      w-full
                      min-w-0
                      items-center
                      justify-center
                      gap-1.5
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      px-4
                      text-xs
                      font-bold
                      text-slate-700
                      transition
                      hover:border-[#1d7d73]
                      hover:text-[#1d7d73]
                    "
                  >
                    <ArrowLeft
                      size={14}
                    />

                    <span>
                      Back to Home
                    </span>
                  </a>
                </div>
              )}

              {/* Footer */}

              <p
                className="
                  w-full
                  min-w-0
                  pt-1
                  text-center
                  text-[11px]
                  font-medium
                  leading-relaxed
                  text-slate-400
                "
              >
                By continuing, you
                agree to our Terms of
                Service &amp; Privacy
                Policy.
              </p>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}