/**
 * Sahal Isma'il Junaidu — Portfolio Interactive UX (CSP-Strict)
 * Zero inline styles or unsafe DOM sinks; strict allowlist validation.
 */
(function () {
    'use strict';

    const root = document.documentElement;
    root.classList.add('js-ready');

    const ALLOWED_THEMES = new Set(['dark', 'light']);
    const ALLOWED_TABS = new Set(['profile', 'network', 'pipeline']);
    const ALLOWED_FILTERS = new Set(['all', 'web', 'network', 'devops']);
    const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const FALLBACK_EMAIL = 'ismailsahal05@gmail.com';

    // 1. Theme Persistence & Toggle (Dark default, crisp Light alternative)
    const THEME_KEY = 'sahal_portfolio_theme';
    const themeToggle = document.getElementById('theme-toggle');

    function applyTheme(theme) {
        if (!ALLOWED_THEMES.has(theme)) return;
        root.setAttribute('data-theme', theme);
        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch (_) {
            /* ignore storage restrictions */
        }
    }

    try {
        const savedTheme = localStorage.getItem(THEME_KEY);
        if (ALLOWED_THEMES.has(savedTheme)) {
            root.setAttribute('data-theme', savedTheme);
        }
    } catch (_) {
        /* default dark */
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
            applyTheme(current === 'dark' ? 'light' : 'dark');
        });
    }

    // 2. Header Scroll Elevation & Mobile Drawer
    const header = document.getElementById('header');
    const navToggle = document.getElementById('nav-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');

    function syncHeaderScroll() {
        if (!header) return;
        if (window.scrollY > 24) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        if (window.scrollY < 240) {
            document.querySelectorAll('.nav-link[data-section]').forEach((link) => {
                link.classList.remove('active');
            });
        }
    }
    syncHeaderScroll();
    window.addEventListener('scroll', syncHeaderScroll, { passive: true });

    function closeDrawer() {
        if (!navToggle || !mobileDrawer) return;
        navToggle.classList.remove('active');
        navToggle.setAttribute('aria-expanded', 'false');
        mobileDrawer.classList.remove('open');
        mobileDrawer.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('drawer-open');
    }

    if (navToggle && mobileDrawer) {
        navToggle.addEventListener('click', () => {
            const isOpen = mobileDrawer.classList.contains('open');
            if (isOpen) {
                closeDrawer();
            } else {
                navToggle.classList.add('active');
                navToggle.setAttribute('aria-expanded', 'true');
                mobileDrawer.classList.add('open');
                mobileDrawer.setAttribute('aria-hidden', 'false');
                document.body.classList.add('drawer-open');
            }
        });

        mobileDrawer.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', closeDrawer);
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && mobileDrawer.classList.contains('open')) {
                closeDrawer();
                navToggle.focus();
            }
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 780 && mobileDrawer.classList.contains('open')) {
                closeDrawer();
            }
        });
    }

    // 3. Interactive Engineering Workbench Tabs (Hero)
    const wbTabs = document.querySelectorAll('.wb-tab');
    const wbPanels = Object.freeze({
        profile: document.getElementById('panel-profile'),
        network: document.getElementById('panel-network'),
        pipeline: document.getElementById('panel-pipeline')
    });

    wbTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-tab');
            if (!ALLOWED_TABS.has(target)) return;

            wbTabs.forEach((t) => {
                const isMatch = t === tab;
                t.classList.toggle('active', isMatch);
                t.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            });

            Object.entries(wbPanels).forEach(([key, panel]) => {
                if (!panel) return;
                if (key === target) {
                    panel.hidden = false;
                    panel.classList.add('active');
                } else {
                    panel.hidden = true;
                    panel.classList.remove('active');
                }
            });
        });
    });

    // 4. Project Category Filter
    const filterChips = document.querySelectorAll('.filter-chip');
    const projectCards = document.querySelectorAll('.project-showcase-card');

    filterChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            const filter = chip.getAttribute('data-filter');
            if (!ALLOWED_FILTERS.has(filter)) return;

            filterChips.forEach((c) => {
                const active = c === chip;
                c.classList.toggle('active', active);
                c.setAttribute('aria-selected', active ? 'true' : 'false');
            });

            projectCards.forEach((card) => {
                const category = card.getAttribute('data-category');
                const show = filter === 'all' || category === filter;
                card.hidden = !show;
            });
        });
    });

    // 5. One-Click Copy Email + Validated Fallback
    const toast = document.getElementById('copy-toast');
    const toastMsg = document.getElementById('toast-message');
    let toastTimer = null;

    function showToast(message) {
        if (!toast || !toastMsg) return;
        toastMsg.textContent = message;
        toast.classList.add('visible');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('visible');
        }, 2600);
    }

    document.querySelectorAll('.copy-email-trigger').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const rawEmail = (btn.getAttribute('data-email') || '').trim();
            const email = EMAIL_PATTERN.test(rawEmail) ? rawEmail : FALLBACK_EMAIL;
            const labelEl = btn.querySelector('.copy-label');
            const previousText = labelEl ? labelEl.textContent : '';

            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(email);
                } else {
                    const temp = document.createElement('textarea');
                    temp.value = email;
                    temp.setAttribute('readonly', '');
                    temp.className = 'sr-clipboard-fallback';
                    document.body.appendChild(temp);
                    temp.select();
                    document.execCommand('copy');
                    document.body.removeChild(temp);
                }

                if (labelEl) {
                    labelEl.textContent = 'Copied!';
                    setTimeout(() => {
                        labelEl.textContent = previousText;
                    }, 1800);
                }
                showToast(`Copied ${email} to clipboard`);
            } catch (_) {
                window.location.href = `mailto:${encodeURIComponent(email)}`;
            }
        });
    });

    // 6. Live Local Clock for Zaria, Nigeria (Africa/Lagos · WAT UTC+1)
    const clockEl = document.getElementById('local-clock');
    function updateClock() {
        if (!clockEl) return;
        try {
            const formatted = new Intl.DateTimeFormat('en-GB', {
                timeZone: 'Africa/Lagos',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).format(new Date());
            clockEl.textContent = `${formatted} WAT (UTC+1)`;
        } catch (_) {
            clockEl.textContent = 'WAT (UTC+1)';
        }
    }
    updateClock();
    setInterval(updateClock, 30000);

    const yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    // 7. Active Section Scroll-Spy
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    const sections = Array.from(navLinks)
        .map((link) => document.getElementById(link.getAttribute('data-section')))
        .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length > 0) {
        const spyObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting && window.scrollY >= 240) {
                        const id = entry.target.id;
                        navLinks.forEach((link) => {
                            link.classList.toggle('active', link.getAttribute('data-section') === id);
                        });
                    }
                });
            },
            { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
        );

        sections.forEach((sec) => spyObserver.observe(sec));
    }

    // 8. Staggered Scroll-Reveal Animations (CSP-safe CSS delays)
    const revealEls = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('in-view');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
        );

        revealEls.forEach((el) => revealObserver.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add('in-view'));
    }
})();
