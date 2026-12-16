// These touches are optional. Reading, navigating and opening details work without them.
(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const touchLayout = matchMedia('(hover: none), (pointer: coarse), (max-width: 900px)');
    const prints = document.querySelectorAll(
        '.team-snapshot, .snapshots, .photo-sheet, .season-print, .art-feature, .season-gallery .gallery-window, .moments-window'
    );
    const missions = document.querySelector('.mission-list');
    const scene = document.querySelector('.season-print');
    const visible = new Set();
    let frame = 0;

    function moveRobot(row) {
        if (!row) return;
        const position = row.offsetTop + row.offsetHeight / 2;
        const current = missions.querySelector('.is-current');
        if (row === current && missions.style.getPropertyValue('--robot-y') === position + 'px') return;
        missions.style.setProperty('--robot-y', position + 'px');
        current?.classList.remove('is-current');
        row.classList.add('is-current');
    }

    function paint() {
        frame = 0;
        const height = window.innerHeight;
        // The print starts tilted on entry and turns the other way as it passes the reader.
        if (touchLayout.matches) {
            for (const print of visible) {
                const rect = print.getBoundingClientRect();
                const center = rect.top + rect.height / 2;
                const progress = Math.max(0, Math.min(1, (height * .86 - center) / (height * .48)));
                print.style.setProperty('--turn', progress.toFixed(3));
            }
        }
        if (missions && (touchLayout.matches || !missions.matches(':hover'))) {
            const rect = missions.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > height) return;
            const y = height * .54 - rect.top;
            const row = Array.from(missions.children).find(item => item.offsetTop + item.offsetHeight > y);
            moveRobot(row || missions.lastElementChild);
        }
    }

    function schedule() {
        if (!frame && !reduced.matches && (missions || (touchLayout.matches && visible.size))) {
            frame = requestAnimationFrame(paint);
        }
    }

    if (missions) {
        const point = event => {
            if (!reduced.matches) moveRobot(event.target.closest('li'));
        };
        missions.addEventListener('pointerover', point);
        missions.addEventListener('pointerdown', point);
        missions.addEventListener('pointerleave', schedule);
        if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(missions);
    }

    function playScene() {
        if (!scene || reduced.matches) return;
        scene.classList.remove('playing');
        void scene.offsetWidth;
        scene.classList.add('playing');
    }

    if (scene) {
        const replay = document.createElement('button');
        replay.type = 'button';
        replay.className = 'replay-scene';
        replay.setAttribute('aria-label', 'Replay illustration animation');
        replay.title = 'Replay animation';
        replay.addEventListener('click', playScene);
        scene.append(replay);
    }

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                const print = entry.target;
                if (entry.isIntersecting) visible.add(print);
                else visible.delete(print);
                if (print === scene && entry.intersectionRatio >= .45 && !scene.classList.contains('playing')) {
                    playScene();
                }
            }
            schedule();
        }, { threshold: [0, .45] });
        prints.forEach(print => observer.observe(print));
    } else {
        prints.forEach(print => visible.add(print));
        playScene();
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    reduced.addEventListener('change', schedule);
    touchLayout.addEventListener('change', schedule);
    schedule();
})();
