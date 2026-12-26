// FemCare Dynamic Time-Based Greeting & Hero Ambience Engine

window.GreetingEngine = {
    currentPeriod: null, // 'morning', 'afternoon', 'evening', 'night'

    getPeriodInfo: function() {
        const hour = new Date().getHours();

        if (hour >= 5 && hour < 12) {
            return {
                period: 'morning',
                salutation: 'Good morning',
                subline: "Here's your health overview for today.",
                heroClass: 'hero-morning',
                iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EA580C" stroke-width="2.2"><path d="M12 2v4"></path><path d="M4.93 10.93l2.83-2.83"></path><path d="M2 18h4"></path><path d="M20 18h2"></path><path d="M19.07 10.93l-2.83-2.83"></path><path d="M22 22H2"></path><path d="M8 18a4 4 0 0 1 8 0"></path></svg>`
            };
        } else if (hour >= 12 && hour < 17) {
            return {
                period: 'afternoon',
                salutation: 'Good afternoon',
                subline: "Here's how your health patterns are tracking today.",
                heroClass: 'hero-afternoon',
                iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D97706" stroke-width="2.2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`
            };
        } else if (hour >= 17 && hour < 21) {
            return {
                period: 'evening',
                salutation: 'Good evening',
                subline: "Here's a look at how your day has been progressing.",
                heroClass: 'hero-evening',
                iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DB2777" stroke-width="2.2"><path d="M12 9a4 4 0 0 0-4 4v1h8v-1a4 4 0 0 0-4-4z"></path><line x1="12" y1="3" x2="12" y2="5"></line><line x1="4.22" y1="8.22" x2="5.64" y2="9.64"></line><line x1="19.78" y1="8.22" x2="18.36" y2="9.64"></line><line x1="1" y1="18" x2="23" y2="18"></line><line x1="4" y1="22" x2="20" y2="22"></line></svg>`
            };
        } else {
            return {
                period: 'night',
                salutation: 'Good night',
                subline: "Here's your health summary before you wind down.",
                heroClass: 'hero-night',
                iconSvg: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" stroke-width="2.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path><path d="M18 5v2"></path><path d="M17 6h2"></path></svg>`
            };
        }
    },

    updateGreeting: function() {
        const info = this.getPeriodInfo();
        const greetingEls = document.querySelectorAll('.greeting');
        const heroSection = document.querySelector('.dashboard-hero-editorial');
        const sublineEl = document.getElementById('dashboard-greeting-subline');
        const iconContainer = document.getElementById('greeting-icon-badge');

        let firstName = 'Maya';
        if (window.AuthManager && window.AuthManager.currentUser && window.AuthManager.currentUser.full_name) {
            firstName = window.AuthManager.currentUser.full_name.split(' ')[0];
        }

        const greetingText = `${info.salutation}, ${firstName}`;

        // Smooth text transition
        greetingEls.forEach(el => {
            if (el.textContent !== greetingText) {
                el.style.opacity = '0';
                el.style.transform = 'translateY(6px)';
                el.style.transition = 'opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1), transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)';
                setTimeout(() => {
                    el.textContent = greetingText;
                    el.style.opacity = '1';
                    el.style.transform = 'translateY(0)';
                }, 40);
            }
        });

        if (sublineEl && sublineEl.textContent !== info.subline) {
            sublineEl.textContent = info.subline;
        }

        if (iconContainer) {
            iconContainer.innerHTML = info.iconSvg;
        }

        // Apply hero ambient styling
        if (heroSection) {
            heroSection.classList.remove('hero-morning', 'hero-afternoon', 'hero-evening', 'hero-night');
            heroSection.classList.add(info.heroClass);
        }

        this.currentPeriod = info.period;
    },

    init: function() {
        this.updateGreeting();
        // Check periodically for time boundary transitions
        setInterval(() => {
            this.updateGreeting();
        }, 30000);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.GreetingEngine.init();
});
