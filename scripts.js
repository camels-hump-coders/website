document.addEventListener('DOMContentLoaded', () => {
    const PASSWORD = '1108';
    const SECRET_PAGE = 'secret-games.html';
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const currentSlug = currentPage.replace(/\.html$/, '');
    const seasonPages = new Map([
        ['2023-2024', 'Masterpiece'],
        ['2024-2025', 'Submerged'],
        ['2025-2026', 'Unearthed'],
        ['2026-2027', 'BioBuzz']
    ]);
    const isSeasonPage = document.body.classList.contains('season-theme') || seasonPages.has(currentSlug);

    if (!isSeasonPage) {
        document.body.classList.add('bio-theme');
    }

    const seasonHeader = document.querySelector('.season-header, .fll-hero');
    if (seasonHeader) {
        const seasons = document.createElement('div');
        seasons.className = 'season-links';
        seasons.setAttribute('role', 'navigation');
        seasons.setAttribute('aria-label', 'Browse seasons');
        for (const [year, theme] of seasonPages) {
            const link = document.createElement('a');
            link.href = year + '.html';
            if (year === currentSlug) link.setAttribute('aria-current', 'page');
            const date = document.createElement('span');
            date.textContent = year.slice(0, 4) + '–' + year.slice(-2);
            link.append(date, theme);
            seasons.append(link);
        }
        seasonHeader.after(seasons);
    }

    const brand = document.querySelector('header .branding');
    if (brand) {
        const home = document.createElement('a');
        home.href = 'index.html';
        home.setAttribute('aria-label', 'Camels Hump Coders home');
        brand.before(home);
        home.append(brand);
    }

    const gearButton = document.createElement('button');
    gearButton.type = 'button';
    gearButton.className = 'settings-gear';
    gearButton.setAttribute('aria-label', 'Settings');
    gearButton.innerHTML = '&#9881;';
    (document.querySelector('footer .container') || document.body).appendChild(gearButton);

    gearButton.addEventListener('click', () => {
        const attempt = window.prompt('Unlock to view');
        if (attempt === null) {
            return;
        }
        if (attempt === PASSWORD) {
            window.location.href = SECRET_PAGE;
        } else {
            window.alert('Incorrect password. Please try again.');
        }
    });

    // Only horizontal gestures turn a page. Vertical scrolling and pinch zoom stay native.
    function onSwipe(surface, change) {
        let start = null;
        surface.addEventListener('touchstart', (event) => {
            start = event.touches.length === 1 ? event.touches[0] : null;
        }, { passive: true });
        surface.addEventListener('touchend', (event) => {
            if (!start) return;
            const end = event.changedTouches[0];
            const dx = end.clientX - start.clientX;
            const dy = end.clientY - start.clientY;
            start = null;
            if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.5)) change(dx < 0 ? 1 : -1);
        }, { passive: true });
    }

    const snapshots = document.querySelector('.snapshots');
    if (snapshots) {
        const next = snapshots.querySelector('button');
        const rotate = (step) => {
            const photos = snapshots.querySelectorAll('img');
            if (step > 0) next.before(photos[0]);
            else snapshots.prepend(photos[photos.length - 1]);
            snapshots.querySelectorAll('img').forEach((photo, i) => {
                photo.setAttribute('aria-hidden', String(i !== 0));
            });
        };
        onSwipe(snapshots, rotate);
        next.addEventListener('click', () => rotate(1));
    }

    const projectCarousel = document.querySelector('.project-carousel');
    if (projectCarousel) {
        const viewport = projectCarousel.querySelector('.project-carousel__viewport');
        const track = projectCarousel.querySelector('.project-carousel__track');
        const slides = Array.from(projectCarousel.querySelectorAll('.project-carousel__slide'));
        const previousButton = projectCarousel.querySelector('.project-carousel__arrow--previous');
        const nextButton = projectCarousel.querySelector('.project-carousel__arrow--next');
        const status = projectCarousel.querySelector('.project-carousel__status');
        let currentSlide = 0;
        let isAnimating = false;
        let animationTimer = null;

        const normalizeSlide = (index) => (
            (index + slides.length) % slides.length
        );

        const updateDimensions = () => {
            if (!viewport || !track || !slides.length) return;
            const styles = getComputedStyle(projectCarousel);
            const gap = Number.parseFloat(styles.getPropertyValue('--slide-gap')) || 0;
            const slideWidth = slides[0].offsetWidth;
            const trackHeight = Math.max(...slides.map((slide) => slide.offsetHeight));
            projectCarousel.style.setProperty('--slide-step', `${slideWidth + gap}px`);
            projectCarousel.style.setProperty(
                '--active-offset',
                `${(viewport.clientWidth - slideWidth) / 2}px`
            );
            track.style.height = `${trackHeight}px`;
        };

        const updateSlideStates = () => {
            const nextSlide = normalizeSlide(currentSlide + 1);
            const previousSlide = normalizeSlide(currentSlide - 1);

            slides.forEach((slide, slideIndex) => {
                const isCurrent = slideIndex === currentSlide;
                const isNext = slideIndex === nextSlide;
                const isPrevious = slideIndex === previousSlide;
                slide.classList.toggle('is-active', isCurrent);
                slide.classList.toggle('is-next', isNext);
                slide.classList.toggle('is-previous', isPrevious);
                slide.toggleAttribute('aria-current', isCurrent);
                slide.setAttribute('aria-hidden', String(!isCurrent && !isNext && !isPrevious));

                const selectButton = slide.querySelector('.project-carousel__select');
                if (selectButton) {
                    const isPreview = isNext || isPrevious;
                    selectButton.tabIndex = isPreview ? 0 : -1;
                    selectButton.setAttribute('aria-hidden', String(!isPreview));
                }

                slide.querySelectorAll('video, iframe').forEach((media) => {
                    if (isCurrent) {
                        media.removeAttribute('tabindex');
                    } else {
                        media.setAttribute('tabindex', '-1');
                    }
                });

                if (!isCurrent) {
                    slide.querySelector('video')?.pause();
                }
            });

            if (status) {
                status.textContent = `Showing slide ${currentSlide + 1} of ${slides.length}`;
            }
        };

        const showSlide = (index) => {
            if (!viewport || !track || !slides.length) return;
            const targetSlide = normalizeSlide(index);
            if (targetSlide === currentSlide) {
                updateDimensions();
                return;
            }
            if (isAnimating) return;

            viewport.scrollLeft = 0;
            const oldSlide = currentSlide;
            const movingForward = targetSlide === normalizeSlide(oldSlide + 1);
            const wrappingSlide = slides[
                movingForward
                    ? normalizeSlide(oldSlide - 1)
                    : normalizeSlide(oldSlide + 1)
            ];

            wrappingSlide.classList.add('is-jumping');
            wrappingSlide.getBoundingClientRect();
            currentSlide = targetSlide;
            updateSlideStates();
            wrappingSlide.getBoundingClientRect();
            requestAnimationFrame(() => wrappingSlide.classList.remove('is-jumping'));

            isAnimating = true;
            window.clearTimeout(animationTimer);
            animationTimer = window.setTimeout(() => {
                isAnimating = false;
            }, 575);
        };

        previousButton?.addEventListener('click', () => showSlide(currentSlide - 1));
        nextButton?.addEventListener('click', () => showSlide(currentSlide + 1));
        slides.forEach((slide, slideIndex) => {
            slide.querySelector('.project-carousel__select')?.addEventListener('click', () => {
                showSlide(slideIndex);
            });
        });

        projectCarousel.tabIndex = 0;
        projectCarousel.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                showSlide(currentSlide - 1);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                showSlide(currentSlide + 1);
            }
        });

        onSwipe(projectCarousel, (step) => showSlide(currentSlide + step));

        const refreshLayout = () => {
            slides.forEach((slide) => slide.classList.add('is-jumping'));
            updateDimensions();
            track?.getBoundingClientRect();
            requestAnimationFrame(() => {
                slides.forEach((slide) => slide.classList.remove('is-jumping'));
            });
        };

        updateSlideStates();
        refreshLayout();
        window.addEventListener('resize', refreshLayout);
        window.addEventListener('load', refreshLayout, { once: true });
        document.fonts?.ready.then(refreshLayout);
    }

    // Keep links to landing pages usable alongside the disclosure buttons.
    const nav = document.querySelector('header nav');
    if (nav) {
        const mobile = window.matchMedia('(max-width: 900px)');
        const expanded = (button) => button.getAttribute('aria-expanded') === 'true';
        const setExpanded = (button, open) => button.setAttribute('aria-expanded', String(open));
        const addToggle = (list, id, label, className) => {
            list.id = id;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = className;
            button.setAttribute('aria-label', label);
            button.setAttribute('aria-controls', id);
            setExpanded(button, false);
            list.before(button);
            return button;
        };

        const menu = addToggle(nav.querySelector('ul'), 'main-menu', 'Menu', 'main-menu-toggle');
        const submenus = Array.from(nav.querySelectorAll('.dropdown'), (item, index) => {
            const link = item.querySelector('a');
            const toggle = addToggle(item.querySelector('ul'), 'submenu-' + index, link.textContent + ' menu', 'season-menu-toggle');
            // Each season, including the landing page, is available in the expanded list.
            link.addEventListener('click', (event) => {
                if (mobile.matches && item.querySelector('ul a').href === link.href) {
                    event.preventDefault();
                    toggle.click();
                }
            });
            let openedOnHover = false;
            item.addEventListener('pointerenter', (event) => {
                if (mobile.matches || event.pointerType !== 'mouse' || expanded(toggle)) return;
                openedOnHover = true;
                setExpanded(toggle, true);
            });
            item.addEventListener('pointerleave', () => {
                if (openedOnHover) setExpanded(toggle, false);
                openedOnHover = false;
            });
            toggle.addEventListener('click', () => {
                setExpanded(toggle, openedOnHover || !expanded(toggle));
                openedOnHover = false;
            });
            return toggle;
        });

        const closeOutside = (target) => {
            // Collapsing the list on pointerdown would move the link under a finger.
            if (mobile.matches && nav.contains(target)) return;
            for (const toggle of [...submenus, menu]) {
                if (!toggle.parentElement.contains(target)) setExpanded(toggle, false);
            }
        };
        menu.addEventListener('click', () => {
            submenus.forEach((toggle) => setExpanded(toggle, false));
            setExpanded(menu, !expanded(menu));
        });
        nav.querySelectorAll('a').forEach((link) => {
            if (link.getAttribute('href') === currentPage && !link.parentElement.classList.contains('dropdown')) {
                link.setAttribute('aria-current', 'page');
            }
        });
        document.addEventListener('pointerdown', (event) => closeOutside(event.target));
        document.addEventListener('focusin', (event) => closeOutside(event.target));
        document.addEventListener('keydown', (event) => {
            if (event.key !== 'Escape') return;
            const active = [...submenus, menu].find(expanded);
            if (active) {
                setExpanded(active, false);
                active.focus();
            }
        });
        mobile.addEventListener('change', () => closeOutside(null));
        window.addEventListener('pageshow', () => closeOutside(null));
        window.addEventListener('pagehide', () => closeOutside(null));
    }

    // Animate on entry once. Content stays visible without JavaScript or motion.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if ('IntersectionObserver' in window && !reducedMotion.matches) {
        const entrances = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('entered');
                entrances.unobserve(entry.target);
            }
        });
        document.querySelectorAll(
            '.home-block, .season-feature, .content-section > .container, .donate-layout > section, .photo-sheet, .resource-card'
        ).forEach((element) => entrances.observe(element));
    }

    // Home and season galleries share touch, keyboard and playback controls.
    document.querySelectorAll('.moments-gallery, .season-gallery').forEach((gallery) => {
        const slides = Array.from(gallery.querySelectorAll('.moments-slide, .gallery-slide'));
        const caption = gallery.querySelector('.moments-caption, .gallery-caption');
        const thumbs = gallery.querySelector('.moments-thumbs');
        const count = gallery.querySelector('.moments-count');
        const previous = gallery.querySelector('.moments-control--previous, .gallery-prev');
        const next = gallery.querySelector('.moments-control--next, .gallery-next');
        if (!slides.length) return;

        const play = document.createElement('button');
        play.type = 'button';
        play.className = 'gallery-play';
        next.after(play);
        let current = 0;
        let playing = !reducedMotion.matches;
        let visible = true;
        let timer;

        const show = (index) => {
            current = (index + slides.length) % slides.length;
            slides.forEach((slide, i) => {
                slide.setAttribute('aria-hidden', String(current !== i));
                thumbs?.children[i].setAttribute('aria-current', String(current === i));
            });
            if (count) count.textContent = (current + 1) + ' / ' + slides.length;
            caption.textContent = slides[current].dataset.caption;
        };

        const updatePlayback = () => {
            clearInterval(timer);
            play.textContent = playing ? '❚❚' : '▶';
            play.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
            caption.setAttribute('aria-live', playing ? 'off' : 'polite');
            if (playing && visible && !document.hidden) {
                timer = setInterval(() => show(current + 1), thumbs ? 5000 : 8000);
            }
        };

        const choose = (index) => {
            playing = false;
            updatePlayback();
            show(index);
        };

        if (thumbs) {
            slides.forEach((slide, i) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.setAttribute('aria-label', 'Show photo ' + (i + 1) + ': ' + slide.dataset.caption);
                const image = slide.querySelector('img').cloneNode();
                image.alt = '';
                button.append(image);
                button.addEventListener('click', () => choose(i));
                thumbs.append(button);
            });
        }
        previous.addEventListener('click', () => choose(current - 1));
        next.addEventListener('click', () => choose(current + 1));
        onSwipe(gallery.querySelector('.moments-window, .gallery-window'), (step) => choose(current + step));
        play.addEventListener('click', () => {
            playing = !playing;
            updatePlayback();
        });
        gallery.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') choose(current - 1);
            if (event.key === 'ArrowRight') choose(current + 1);
        });
        reducedMotion.addEventListener('change', () => {
            playing = !reducedMotion.matches;
            updatePlayback();
        });
        document.addEventListener('visibilitychange', updatePlayback);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                updatePlayback();
            }).observe(gallery);
        }
        show(0);
        updatePlayback();
    });

    // UNEARTHED title mining sequence (2025-2026 page)
    const miningWord = document.querySelector('.earth-theme');
    if (miningWord) {
        const letters = Array.from(miningWord.querySelectorAll('.mined-letter'));
        const pickaxe = miningWord.querySelector('.mining-pickaxe');
        if (letters.length) {
            const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            const parseDuration = (value) => {
                const trimmed = value.trim();
                if (!trimmed) return null;
                if (trimmed.endsWith('ms')) {
                    const ms = Number.parseFloat(trimmed);
                    return Number.isFinite(ms) ? ms : null;
                }
                if (trimmed.endsWith('s')) {
                    const seconds = Number.parseFloat(trimmed);
                    return Number.isFinite(seconds) ? seconds * 1000 : null;
                }
                const fallback = Number.parseFloat(trimmed);
                return Number.isFinite(fallback) ? fallback : null;
            };
            const slotDuration = parseDuration(
                getComputedStyle(miningWord).getPropertyValue('--mine-slot-duration')
            ) || 1100;
            const resetPause = 200;
            const pickaxeAngles = [-25, 20, -85, 85, -160, 160, -5, 175, 35];
            const pickaxeScales = [0.92, 0.9, 0.85, 0.85, 0.92, 0.92, 0.88, 0.88, 0.86];
            let index = 0;
            let activeIndex = 0;
            let miningTimer = null;
            let resetTimer = null;

            const clearTimers = () => {
                if (miningTimer) {
                    window.clearTimeout(miningTimer);
                    miningTimer = null;
                }
                if (resetTimer) {
                    window.clearTimeout(resetTimer);
                    resetTimer = null;
                }
            };

            const resetLetters = () => {
                letters.forEach((letter) => {
                    letter.classList.remove('is-mining');
                });
            };

            const positionPickaxe = (letter, idx) => {
                if (!pickaxe) return;
                const letterRect = letter.getBoundingClientRect();
                const containerRect = miningWord.getBoundingClientRect();
                const x = letterRect.left - containerRect.left + letterRect.width / 2;
                const y = letterRect.top - containerRect.top + letterRect.height * 0.2;
                pickaxe.style.setProperty('--pickaxe-x', `${x}px`);
                pickaxe.style.setProperty('--pickaxe-y', `${y}px`);
                pickaxe.style.setProperty('--pickaxe-rot', `${pickaxeAngles[idx % pickaxeAngles.length]}deg`);
                pickaxe.style.setProperty('--pickaxe-scale', `${pickaxeScales[idx % pickaxeScales.length]}`);
            };

            const swingPickaxe = () => {
                if (!pickaxe) return;
                pickaxe.classList.remove('is-mining');
                void pickaxe.offsetWidth;
                pickaxe.classList.add('is-mining');
            };

            const mineNext = () => {
                const letter = letters[index];
                activeIndex = index;
                positionPickaxe(letter, index);
                swingPickaxe();
                letter.classList.add('is-mining');
                miningTimer = window.setTimeout(() => {
                    letter.classList.remove('is-mining');
                    index += 1;
                    if (index >= letters.length) {
                        index = 0;
                        resetTimer = window.setTimeout(() => {
                            resetLetters();
                            mineNext();
                        }, resetPause);
                    } else {
                        mineNext();
                    }
                }, slotDuration);
            };

            const startMining = () => {
                clearTimers();
                resetLetters();
                if (pickaxe) {
                    pickaxe.classList.remove('is-mining');
                }
                if (reduceMotionQuery.matches) {
                    if (pickaxe) {
                        pickaxe.classList.add('is-hidden');
                    }
                    return;
                }
                if (pickaxe) {
                    pickaxe.classList.remove('is-hidden');
                }
                index = 0;
                activeIndex = 0;
                mineNext();
            };

            const handleResize = () => {
                if (reduceMotionQuery.matches || !pickaxe) return;
                const letter = letters[activeIndex] || letters[0];
                if (letter) {
                    positionPickaxe(letter, activeIndex);
                }
            };

            startMining();
            window.addEventListener('resize', handleResize);

            if (typeof reduceMotionQuery.addEventListener === 'function') {
                reduceMotionQuery.addEventListener('change', startMining);
            } else if (typeof reduceMotionQuery.addListener === 'function') {
                reduceMotionQuery.addListener(startMining);
            }
        }
    }

    const beeScene = document.querySelector('.bio-theme-graphics');
    const hiveEntrance = beeScene?.querySelector('.hive-entrance');
    if (beeScene && hiveEntrance) {
        const funnyBee = beeScene.querySelector('.bee--funny');
        const flightConfigs = [
            {
                bee: beeScene.querySelector('.bee--one'),
                flower: beeScene.querySelector('.flower-patch--far .flower--two .flower-bloom'),
                duration: 5200,
                rest: 1900,
                hiveRest: 850,
                delay: 0,
                lift: 0.58,
                controlOne: 0.18,
                controlTwo: 0.76,
                edgeRoute: true
            },
            {
                bee: beeScene.querySelector('.bee--two'),
                flower: beeScene.querySelector('.flower-patch--far .flower--one .flower-bloom'),
                duration: 4800,
                rest: 2200,
                hiveRest: 1100,
                delay: 1300,
                lift: 0.44,
                controlOne: 0.25,
                controlTwo: 0.82,
                edgeRoute: true
            },
            {
                bee: beeScene.querySelector('.bee--three'),
                flower: beeScene.querySelector('.flower-patch--near .flower--three .flower-bloom'),
                duration: 3900,
                rest: 1700,
                hiveRest: 700,
                delay: 2500,
                lift: 0.11,
                controlOne: 0.2,
                controlTwo: 0.72,
                groundRoute: true
            }
        ].filter(({ bee, flower }) => bee && flower);
        const animatedBees = [
            ...flightConfigs.map(({ bee }) => bee),
            funnyBee
        ].filter(Boolean);

        if (animatedBees.length) {
            const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            const activeAnimations = new Set();
            let flightRun = 0;
            let resizeTimer = null;

            const wait = (duration) => new Promise((resolve) => {
                window.setTimeout(resolve, duration);
            });

            const pointAtCenter = (element) => {
                const sceneRect = beeScene.getBoundingClientRect();
                const rect = element.getBoundingClientRect();
                return {
                    x: rect.left - sceneRect.left + rect.width / 2,
                    y: rect.top - sceneRect.top + rect.height / 2
                };
            };

            const pointOnFlower = (flower, bee) => {
                const sceneRect = beeScene.getBoundingClientRect();
                const flowerRect = flower.getBoundingClientRect();
                const size = Number.parseFloat(
                    getComputedStyle(bee).getPropertyValue('--bee-size')
                ) || 1;
                const beeHeight = bee.offsetHeight * size;
                return {
                    x: flowerRect.left - sceneRect.left + flowerRect.width / 2,
                    y: flowerRect.top - sceneRect.top + flowerRect.height * 0.52 - beeHeight * 0.38
                };
            };

            const cubicPoint = (start, controlOne, controlTwo, end, progress) => {
                const inverse = 1 - progress;
                return {
                    x: inverse ** 3 * start.x
                        + 3 * inverse ** 2 * progress * controlOne.x
                        + 3 * inverse * progress ** 2 * controlTwo.x
                        + progress ** 3 * end.x,
                    y: inverse ** 3 * start.y
                        + 3 * inverse ** 2 * progress * controlOne.y
                        + 3 * inverse * progress ** 2 * controlTwo.y
                        + progress ** 3 * end.y
                };
            };

            const cubicTangent = (start, controlOne, controlTwo, end, progress) => {
                const inverse = 1 - progress;
                return {
                    x: 3 * inverse ** 2 * (controlOne.x - start.x)
                        + 6 * inverse * progress * (controlTwo.x - controlOne.x)
                        + 3 * progress ** 2 * (end.x - controlTwo.x),
                    y: 3 * inverse ** 2 * (controlOne.y - start.y)
                        + 6 * inverse * progress * (controlTwo.y - controlOne.y)
                        + 3 * progress ** 2 * (end.y - controlTwo.y)
                };
            };

            const beeTransform = (bee, point, tangent, flightScale) => {
                const movingRight = tangent.x >= 0;
                const rawAngle = movingRight
                    ? Math.atan2(tangent.y, Math.max(tangent.x, 0.01)) * 180 / Math.PI
                    : -Math.atan2(tangent.y, Math.max(-tangent.x, 0.01)) * 180 / Math.PI;
                const angle = Math.max(-32, Math.min(32, rawAngle));
                const facing = movingRight ? 1 : -1;
                const size = Number.parseFloat(
                    getComputedStyle(bee).getPropertyValue('--bee-size')
                ) || 1;
                return `translate(${point.x}px, ${point.y}px) translate(-50%, -50%) rotate(${angle}deg) scaleX(${facing}) scale(${flightScale * size})`;
            };

            const buildFlightFrames = (start, end, config, enteringHive) => {
                const sceneRect = beeScene.getBoundingClientRect();
                const sceneHeight = sceneRect.height;
                const lift = sceneHeight * config.lift;
                const distanceX = end.x - start.x;
                const controlOne = {
                    x: start.x + distanceX * config.controlOne,
                    y: start.y - lift * (enteringHive ? 0.82 : 0.68)
                };
                const controlTwo = {
                    x: start.x + distanceX * config.controlTwo,
                    y: end.y - lift * (enteringHive ? 0.58 : 1)
                };
                let segments = [{ start, controlOne, controlTwo, end }];
                let segmentBreaks = [0, 1];

                if (sceneRect.width <= 640 && config.groundRoute) {
                    const size = Number.parseFloat(
                        getComputedStyle(config.bee).getPropertyValue('--bee-size')
                    ) || 1;
                    const beeHeight = config.bee.offsetHeight * size;
                    const groundY = Math.min(
                        sceneHeight - beeHeight / 2 - 5,
                        Math.max(start.y, end.y) + 14
                    );
                    controlOne.y = groundY;
                    controlTwo.y = groundY;
                }

                if (sceneRect.width <= 640 && config.edgeRoute) {
                    const subtitle = document.querySelector('.season-header .container p');
                    const textRange = document.createRange();
                    textRange.selectNodeContents(subtitle);
                    const textRect = textRange.getBoundingClientRect();
                    const size = Number.parseFloat(
                        getComputedStyle(config.bee).getPropertyValue('--bee-size')
                    ) || 1;
                    const beeWidth = config.bee.offsetWidth * size;
                    const leftGate = textRect.left - sceneRect.left - beeWidth / 2 - 8;
                    const rightGate = textRect.right - sceneRect.left + beeWidth / 2 + 8;
                    const aboveText = textRect.top - sceneRect.top - beeWidth * 0.85;
                    const belowText = textRect.bottom - sceneRect.top + beeWidth * 1.1;
                    const firstGate = enteringHive ? rightGate : leftGate;
                    const secondGate = enteringHive ? leftGate : rightGate;
                    const firstBelow = { x: firstGate, y: belowText };
                    const firstAbove = { x: firstGate, y: aboveText };
                    const secondAbove = { x: secondGate, y: aboveText };
                    const secondBelow = { x: secondGate, y: belowText };

                    segments = [
                        {
                            start,
                            controlOne: { x: start.x, y: belowText },
                            controlTwo: { x: firstGate, y: belowText },
                            end: firstBelow
                        },
                        {
                            start: firstBelow,
                            controlOne: { x: firstGate, y: belowText },
                            controlTwo: { x: firstGate, y: aboveText },
                            end: firstAbove
                        },
                        {
                            start: firstAbove,
                            controlOne: { x: sceneRect.width * 0.2, y: aboveText - lift * 0.72 },
                            controlTwo: { x: sceneRect.width * 0.8, y: aboveText - lift * 0.72 },
                            end: secondAbove
                        },
                        {
                            start: secondAbove,
                            controlOne: { x: secondGate, y: aboveText },
                            controlTwo: { x: secondGate, y: belowText },
                            end: secondBelow
                        },
                        {
                            start: secondBelow,
                            controlOne: { x: secondGate, y: belowText },
                            controlTwo: { x: end.x, y: belowText },
                            end
                        }
                    ];
                    segmentBreaks = [0, 0.14, 0.25, 0.75, 0.86, 1];
                }
                const steps = 60;
                const frames = [];

                for (let step = 0; step <= steps; step += 1) {
                    const progress = step / steps;
                    let segmentIndex = segments.length - 1;
                    for (let index = 0; index < segments.length; index += 1) {
                        if (progress <= segmentBreaks[index + 1]) {
                            segmentIndex = index;
                            break;
                        }
                    }
                    const segment = segments[segmentIndex];
                    const segmentStart = segmentBreaks[segmentIndex];
                    const segmentEnd = segmentBreaks[segmentIndex + 1];
                    const segmentProgress = (progress - segmentStart) / (segmentEnd - segmentStart);
                    const point = cubicPoint(
                        segment.start,
                        segment.controlOne,
                        segment.controlTwo,
                        segment.end,
                        segmentProgress
                    );
                    const tangent = cubicTangent(
                        segment.start,
                        segment.controlOne,
                        segment.controlTwo,
                        segment.end,
                        segmentProgress
                    );
                    const edgeProgress = enteringHive
                        ? Math.max(0, (progress - 0.82) / 0.18)
                        : Math.min(1, progress / 0.13);
                    const opacity = enteringHive ? 1 - edgeProgress : edgeProgress;
                    const flightScale = 0.18 + 0.82 * (enteringHive ? 1 - edgeProgress : edgeProgress);
                    frames.push({
                        offset: progress,
                        opacity,
                        transform: beeTransform(config.bee, point, tangent, flightScale)
                    });
                }

                return frames;
            };

            const buildFunnyFlightFrames = () => {
                const sceneRect = beeScene.getBoundingClientRect();
                const entrance = pointAtCenter(hiveEntrance);
                const center = {
                    x: sceneRect.width * 0.55,
                    y: sceneRect.height * 0.39
                };
                const radiusX = sceneRect.width * 0.32;
                const radiusY = sceneRect.height * 0.22;
                const startAngle = Math.PI * 0.75;
                const loopStart = {
                    x: center.x + Math.cos(startAngle) * radiusX,
                    y: center.y + Math.sin(startAngle) * radiusY
                };
                const exitControlOne = {
                    x: entrance.x + sceneRect.width * 0.05,
                    y: entrance.y - sceneRect.height * 0.02
                };
                const exitControlTwo = {
                    x: loopStart.x + sceneRect.width * 0.06,
                    y: loopStart.y + sceneRect.height * 0.14
                };
                const returnControlOne = {
                    x: loopStart.x - sceneRect.width * 0.08,
                    y: loopStart.y - sceneRect.height * 0.13
                };
                const returnControlTwo = {
                    x: entrance.x + sceneRect.width * 0.08,
                    y: entrance.y - sceneRect.height * 0.16
                };
                const steps = 120;
                const frames = [];

                for (let step = 0; step <= steps; step += 1) {
                    const progress = step / steps;
                    let point;
                    let tangent;
                    let opacity = 1;
                    let flightScale = 1;

                    if (progress <= 0.18) {
                        const routeProgress = progress / 0.18;
                        point = cubicPoint(
                            entrance,
                            exitControlOne,
                            exitControlTwo,
                            loopStart,
                            routeProgress
                        );
                        tangent = cubicTangent(
                            entrance,
                            exitControlOne,
                            exitControlTwo,
                            loopStart,
                            routeProgress
                        );
                        const emergeProgress = Math.min(1, routeProgress / 0.32);
                        opacity = emergeProgress;
                        flightScale = 0.18 + emergeProgress * 0.82;
                    } else if (progress <= 0.8) {
                        const loopProgress = (progress - 0.18) / 0.62;
                        const angle = startAngle + loopProgress * Math.PI * 4;
                        point = {
                            x: center.x + Math.cos(angle) * radiusX,
                            y: center.y + Math.sin(angle) * radiusY + Math.sin(angle * 3) * 5
                        };
                        tangent = {
                            x: -Math.sin(angle) * radiusX,
                            y: Math.cos(angle) * radiusY
                        };
                    } else {
                        const routeProgress = (progress - 0.8) / 0.2;
                        point = cubicPoint(
                            loopStart,
                            returnControlOne,
                            returnControlTwo,
                            entrance,
                            routeProgress
                        );
                        tangent = cubicTangent(
                            loopStart,
                            returnControlOne,
                            returnControlTwo,
                            entrance,
                            routeProgress
                        );
                        const enterProgress = Math.max(0, (routeProgress - 0.72) / 0.28);
                        opacity = 1 - enterProgress;
                        flightScale = 1 - enterProgress * 0.82;
                    }

                    frames.push({
                        offset: progress,
                        opacity,
                        transform: beeTransform(funnyBee, point, tangent, flightScale)
                    });
                }

                return frames;
            };

            const fly = async (bee, start, end, config, enteringHive, run) => {
                const previousAnimation = bee.flightAnimation;
                const animation = bee.animate(
                    buildFlightFrames(start, end, config, enteringHive),
                    { duration: config.duration, easing: 'linear', fill: 'forwards' }
                );
                bee.flightAnimation = animation;
                activeAnimations.add(animation);
                previousAnimation?.cancel();

                try {
                    await animation.finished;
                    return run === flightRun;
                } catch {
                    return false;
                } finally {
                    activeAnimations.delete(animation);
                }
            };

            const runBee = async (config, run) => {
                await wait(config.delay);
                while (run === flightRun && !reduceMotionQuery.matches) {
                    config.bee.classList.remove('is-resting');
                    const leftHive = await fly(
                        config.bee,
                        pointAtCenter(hiveEntrance),
                        pointOnFlower(config.flower, config.bee),
                        config,
                        false,
                        run
                    );
                    if (!leftHive || run !== flightRun) return;

                    config.bee.classList.add('is-resting');
                    await wait(config.rest);
                    if (run !== flightRun) return;

                    config.bee.classList.remove('is-resting');
                    const enteredHive = await fly(
                        config.bee,
                        pointOnFlower(config.flower, config.bee),
                        pointAtCenter(hiveEntrance),
                        config,
                        true,
                        run
                    );
                    if (!enteredHive || run !== flightRun) return;

                    await wait(config.hiveRest);
                }
            };

            const runFunnyBee = async (run) => {
                if (!funnyBee) return;
                await wait(1800);
                while (run === flightRun && !reduceMotionQuery.matches) {
                    const previousAnimation = funnyBee.flightAnimation;
                    const animation = funnyBee.animate(
                        buildFunnyFlightFrames(),
                        { duration: 32000, easing: 'linear', fill: 'forwards' }
                    );
                    funnyBee.flightAnimation = animation;
                    activeAnimations.add(animation);
                    previousAnimation?.cancel();

                    try {
                        await animation.finished;
                    } catch {
                        return;
                    } finally {
                        activeAnimations.delete(animation);
                    }

                    if (run !== flightRun) return;
                    await wait(3500);
                }
            };

            const showReducedMotionScene = () => {
                flightConfigs.forEach((config) => {
                    const point = pointOnFlower(config.flower, config.bee);
                    config.bee.style.opacity = '1';
                    config.bee.style.transform = beeTransform(config.bee, point, { x: 1, y: 0 }, 1);
                    config.bee.classList.add('is-resting');
                });
                if (funnyBee) {
                    const point = pointAtCenter(hiveEntrance);
                    point.y -= funnyBee.offsetHeight * 0.55;
                    funnyBee.style.opacity = '1';
                    funnyBee.style.transform = beeTransform(funnyBee, point, { x: 1, y: 0 }, 1);
                    funnyBee.classList.add('is-resting');
                }
            };

            const startBeeFlights = () => {
                flightRun += 1;
                const run = flightRun;
                activeAnimations.forEach((animation) => animation.cancel());
                activeAnimations.clear();
                beeScene.classList.add('bee-flight-ready');

                animatedBees.forEach((bee) => {
                    bee.flightAnimation = null;
                    bee.classList.remove('is-resting');
                    bee.style.opacity = '0';
                    bee.style.transform = 'none';
                });

                if (reduceMotionQuery.matches) {
                    showReducedMotionScene();
                    return;
                }

                flightConfigs.forEach((config) => {
                    runBee(config, run);
                });
                runFunnyBee(run);
            };

            window.addEventListener('resize', () => {
                window.clearTimeout(resizeTimer);
                resizeTimer = window.setTimeout(startBeeFlights, 180);
            });

            if (typeof reduceMotionQuery.addEventListener === 'function') {
                reduceMotionQuery.addEventListener('change', startBeeFlights);
            } else if (typeof reduceMotionQuery.addListener === 'function') {
                reduceMotionQuery.addListener(startBeeFlights);
            }

            startBeeFlights();
        }
    }

    // World Championship stats counter (donate page)
    const statsCounter = document.querySelector('.stats-counter');
    if (statsCounter) {
        const counters = Array.from(statsCounter.querySelectorAll('.stats-counter__number'));
        if (counters.length) {
            const formatter = new Intl.NumberFormat('en-US');
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const duration = 2200;
            let hasStarted = false;

            const startCounters = () => {
                if (hasStarted) return;
                hasStarted = true;

                const targets = counters.map((counter) => {
                    const rawTarget = counter.getAttribute('data-target') || '0';
                    const target = Number.parseFloat(rawTarget.replace(/[^0-9.-]/g, ''));
                    return Number.isFinite(target) && target > 0 ? target : 0;
                });

                const startTime = performance.now();
                counters.forEach((counter, index) => {
                    const target = targets[index];
                    const setFinal = () => {
                        counter.textContent = formatter.format(target);
                        counter.classList.add('stats-counter__number--done');
                        const item = counter.closest('.stats-counter__item');
                        if (item) {
                            item.classList.add('stats-counter__item--done');
                        }
                    };

                    if (prefersReducedMotion || target === 0) {
                        setFinal();
                        return;
                    }

                    const step = (now) => {
                        const progress = Math.min(1, (now - startTime) / duration);
                        const eased = 1 - Math.pow(1 - progress, 3);
                        const value = Math.round(target * eased);
                        counter.textContent = formatter.format(value);
                        if (progress < 1) {
                            window.requestAnimationFrame(step);
                        } else {
                            setFinal();
                        }
                    };

                    counter.textContent = formatter.format(0);
                    window.requestAnimationFrame(step);
                });
            };

            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            startCounters();
                            observer.disconnect();
                        }
                    });
                }, { threshold: 0.35 });

                observer.observe(statsCounter);
            } else {
                startCounters();
            }
        }
    }
});
