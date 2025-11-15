// global-auth.js - Universal Auth Manager
class GlobalAuthManager {
    constructor() {
        this.init();
    }

    init() {
        console.log('Global Auth Manager Initializing...');
        
        // Wait for Firebase to be available
        if (typeof auth !== 'undefined') {
            this.setupAuthListener();
        } else {
            // If auth is not available yet, wait for it
            setTimeout(() => {
                if (typeof auth !== 'undefined') {
                    this.setupAuthListener();
                } else {
                    console.error('Firebase auth not available');
                }
            }, 1000);
        }
        
        // Make it globally available
        window.globalAuth = this;
    }

    setupAuthListener() {
        // Auth state listener that works across all pages
        auth.onAuthStateChanged((user) => {
            console.log('Global Auth State Changed:', user ? 'Logged in' : 'Logged out');
            this.handleAuthStateChange(user);
        });
    }

    handleAuthStateChange(user) {
        // Update UI on all pages
        this.updateNavigationUI(user);
        
        // Protect restricted pages
        this.protectRestrictedPages(user);
        
        // Store auth state for cross-page consistency
        if (user) {
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userName', user.displayName || user.email);
            localStorage.setItem('userEmail', user.email);
        } else {
            localStorage.removeItem('userLoggedIn');
            localStorage.removeItem('userName');
            localStorage.removeItem('userEmail');
        }
    }

    updateNavigationUI(user) {
        const navAuth = document.getElementById('navAuth');
        const navUser = document.getElementById('navUser');
        const userName = document.getElementById('userName');
        
        console.log('Updating navigation UI for user:', user);
        console.log('Nav elements found:', { navAuth: !!navAuth, navUser: !!navUser, userName: !!userName });
        
        if (navAuth && navUser) {
            if (user) {
                navAuth.style.display = 'none';
                navUser.style.display = 'flex';
                if (userName) {
                    userName.textContent = user.displayName || user.email || 'User';
                    console.log('Setting user name to:', userName.textContent);
                }
                console.log('UI updated: User is logged in');
            } else {
                navAuth.style.display = 'flex';
                navUser.style.display = 'none';
                console.log('UI updated: User is logged out');
            }
        } else {
            console.log('Navigation elements not found on this page');
        }
    }

    protectRestrictedPages(user) {
        const currentPage = window.location.pathname.split('/').pop();
        const restrictedPages = ['marketplace.html', 'events.html'];
        
        if (restrictedPages.includes(currentPage) && !user) {
            // Redirect to login with return URL
            const returnUrl = encodeURIComponent(window.location.href);
            window.location.href = `login.html?return=${returnUrl}`;
            return;
        }
        
        // Redirect away from auth pages if already logged in
        const authPages = ['login.html', 'register.html'];
        if (authPages.includes(currentPage) && user) {
            window.location.href = 'marketplace.html';
        }
    }

    // Enhanced logout function
    async logout() {
        try {
            console.log('Logging out...');
            
            if (window.authManager && window.authManager.logout) {
                await window.authManager.logout();
            } else {
                // Fallback logout
                await auth.signOut();
                localStorage.removeItem('userType');
                localStorage.removeItem('isAdmin');
                localStorage.removeItem('userLoggedIn');
                localStorage.removeItem('userName');
                localStorage.removeItem('userEmail');
            }
            
            // Force UI update
            this.handleAuthStateChange(null);
            
            // Redirect to home page
            window.location.href = 'index.html';
            
        } catch (error) {
            console.error('Logout error:', error);
            showNotification('Logout failed. Please try again.', 'error');
        }
    }

    // Check if user is logged in
    isLoggedIn() {
        return auth.currentUser !== null;
    }

    // Get current user
    getCurrentUser() {
        return auth.currentUser;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded - initializing Global Auth Manager');
    new GlobalAuthManager();
});