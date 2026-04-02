document.addEventListener('DOMContentLoaded', () => {

    /* =============================================
       1. Sticky Header — glassmorphism on scroll
       ============================================= */
    const header = document.getElementById('header');

    const onScroll = () => {
        header.classList.toggle('scrolled', window.scrollY > 60);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // initial check


    /* =============================================
       2. Mobile Menu Toggle
       ============================================= */
    const mobileMenu   = document.getElementById('mobile-menu');
    const openMenuBtn   = document.getElementById('mobile-menu-btn');
    const closeMenuBtn  = document.getElementById('close-menu-btn');

    function setMenu(open) {
        mobileMenu.classList.toggle('active', open);
        document.body.style.overflow = open ? 'hidden' : '';
    }

    openMenuBtn?.addEventListener('click',  () => setMenu(true));
    closeMenuBtn?.addEventListener('click', () => setMenu(false));

    // Close on link click
    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenu(false));
    });


    /* =============================================
       3. Scroll-Reveal — Intersection Observer
       ============================================= */
    const revealEls = document.querySelectorAll('.reveal');

    const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -60px 0px'
    });

    revealEls.forEach(el => revealObserver.observe(el));


    /* =============================================
       4. Smooth Anchor Scrolling
       ============================================= */
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const id = this.getAttribute('href');
            if (id === '#') return;
            const target = document.querySelector(id);
            if (target) {
                e.preventDefault();
                const offset = header.offsetHeight + 16;
                const top = target.getBoundingClientRect().top + window.scrollY - offset;
                window.scrollTo({ top, behavior: 'smooth' });
            }
        });
    });


    /* =============================================
       5. Experience Cards — Drag-to-scroll with
          momentum / inertia (desktop + touch)
       ============================================= */
    const track = document.querySelector('.scroll-track');
    if (track) {
        let isDown      = false;
        let startX      = 0;
        let scrollStart = 0;
        let velX        = 0;
        let lastX       = 0;
        let lastTime    = 0;
        let rafId       = null;
        const friction  = 0.95;
        const minVel    = 0.3;

        function stopMomentum() {
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        }

        function applyMomentum() {
            if (Math.abs(velX) < minVel) {
                rafId = null;
                track.classList.remove('dragging');
                return;
            }
            track.scrollLeft += velX;
            velX *= friction;
            rafId = requestAnimationFrame(applyMomentum);
        }

        track.addEventListener('mousedown', (e) => {
            stopMomentum();
            isDown = true;
            track.classList.add('dragging');
            track.style.cursor = 'grabbing';
            startX      = e.pageX;
            scrollStart = track.scrollLeft;
            lastX       = e.pageX;
            lastTime    = performance.now();
            velX        = 0;
        });

        const endDrag = () => {
            if (!isDown) return;
            isDown = false;
            track.style.cursor = 'grab';
            if (Math.abs(velX) > minVel) {
                rafId = requestAnimationFrame(applyMomentum);
            } else {
                track.classList.remove('dragging');
            }
        };

        track.addEventListener('mouseup',    endDrag);
        track.addEventListener('mouseleave', endDrag);

        track.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();

            const now  = performance.now();
            const dt   = now - lastTime || 16;
            const dx   = e.pageX - lastX;

            track.scrollLeft = scrollStart - (e.pageX - startX);
            velX = (dx / dt) * -16;

            lastX    = e.pageX;
            lastTime = now;
        });

        track.style.cursor       = 'grab';
        track.style.userSelect   = 'none';
        track.style.webkitUserSelect = 'none';
    }


    /* =============================================
       6. Hero Canvas — Floating Particle Network
       ============================================= */
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;

    const ctx          = canvas.getContext('2d');
    let W, H, particles;
    const PARTICLE_COUNT = 65;
    const MAX_DIST       = 140;   // px — max distance to draw lines between particles

    class Particle {
        constructor() { this.reset(true); }

        reset(randomY = false) {
            this.x       = Math.random() * W;
            this.y       = randomY ? Math.random() * H : H + 10;
            this.r       = Math.random() * 1.5 + 0.4;
            this.vx      = (Math.random() - 0.5) * 0.3;
            this.vy      = -(Math.random() * 0.45 + 0.15);   // drift upward
            this.life    = Math.random();                      // 0–1
            this.maxLife = Math.random() * 0.6 + 0.4;
            this.growing = true;
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;

            if (this.growing) {
                this.life += 0.004;
                if (this.life >= this.maxLife) this.growing = false;
            } else {
                this.life -= 0.003;
                if (this.life <= 0) this.reset();
            }

            // Wrap horizontally
            if (this.x < -10)   this.x = W + 10;
            if (this.x > W + 10) this.x = -10;
        }

        draw() {
            const alpha = Math.min(this.life, 1) * 0.75;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(180,185,255,${alpha})`;
            ctx.fill();
        }
    }

    function resize() {
        W = canvas.width  = canvas.offsetWidth;
        H = canvas.height = canvas.offsetHeight;
    }

    function initParticles() {
        particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
    }

    function drawLines() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx   = particles[i].x - particles[j].x;
                const dy   = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < MAX_DIST) {
                    const alpha = (1 - dist / MAX_DIST)
                                * Math.min(particles[i].life, particles[j].life)
                                * 0.28;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(129,140,248,${alpha})`;
                    ctx.lineWidth   = 0.7;
                    ctx.stroke();
                }
            }
        }
    }

    function animate() {
        ctx.clearRect(0, 0, W, H);
        drawLines();
        particles.forEach(p => { p.update(); p.draw(); });
        requestAnimationFrame(animate);
    }

    resize();
    initParticles();
    animate();
    window.addEventListener('resize', resize, { passive: true });

});
