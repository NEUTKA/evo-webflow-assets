/* evo-site-analytics.js (global, loaded after evo-footer.js) */
(() => {
    "use strict";

    if (window.__evoSiteAnalyticsLoaded) return;
    window.__evoSiteAnalyticsLoaded = true;

    const CONFIG = {
        version: "2026-12-10-funnel-v2",
        supabaseUrl: "https://mwcvjqelccqgmvvydixi.supabase.co",
        anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im13Y3ZqcWVsY2NxZ212dnlkaXhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2OTE3MjgsImV4cCI6MjA2ODI2NzcyOH0.BmvFQnifp7scTPBcdQx7rOJgyijIE4EaWXMqloAiIoU",
        functionName: "site-analytics",
        consentKey: "evo_consent_v1",
        anonymousIdKey: "evo_site_anonymous_id_v1",
        sessionKey: "evo_site_session_v1",
        sessionTimeoutMs: 30 * 60 * 1000,
        heartbeatMs: 15000,
        maxQueue: 40
    };

    const FUNCTION_URL = `${CONFIG.supabaseUrl}/functions/v1/${CONFIG.functionName}`;
    const SENSITIVE_PARAMS = [
        "access_token", "refresh_token", "id_token", "token", "code",
        "password", "pass", "email", "phone"
    ];
    const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    const CLICK_KEYS = ["gclid", "fbclid", "msclkid", "yclid"];
    const SERVER_EVENTS = new Set(["trial_expired", "checkout_started", "payment_succeeded"]);

    let started = false;
    let queue = [];
    let sending = false;
    let heartbeatTimer = null;
    let consentTimer = null;
    let visibleSince = 0;
    let pendingEngagedMs = 0;
    let lastPageKey = "";
    let lastPageViewAt = 0;
    let identifiedSession = "";
    let funnelBusy = false;
    let lastPaywallCheck = 0;
    let paywallSession = "";

    function now() {
        return Date.now();
    }

    function readJson(key) {
        try {
            return JSON.parse(localStorage.getItem(key) || "null");
        } catch (_) {
            return null;
        }
    }

    function writeJson(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (_) { }
    }

    function analyticsAllowed() {
        const consent = readJson(CONFIG.consentKey);
        return !!(consent && consent.analytics === true);
    }

    function text(value, max) {
        if (value === null || value === undefined) return "";
        return String(value).slice(0, max);
    }

    function cleanEventName(name) {
        return text(name || "event", 80)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_]+/g, "_")
            .replace(/^_+|_+$/g, "")
            .slice(0, 40) || "event";
    }

    function cleanMeta(raw) {
        const out = {};
        Object.keys(raw || {}).slice(0, 20).forEach((key) => {
            const cleanKey = text(key, 40)
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9_]+/g, "_")
                .replace(/^_+|_+$/g, "");
            if (!cleanKey) return;

            const value = raw[key];
            if (value === null || value === undefined || value === "") return;
            if (typeof value === "number" && Number.isFinite(value)) {
                out[cleanKey] = value;
            } else if (typeof value === "boolean") {
                out[cleanKey] = value;
            } else {
                out[cleanKey] = text(value, 200);
            }
        });
        return out;
    }

    function uuid() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }

        const bytes = new Uint8Array(16);
        if (window.crypto && typeof window.crypto.getRandomValues === "function") {
            window.crypto.getRandomValues(bytes);
        } else {
            for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
        }

        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;

        const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }

    function isUuid(value) {
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
    }

    function getAnonymousId() {
        let id = "";
        try {
            id = localStorage.getItem(CONFIG.anonymousIdKey) || "";
        } catch (_) { }

        if (!isUuid(id)) {
            id = uuid();
            try {
                localStorage.setItem(CONFIG.anonymousIdKey, id);
            } catch (_) { }
        }
        return id;
    }

    function safeUrl(rawUrl) {
        try {
            const url = new URL(rawUrl || window.location.href, window.location.origin);
            url.hash = "";
            SENSITIVE_PARAMS.forEach((key) => url.searchParams.delete(key));
            return url.toString();
        } catch (_) {
            return text(window.location.href.split("#")[0], 1000);
        }
    }

    function safePath() {
        try {
            return text(window.location.pathname || "/", 500);
        } catch (_) {
            return "/";
        }
    }

    function referrerInfo() {
        const raw = document.referrer || "";
        if (!raw) return { referrer: "", referrer_host: "" };

        try {
            const ref = new URL(raw);
            const currentHost = window.location.hostname.replace(/^www\./, "").toLowerCase();
            const refHost = ref.hostname.replace(/^www\./, "").toLowerCase();
            if (!refHost || refHost === currentHost) return { referrer: "", referrer_host: "" };

            ref.hash = "";
            SENSITIVE_PARAMS.forEach((key) => ref.searchParams.delete(key));
            return {
                referrer: text(ref.toString(), 1000),
                referrer_host: text(refHost, 255)
            };
        } catch (_) {
            return { referrer: text(raw, 1000), referrer_host: "" };
        }
    }

    function currentAttribution() {
        const params = new URLSearchParams(window.location.search || "");
        const out = {};

        UTM_KEYS.forEach((key) => {
            const value = params.get(key);
            if (value) out[key] = text(value, key === "utm_source" || key === "utm_medium" ? 200 : 300);
        });

        const clickIds = {};
        CLICK_KEYS.forEach((key) => {
            const value = params.get(key);
            if (value) clickIds[key] = text(value, 200);
        });

        if (!out.utm_source) {
            if (clickIds.gclid) {
                out.utm_source = "google";
                out.utm_medium = "cpc";
            } else if (clickIds.fbclid) {
                out.utm_source = "facebook";
                out.utm_medium = "paid_social";
            } else if (clickIds.msclkid) {
                out.utm_source = "bing";
                out.utm_medium = "cpc";
            } else if (clickIds.yclid) {
                out.utm_source = "yandex";
                out.utm_medium = "cpc";
            }
        }

        return { utm: out, clickIds };
    }

    function attributionChanged(session, utm) {
        const hasCampaign = !!(utm.utm_source || utm.utm_medium || utm.utm_campaign);
        if (!hasCampaign) return false;
        return UTM_KEYS.some((key) => text(session[key], 300) !== text(utm[key], 300));
    }

    function createSession(anonymousId) {
        const ref = referrerInfo();
        const attribution = currentAttribution();
        const session = {
            session_id: uuid(),
            anonymous_id: anonymousId,
            started_at: new Date().toISOString(),
            last_seen_at: now(),
            landing_url: safeUrl(window.location.href),
            landing_path: safePath(),
            referrer: ref.referrer,
            referrer_host: ref.referrer_host,
            utm_source: attribution.utm.utm_source || "",
            utm_medium: attribution.utm.utm_medium || "",
            utm_campaign: attribution.utm.utm_campaign || "",
            utm_content: attribution.utm.utm_content || "",
            utm_term: attribution.utm.utm_term || "",
            click_ids: attribution.clickIds || {},
            is_new: true
        };

        writeJson(CONFIG.sessionKey, session);
        return session;
    }

    function getSession() {
        const anonymousId = getAnonymousId();
        const stored = readJson(CONFIG.sessionKey);
        const attribution = currentAttribution();
        const expired = !stored || !isUuid(stored.session_id) || (now() - Number(stored.last_seen_at || 0)) > CONFIG.sessionTimeoutMs;
        const changed = !expired && attributionChanged(stored, attribution.utm || {});

        if (expired || changed) return createSession(anonymousId);

        const session = {
            ...stored,
            anonymous_id: stored.anonymous_id || anonymousId,
            last_seen_at: now(),
            is_new: false
        };
        writeJson(CONFIG.sessionKey, session);
        return session;
    }

    function getMeta(name) {
        const el = document.querySelector(`meta[name="${name}"]`);
        return el ? text(el.getAttribute("content") || "", 200).trim() : "";
    }

    function lessonContext(meta) {
        const body = document.body || {};
        return {
            tracking_slug: text(
                meta.tracking_slug ||
                meta.lesson_slug ||
                getMeta("evo-tracking-slug") ||
                body.dataset?.trackingSlug ||
                "",
                200
            ),
            lesson_type: text(
                meta.lesson_type ||
                getMeta("evo-lesson-type") ||
                body.dataset?.lessonType ||
                "",
                100
            )
        };
    }

    function updateEngagement() {
        if (!started || !analyticsAllowed()) return;

        const t = now();
        if (visibleSince > 0) {
            pendingEngagedMs += Math.min(Math.max(t - visibleSince, 0), CONFIG.heartbeatMs * 2);
            visibleSince = t;
        }
    }

    function drainEngagement() {
        updateEngagement();
        const value = Math.round(pendingEngagedMs);
        pendingEngagedMs = 0;
        return Math.min(Math.max(value, 0), 120000);
    }

    function basePayload(eventName, meta, engagedMsDelta) {
        const session = getSession();
        const pageMeta = cleanMeta(meta || {});
        const lesson = lessonContext(pageMeta);

        return {
            event_id: uuid(),
            session_id: session.session_id,
            anonymous_id: session.anonymous_id,
            event_name: cleanEventName(eventName),
            page_url: safeUrl(window.location.href),
            page_path: safePath(),
            page_title: text(document.title || "", 300),
            tracking_slug: lesson.tracking_slug,
            lesson_type: lesson.lesson_type,
            engaged_ms_delta: engagedMsDelta || 0,
            landing_url: text(session.landing_url || "", 1000),
            landing_path: text(session.landing_path || "", 500),
            referrer: text(session.referrer || "", 1000),
            referrer_host: text(session.referrer_host || "", 255),
            utm_source: text(session.utm_source || "", 200),
            utm_medium: text(session.utm_medium || "", 200),
            utm_campaign: text(session.utm_campaign || "", 300),
            utm_content: text(session.utm_content || "", 300),
            utm_term: text(session.utm_term || "", 300),
            language: text(navigator.language || "", 30),
            timezone: text(Intl.DateTimeFormat().resolvedOptions().timeZone || "", 100),
            screen_width: Number(window.screen?.width) || null,
            screen_height: Number(window.screen?.height) || null,
            meta: cleanMeta({
                tracker_version: CONFIG.version,
                ...session.click_ids,
                ...pageMeta
            })
        };
    }

    function getSupabaseClient() {
        const sb = window.supabaseClient || window.supabase || window.sb || null;
        return sb && sb.auth ? sb : null;
    }

    async function getAccessToken() {
        const sb = getSupabaseClient();
        if (!sb || !sb.auth || typeof sb.auth.getSession !== "function") return "";

        try {
            const { data } = await sb.auth.getSession();
            return data?.session?.access_token || "";
        } catch (_) {
            return "";
        }
    }

    async function sendWithClient(payload) {
        const sb = getSupabaseClient();
        if (!sb || !sb.functions || typeof sb.functions.invoke !== "function") {
            throw new Error("Supabase functions client is not ready");
        }

        const { error } = await sb.functions.invoke(CONFIG.functionName, { body: payload });
        if (error) throw error;
    }

    async function sendWithFetch(payload) {
        const token = await getAccessToken();
        const response = await fetch(FUNCTION_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": CONFIG.anonKey,
                "Authorization": `Bearer ${token || CONFIG.anonKey}`,
                "x-client-info": `evo-site-analytics-web/${CONFIG.version}`
            },
            body: JSON.stringify(payload),
            credentials: "omit",
            keepalive: JSON.stringify(payload).length < 8000
        });

        if (!response.ok) throw new Error(`site-analytics returned ${response.status}`);
    }

    function sendWithBeacon(payload) {
        if (!navigator.sendBeacon) return false;
        try {
            const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
            return navigator.sendBeacon(FUNCTION_URL, blob);
        } catch (_) {
            return false;
        }
    }

    async function sendPayload(payload, opts) {
        if (!analyticsAllowed()) return false;
        if (opts?.beacon && sendWithBeacon(payload)) return true;

        try {
            await sendWithClient(payload);
            return true;
        } catch (_) {
            await sendWithFetch(payload);
            return true;
        }
    }

    function enqueue(payload, opts) {
        if (!analyticsAllowed()) return false;

        if (opts?.beacon) {
            sendPayload(payload, opts).catch(() => { });
            return true;
        }

        queue.push({ payload, tries: 0 });
        if (queue.length > CONFIG.maxQueue) queue = queue.slice(queue.length - CONFIG.maxQueue);
        flush();
        return true;
    }

    async function flush() {
        if (sending || !analyticsAllowed()) return;
        sending = true;

        while (queue.length && analyticsAllowed()) {
            const item = queue.shift();
            try {
                await sendPayload(item.payload, {});
            } catch (_) {
                item.tries += 1;
                if (item.tries < 3) queue.unshift(item);
                break;
            }
        }

        sending = false;
        if (queue.length && analyticsAllowed()) window.setTimeout(flush, 3000);
    }

    function track(eventName, meta, opts) {
        if (!analyticsAllowed()) return false;
        if (SERVER_EVENTS.has(cleanEventName(eventName))) return false;

        const engagedMsDelta = opts?.engagedMsDelta ?? (opts?.includeEngagement ? drainEngagement() : 0);
        const payload = basePayload(eventName, meta || {}, engagedMsDelta);
        return enqueue(payload, opts || {});
    }

    function trackPageView() {
        if (!analyticsAllowed()) return false;

        const key = `${safeUrl(window.location.href)}|${document.title || ""}`;
        const t = now();
        if (key === lastPageKey && t - lastPageViewAt < 1000) return true;

        lastPageKey = key;
        lastPageViewAt = t;
        return track("page_view", {}, { includeEngagement: false });
    }

    function trackEngagement(opts) {
        const delta = drainEngagement();
        if (delta < 1000) return false;
        return track("engagement_tick", {}, { engagedMsDelta: delta, beacon: !!opts?.beacon });
    }

    function isVisibleAndFocused() {
        return document.visibilityState !== "hidden" && (typeof document.hasFocus !== "function" || document.hasFocus());
    }

    function visiblePaywall() {
        if (document.visibilityState === "hidden") return false;
        if (!/^\/(billing|pricing)\/?$/.test(safePath())) return false;
        const root = document.querySelector('.evp[data-evo-page="billing"], .evp[data-evo-page="pricing"]');
        if (!root) return false;
        return Array.from(root.querySelectorAll('[data-pay-message].bad')).some((el) => {
            const box = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            return !!el.textContent.trim() && box.width > 0 && box.height > 0 &&
                box.bottom > 0 && box.top < window.innerHeight &&
                style.display !== "none" && style.visibility !== "hidden";
        });
    }

    async function funnelTick() {
        if (!started || !analyticsAllowed() || funnelBusy || document.visibilityState === "hidden") return;
        const sb = getSupabaseClient();
        if (!sb?.auth?.getSession || !sb?.functions?.invoke) return;
        funnelBusy = true;
        try {
            const { data } = await sb.auth.getSession();
            const userId = data?.session?.user?.id;
            if (!userId) return;
            const session = getSession();
            const key = session.session_id + ":" + userId;
            if (identifiedSession !== key) {
                const payload = basePayload("session_start", {}, 0);
                payload.action = "identify_session";
                const reply = await sb.functions.invoke(CONFIG.functionName, { body: payload });
                if (!reply.error && reply.data?.identified) identifiedSession = key;
            }
            // A redirect or a pricing visit alone is not evidence that a paywall was seen.
            if (paywallSession === key || !visiblePaywall() || !sb.rpc || now() - lastPaywallCheck < 5000) return;
            lastPaywallCheck = now();
            const { data: access, error } = await sb.rpc("evo_get_access_status");
            if (error || !access?.ok || !access.payment_required || access.has_access || !visiblePaywall()) return;
            if (track("paywall_viewed", { surface: safePath() === "/pricing" ? "pricing" : "billing" }, {})) {
                paywallSession = key;
            }
        } catch (_) {
            // Analytics must never prevent access verification or payment.
        } finally {
            funnelBusy = false;
        }
    }

    function refreshVisibility() {
        updateEngagement();
        visibleSince = isVisibleAndFocused() ? now() : 0;
    }

    function installNavigationHooks() {
        if (window.__evoSiteAnalyticsNavigationHooks) return;
        window.__evoSiteAnalyticsNavigationHooks = true;

        ["pushState", "replaceState"].forEach((method) => {
            const original = history[method];
            if (typeof original !== "function") return;
            history[method] = function patchedHistoryMethod() {
                const result = original.apply(this, arguments);
                window.setTimeout(trackPageView, 100);
                return result;
            };
        });

        window.addEventListener("popstate", () => window.setTimeout(trackPageView, 100));
    }

    function installListeners() {
        window.addEventListener("evo:analytics", (event) => {
            const detail = event.detail || {};
            const name = cleanEventName(detail.event || detail.event_name || "event");
            const params = detail.params && typeof detail.params === "object" ? detail.params : {};
            track(name, params, { includeEngagement: false });
        });

        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "hidden") {
                trackEngagement({ beacon: true });
            }
            refreshVisibility();
        });

        window.addEventListener("focus", refreshVisibility);
        window.addEventListener("focus", funnelTick);
        window.addEventListener("blur", () => {
            trackEngagement({ beacon: true });
            refreshVisibility();
        });
        window.addEventListener("pagehide", () => trackEngagement({ beacon: true }));
        window.addEventListener("beforeunload", () => trackEngagement({ beacon: true }));
    }

    function start() {
        if (started || !analyticsAllowed()) return false;

        started = true;
        installNavigationHooks();
        refreshVisibility();

        const session = getSession();
        if (session.is_new) {
            track("session_start", {}, { includeEngagement: false });
        }

        trackPageView();
        funnelTick();
        window.setInterval(funnelTick, 3000);
        heartbeatTimer = window.setInterval(() => {
            if (!analyticsAllowed()) return;
            trackEngagement();
            flush();
        }, CONFIG.heartbeatMs);
        return true;
    }

    window.EvoSiteAnalytics = {
        version: CONFIG.version,
        track,
        flush,
        start,
        analyticsAllowed,
        getSession: () => analyticsAllowed() ? getSession() : null
    };

    installListeners();
    start();

    if (!started) {
        consentTimer = window.setInterval(() => {
            if (start() && consentTimer) {
                window.clearInterval(consentTimer);
                consentTimer = null;
            }
        }, 1000);

        window.setTimeout(() => {
            if (consentTimer) {
                window.clearInterval(consentTimer);
                consentTimer = null;
            }
        }, 5 * 60 * 1000);
    }

    window.addEventListener("online", flush);

    /* ===== Funnel v2: Delegated step tracking + 1-click Paywall Micro-Survey ===== */
    function detectUiLang() {
        const supported = ["en", "ru", "hy", "pt", "tr", "es"];
        const candidates = [];
        try {
            candidates.push(localStorage.getItem("evo_home_language") || "");
            candidates.push(localStorage.getItem("evo_lesson_language") || "");
        } catch (_) {}
        candidates.push(document.documentElement.lang || "");
        candidates.push(navigator.language || "");
        for (let i = 0; i < candidates.length; i++) {
            const rawLang = String(candidates[i] || "").toLowerCase().trim();
            if (!rawLang) continue;
            const shortCode = rawLang.split("-")[0];
            if (supported.indexOf(shortCode) !== -1) return shortCode;
        }
        return "en";
    }

    function detectDeviceType() {
        const w = window.innerWidth || 1024;
        if (w <= 640) return "mobile";
        if (w <= 1024) return "tablet";
        return "desktop";
    }

    function installFunnelClickTracking() {
        if (window.__evoFunnelClicksV2) return;
        window.__evoFunnelClicksV2 = true;

        document.addEventListener("click", (e) => {
            if (!analyticsAllowed()) return;
            const el = e.target && e.target.closest ? e.target : null;
            if (!el) return;

            const pathNow = safePath();

            // 1) Homepage funnel clicks
            if (pathNow === "/" || pathNow === "") {
                const goalBtn = el.closest("[data-goal]");
                if (goalBtn) {
                    track("home_goal_selected", { goal: text(goalBtn.getAttribute("data-goal"), 40) }, { includeEngagement: false });
                    return;
                }
                if (el.closest("[data-save-card]")) {
                    track("home_demo_save_card", {}, { includeEngagement: false });
                    return;
                }
                if (el.closest("[data-open-guide], [data-video]")) {
                    track("home_guide_video_opened", {}, { includeEngagement: false });
                    return;
                }
                const homeLink = el.closest("#evo-selling-home a[href], #evo-level-first-home a[href]");
                if (homeLink) {
                    const href = homeLink.getAttribute("href") || "";
                    let targetKind = "other";
                    if (href.indexOf("/find-your-level") !== -1) targetKind = "level_test";
                    else if (href.indexOf("/login") !== -1) targetKind = "login_or_trial";
                    else if (href.indexOf("/self-study-access") !== -1) targetKind = "self_study_trial";
                    else if (href.indexOf("lesson=1") !== -1) targetKind = "free_lesson_1";
                    else if (href.indexOf("/for-teachers") !== -1) targetKind = "for_teachers";
                    track("home_cta_clicked", { target: targetKind, href: text(href, 140) }, { includeEngagement: false });
                    return;
                }
            }

            // 2) Placement test clicks
            if (pathNow.indexOf("/find-your-level") === 0) {
                const btn = el.closest("button, a[href]");
                if (btn) {
                    const href = btn.getAttribute("href") || "";
                    track("placement_action_clicked", {
                        tag: btn.tagName.toLowerCase(),
                        href: text(href, 120)
                    }, { includeEngagement: false });
                }
                return;
            }

            // 3) Login / Signup interactions (zero PII — never reads email/password inputs)
            if (pathNow.indexOf("/login") === 0) {
                const tabBtn = el.closest(".ms-tab-button[data-target]");
                if (tabBtn) {
                    track("login_tab_switched", { tab: text(tabBtn.getAttribute("data-target"), 20) }, { includeEngagement: false });
                    return;
                }
                if (el.closest("#ms-google-btn")) {
                    track("oauth_google_clicked", {}, { includeEngagement: false });
                    return;
                }
                if (el.closest("#signup .submit")) {
                    track("signup_submit_clicked", {}, { includeEngagement: false });
                    return;
                }
                if (el.closest("#login .submit")) {
                    track("login_submit_clicked", {}, { includeEngagement: false });
                    return;
                }
                if (el.closest("#ms-forgot")) {
                    track("forgot_password_clicked", {}, { includeEngagement: false });
                    return;
                }
            }

            // 4) Pricing & Billing checkout clicks
            if (/^\/(pricing|billing)(\/|$)/.test(pathNow)) {
                const payBtn = el.closest("[data-evo-pay]");
                if (payBtn) {
                    track("payment_method_clicked", {
                        provider: text(payBtn.getAttribute("data-evo-pay"), 30),
                        plan_key: text(payBtn.getAttribute("data-plan-key"), 60),
                        surface: pathNow.indexOf("/billing") === 0 ? "billing" : "pricing"
                    }, { includeEngagement: false });
                    return;
                }
                if (el.closest("[data-check-payment]")) {
                    track("payment_retry_clicked", { surface: pathNow.indexOf("/billing") === 0 ? "billing" : "pricing" }, { includeEngagement: false });
                    return;
                }
                if (el.closest("[data-resume-payment]")) {
                    track("payment_resume_clicked", { surface: pathNow.indexOf("/billing") === 0 ? "billing" : "pricing" }, { includeEngagement: false });
                    return;
                }
            }
        }, true);

        document.addEventListener("change", (e) => {
            if (!analyticsAllowed()) return;
            const input = e.target && e.target.closest ? e.target.closest("[data-mir-consent]") : null;
            if (!input) return;
            const card = input.closest("[data-checkout-plan], .evp__card");
            const payBtn = card ? card.querySelector("[data-plan-key]") : null;
            track("mir_consent_toggled", {
                checked: !!input.checked,
                plan_key: text(payBtn ? payBtn.getAttribute("data-plan-key") : "", 60)
            }, { includeEngagement: false });
        }, true);
    }

    /* ===== Non-blocking 1-Click Paywall Micro-Survey (/pricing & /billing) ===== */
    const SURVEY_COPY = {
        en: {
            title: "Not ready to pay right now?",
            sub: "Tap 1 option to help us improve Evo-English (anonymous):",
            r1: "Too expensive / AMD price unclear",
            r2: "My payment method isn't available",
            r3: "Need more free time / lessons first",
            r4: "Just exploring for now",
            r5: "Other reason",
            placeholder: "Optional: tell us what stopped you...",
            send: "Send",
            thanks: "Thank you! Your feedback helps us make Evo-English better.",
            close: "Close"
        },
        ru: {
            title: "Не готовы оплатить прямо сейчас?",
            sub: "Подскажите в 1 клик, что остановило (анонимно):",
            r1: "Дорого / непонятная цена в AMD",
            r2: "Нет удобного способа оплаты",
            r3: "Хочу ещё попробовать бесплатно",
            r4: "Пока просто смотрю",
            r5: "Другая причина",
            placeholder: "По желанию: напишите пару слов...",
            send: "Отправить",
            thanks: "Спасибо! Это поможет нам сделать Evo-English удобнее.",
            close: "Закрыть"
        },
        hy: {
            title: "Հիմա պատրա՞ստ չեք վճարել։",
            sub: "Ընտրեք 1 պատճառ՝ մեզ օգնելու բարելավել Evo-English-ը (անանուն).",
            r1: "Թանկ է կամ գինը հստակ չէ",
            r2: "Հարմար վճարման եղանակ չկա",
            r3: "Ցանկանում եմ ավելի շատ անվճար փորձել",
            r4: "Առայժմ պարզապես ուսումնասիրում եմ",
            r5: "Այլ պատճառ",
            placeholder: "Ցանկության դեպքում գրեք կարճ...",
            send: "Ուղարկել",
            thanks: "Շնորհակալություն ձեր արձագանքի համար։",
            close: "Փակել"
        },
        pt: {
            title: "Ainda não está pronto para pagar?",
            sub: "Toque em 1 opção para nos ajudar a melhorar (anônimo):",
            r1: "Caro / preço em AMD confuso",
            r2: "Meu método de pagamento não está disponível",
            r3: "Quero testar mais grátis primeiro",
            r4: "Só estou olhando por enquanto",
            r5: "Outro motivo",
            placeholder: "Opcional: conte o que faltou...",
            send: "Enviar",
            thanks: "Obrigado! Seu feedback ajuda muito.",
            close: "Fechar"
        },
        tr: {
            title: "Şu an ödeme yapmaya hazır değil misiniz?",
            sub: "Bize yardımcı olmak için 1 seçenek seçin (anonim):",
            r1: "Fiyat yüksek / AMD tutarı net değil",
            r2: "Uygun ödeme yöntemim yok",
            r3: "Önce daha fazla ücretsiz denemek istiyorum",
            r4: "Şimdilik sadece inceliyorum",
            r5: "Diğer",
            placeholder: "İsteğe bağlı: kısaca yazın...",
            send: "Gönder",
            thanks: "Teşekkürler! Geri bildiriminiz çok değerli.",
            close: "Kapat"
        },
        es: {
            title: "¿Aún no estás listo para pagar?",
            sub: "Elige 1 opción para ayudarnos a mejorar (anónimo):",
            r1: "Caro / precio en AMD poco claro",
            r2: "No está mi método de pago",
            r3: "Necesito probar más gratis primero",
            r4: "Solo estoy mirando por ahora",
            r5: "Otro motivo",
            placeholder: "Opcional: cuéntanos brevemente...",
            send: "Enviar",
            thanks: "¡Gracias! Tu respuesta nos ayuda mucho.",
            close: "Cerrar"
        }
    };

    async function sendPaywallFeedback(reason, comment, pagePath, lang) {
        let accessToken = "";
        try {
            const sb = window.supabaseClient || window.supabase;
            if (sb && sb.auth && typeof sb.auth.getSession === "function") {
                const res = await sb.auth.getSession();
                accessToken = res?.data?.session?.access_token || "";
            }
        } catch (_) {}

        let sid = null;
        let aid = null;
        try {
            const s = analyticsAllowed() ? getSession() : null;
            if (s && s.id) sid = s.id;
            const rawAid = localStorage.getItem(CONFIG.anonymousIdKey);
            if (rawAid && /^[0-9a-f-]{36}$/i.test(rawAid)) aid = rawAid;
        } catch (_) {}

        let planKey = null;
        try {
            const qp = new URLSearchParams(window.location.search).get("evo_product");
            if (qp) planKey = text(qp, 60);
        } catch (_) {}

        const headers = {
            "Content-Type": "application/json",
            apikey: CONFIG.anonKey,
            Authorization: "Bearer " + (accessToken || CONFIG.anonKey)
        };

        await fetch(CONFIG.supabaseUrl + "/rest/v1/rpc/submit_paywall_feedback", {
            method: "POST",
            headers,
            body: JSON.stringify({
                p_reason: reason,
                p_comment: comment || null,
                p_page_path: pagePath,
                p_lang: lang,
                p_plan_key: planKey,
                p_session_id: sid,
                p_anonymous_id: aid,
                p_device_type: detectDeviceType()
            })
        });
    }

    function installPaywallSurvey() {
        const pagePath = safePath();
        if (!/^\/(pricing|billing)(\/|$)/.test(pagePath)) return;
        if (document.getElementById("evo-paywall-survey")) return;

        const doneKey = "evo_paywall_survey_done:" + pagePath;
        try {
            if (sessionStorage.getItem(doneKey) === "1") return;
        } catch (_) {}

        let delayMs = 12000;
        try {
            if (new URLSearchParams(window.location.search).get("survey_now") === "1") {
                delayMs = 400;
            }
        } catch (_) {}

        window.setTimeout(() => {
            if (document.getElementById("evo-paywall-survey")) return;
            if (!/^\/(pricing|billing)(\/|$)/.test(safePath())) return;
            try {
                if (sessionStorage.getItem(doneKey) === "1") return;
            } catch (_) {}

            const lang = detectUiLang();
            const t = SURVEY_COPY[lang] || SURVEY_COPY.en;

            if (!document.getElementById("evo-paywall-survey-style")) {
                const st = document.createElement("style");
                st.id = "evo-paywall-survey-style";
                st.textContent = `
                    #evo-paywall-survey {
                        max-width: 780px;
                        margin: 28px auto 36px;
                        padding: 20px 22px;
                        background: #ffffff;
                        border: 1px solid #dbe4f5;
                        border-radius: 18px;
                        box-shadow: 0 12px 32px rgba(15, 28, 63, 0.08);
                        font: 14.5px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
                        color: #101d3b;
                        box-sizing: border-box;
                    }
                    #evo-paywall-survey * { box-sizing: inherit; }
                    #evo-paywall-survey .eps-head {
                        display: flex;
                        align-items: flex-start;
                        justify-content: space-between;
                        gap: 12px;
                        margin-bottom: 12px;
                    }
                    #evo-paywall-survey h4 { margin: 0 0 3px; font-size: 16.5px; font-weight: 800; color: #101d3b; }
                    #evo-paywall-survey p { margin: 0; font-size: 13.5px; color: #4b5d7a; }
                    #evo-paywall-survey .eps-close {
                        border: 1px solid #dbe4f5;
                        background: #f8faff;
                        color: #4b5d7a;
                        border-radius: 9px;
                        width: 30px;
                        height: 30px;
                        cursor: pointer;
                        font-size: 16px;
                        line-height: 1;
                        flex-shrink: 0;
                    }
                    #evo-paywall-survey .eps-opts {
                        display: flex;
                        flex-wrap: wrap;
                        gap: 8px;
                    }
                    #evo-paywall-survey .eps-opt {
                        border: 1px solid #cbd5e1;
                        background: #f8faff;
                        color: #101d3b;
                        border-radius: 11px;
                        padding: 9px 13px;
                        font: 650 13.5px/1.25 inherit;
                        cursor: pointer;
                        transition: .14s ease;
                    }
                    #evo-paywall-survey .eps-opt:hover {
                        background: #eef2ff;
                        border-color: #3b63f6;
                        color: #1d4ed8;
                    }
                    #evo-paywall-survey .eps-other {
                        display: flex;
                        gap: 8px;
                        margin-top: 12px;
                    }
                    #evo-paywall-survey .eps-other[hidden] { display: none; }
                    #evo-paywall-survey .eps-other input {
                        flex: 1;
                        min-width: 0;
                        padding: 9px 12px;
                        border: 1px solid #cbd5e1;
                        border-radius: 10px;
                        font: inherit;
                        color: #101d3b;
                    }
                    #evo-paywall-survey .eps-send {
                        border: none;
                        background: #2f49e7;
                        color: #fff;
                        border-radius: 10px;
                        padding: 9px 16px;
                        font: 700 13.5px/1 inherit;
                        cursor: pointer;
                    }
                    #evo-paywall-survey .eps-thanks {
                        padding: 6px 2px;
                        color: #065f46;
                        font-weight: 700;
                    }
                `;
                document.head.appendChild(st);
            }

            const box = document.createElement("section");
            box.id = "evo-paywall-survey";
            box.setAttribute("aria-label", t.title);
            box.innerHTML = `
                <div class="eps-head">
                    <div>
                        <h4>${t.title}</h4>
                        <p>${t.sub}</p>
                    </div>
                    <button type="button" class="eps-close" aria-label="${t.close}">×</button>
                </div>
                <div class="eps-opts">
                    <button type="button" class="eps-opt" data-reason="too_expensive_or_amd">${t.r1}</button>
                    <button type="button" class="eps-opt" data-reason="payment_method">${t.r2}</button>
                    <button type="button" class="eps-opt" data-reason="need_more_free_access">${t.r3}</button>
                    <button type="button" class="eps-opt" data-reason="just_browsing">${t.r4}</button>
                    <button type="button" class="eps-opt" data-reason="other">${t.r5}</button>
                </div>
                <div class="eps-other" hidden>
                    <input type="text" maxlength="300" placeholder="${t.placeholder}" />
                    <button type="button" class="eps-send">${t.send}</button>
                </div>
            `;

            const anchor = document.querySelector(".evp[data-evo-page]") || document.querySelector("main");
            if (anchor && anchor.parentNode) {
                anchor.after(box);
            } else {
                document.body.appendChild(box);
            }

            const markDone = () => {
                try { sessionStorage.setItem(doneKey, "1"); } catch (_) {}
            };

            const finish = async (reason, comment) => {
                markDone();
                box.innerHTML = `<div class="eps-thanks">✓ ${t.thanks}</div>`;
                try {
                    await sendPaywallFeedback(reason, comment, pagePath, lang);
                    if (analyticsAllowed()) {
                        track("paywall_feedback_submitted", { reason }, { includeEngagement: false });
                    }
                } catch (_) {}
                window.setTimeout(() => { box.remove(); }, 2800);
            };

            box.querySelector(".eps-close").addEventListener("click", () => {
                markDone();
                box.remove();
            });

            box.querySelectorAll(".eps-opt").forEach((btn) => {
                btn.addEventListener("click", () => {
                    const reason = btn.getAttribute("data-reason");
                    if (reason === "other") {
                        const row = box.querySelector(".eps-other");
                        row.hidden = false;
                        row.querySelector("input").focus();
                        return;
                    }
                    finish(reason, null);
                });
            });

            box.querySelector(".eps-send").addEventListener("click", () => {
                const comment = (box.querySelector(".eps-other input").value || "").trim();
                finish("other", comment);
            });
        }, delayMs);
    }

    installFunnelClickTracking();
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", installPaywallSurvey, { once: true });
    } else {
        installPaywallSurvey();
    }

})();
