// auth.js - UPDATED & ENHANCED version for Universal Authentication
const authManager = {
    // Get current user
    getCurrentUser() {
        return window.auth.currentUser;
    },

    // Check if user is logged in
    isLoggedIn() {
        return window.auth.currentUser !== null;
    },

    // Email/Password Registration
    async register(email, password, userData) {
        try {
            console.log('Starting registration for:', email);
            const { createUserWithEmailAndPassword, updateProfile } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js');
            const { doc, setDoc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js');
            
            const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
            const user = userCredential.user;
            
            console.log('User created, updating profile...');
            // Update profile with display name
            await updateProfile(user, {
                displayName: userData.name
            });
            
            console.log('Adding user data to Firestore...');
            // Add user data to Firestore
            await setDoc(doc(window.db, 'users', user.uid), {
                ...userData,
                email: user.email,
                createdAt: serverTimestamp(),
                lastLogin: serverTimestamp(),
                uid: user.uid
            });
            
            console.log('Registration successful!');
            
            // Store user info for global access
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userName', userData.name);
            localStorage.setItem('userEmail', user.email);
            
            return { success: true, user };
        } catch (error) {
            console.error('Registration error:', error);
            let errorMessage = error.message;
            
            // More specific error messages
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = 'This email is already registered. Please use a different email or login.';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'Password is too weak. Please use a stronger password.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address. Please check your email.';
            }
            
            return { success: false, error: errorMessage };
        }
    },

    // Email/Password Login
    async login(email, password) {
        try {
            console.log('Attempting login for:', email);
            const { signInWithEmailAndPassword } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js');
            const { doc, updateDoc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js');
            
            const userCredential = await signInWithEmailAndPassword(window.auth, email, password);
            const user = userCredential.user;
            
            console.log('Login successful, updating last login...');
            // Update last login timestamp
            await updateDoc(doc(window.db, 'users', user.uid), {
                lastLogin: serverTimestamp()
            });
            
            // Get user data for global access
            const { getDoc } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js');
            const userDoc = await getDoc(doc(window.db, 'users', user.uid));
            
            if (userDoc.exists()) {
                const userData = userDoc.data();
                localStorage.setItem('userType', userData.userType || 'customer');
                localStorage.setItem('userName', user.displayName || userData.name || user.email);
            }
            
            // Store basic auth info
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userEmail', user.email);
            
            return { success: true, user };
        } catch (error) {
            console.error('Login error:', error);
            let errorMessage = error.message;
            
            // More specific error messages
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'No account found with this email. Please register first.';
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = 'Incorrect password. Please try again.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address.';
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = 'Too many failed attempts. Please try again later.';
            }
            
            return { success: false, error: errorMessage };
        }
    },

    // Google Authentication
    async loginWithGoogle() {
        try {
            console.log('Starting Google authentication...');
            const { GoogleAuthProvider, signInWithPopup } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js');
            const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js');
            
            const provider = new GoogleAuthProvider();
            // Add scopes if needed
            provider.addScope('email');
            provider.addScope('profile');
            
            const userCredential = await signInWithPopup(window.auth, provider);
            const user = userCredential.user;
            
            console.log('Google auth successful, checking user data...');
            // Check if user exists in Firestore
            const userDoc = await getDoc(doc(window.db, 'users', user.uid));
            
            if (!userDoc.exists()) {
                console.log('Creating new user document for Google user...');
                // Create new user document
                await setDoc(doc(window.db, 'users', user.uid), {
                    name: user.displayName,
                    email: user.email,
                    userType: 'customer', // Default type
                    createdAt: serverTimestamp(),
                    lastLogin: serverTimestamp(),
                    profilePhoto: user.photoURL,
                    newsletterSubscribed: false,
                    uid: user.uid
                });
                
                localStorage.setItem('userType', 'customer');
            } else {
                console.log('Updating last login for existing user...');
                // Update last login
                await updateDoc(doc(window.db, 'users', user.uid), {
                    lastLogin: serverTimestamp()
                });
                
                const userData = userDoc.data();
                localStorage.setItem('userType', userData.userType || 'customer');
            }
            
            // Store user info for global access
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userName', user.displayName || user.email);
            localStorage.setItem('userEmail', user.email);
            
            console.log('Google authentication completed successfully');
            return { success: true, user };
        } catch (error) {
            console.error('Google login error:', error);
            let errorMessage = error.message;
            
            // More specific error messages
            if (error.code === 'auth/popup-blocked') {
                errorMessage = 'Popup was blocked by your browser. Please allow popups for this site.';
            } else if (error.code === 'auth/popup-closed-by-user') {
                errorMessage = 'Sign-in was cancelled.';
            } else if (error.code === 'auth/unauthorized-domain') {
                errorMessage = 'This domain is not authorized. Please check Firebase console settings.';
            }
            
            return { success: false, error: errorMessage };
        }
    },

    // Password Reset
    async resetPassword(email) {
        try {
            const { sendPasswordResetEmail } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js');
            await sendPasswordResetEmail(window.auth, email);
            return { success: true };
        } catch (error) {
            console.error('Password reset error:', error);
            let errorMessage = error.message;
            
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'No account found with this email address.';
            }
            
            return { success: false, error: errorMessage };
        }
    },

    // Enhanced Logout - Universal
    async logout() {
        try {
            const { signOut } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js');
            await signOut(window.auth);
            
            // Clear all stored data
            localStorage.removeItem('userType');
            localStorage.removeItem('isAdmin');
            localStorage.removeItem('userLoggedIn');
            localStorage.removeItem('userName');
            localStorage.removeItem('userEmail');
            
            console.log('User logged out successfully');
            return { success: true };
        } catch (error) {
            console.error('Logout error:', error);
            return { success: false, error: error.message };
        }
    },

    // Admin Login (Updated with specified credentials)
    async adminLogin(username, password) {
        // Admin credentials
        const adminCredentials = {
            username: 'admin123',
            password: 'admin@123'
        };
        
        if (username === adminCredentials.username && password === adminCredentials.password) {
            // Set admin flag in localStorage
            localStorage.setItem('isAdmin', 'true');
            localStorage.setItem('userType', 'admin');
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userName', 'Administrator');
            
            return { success: true };
        } else {
            return { success: false, error: 'Invalid admin credentials' };
        }
    },
    // Get user display name for UI
    getUserDisplayName() {
        return localStorage.getItem('userName') || 'User';
    },

    // Check if user is admin
    isAdmin() {
        return localStorage.getItem('isAdmin') === 'true';
    },

    // Get user type
    getUserType() {
        return localStorage.getItem('userType') || 'customer';
    },

    // Initialize auth state on page load
    initializeAuthState() {
        const user = this.getCurrentUser();
        if (user) {
            // User is signed in, ensure localStorage is updated
            if (!localStorage.getItem('userLoggedIn')) {
                localStorage.setItem('userLoggedIn', 'true');
                localStorage.setItem('userEmail', user.email);
                
                // Try to get display name from Firestore if not in localStorage
                if (!localStorage.getItem('userName')) {
                    this.fetchUserData(user.uid);
                }
            }
        } else {
            // User is signed out, ensure localStorage is cleared
            if (localStorage.getItem('userLoggedIn')) {
                this.clearLocalStorage();
            }
        }
    },

    // Fetch user data from Firestore
    async fetchUserData(uid) {
        try {
            const { doc, getDoc } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js');
            const userDoc = await getDoc(doc(window.db, 'users', uid));
            
            if (userDoc.exists()) {
                const userData = userDoc.data();
                localStorage.setItem('userType', userData.userType || 'customer');
                localStorage.setItem('userName', userData.name || userData.email);
            }
        } catch (error) {
            console.error('Error fetching user data:', error);
        }
    },

    // Clear all local storage
    clearLocalStorage() {
        localStorage.removeItem('userType');
        localStorage.removeItem('isAdmin');
        localStorage.removeItem('userLoggedIn');
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
    },

    // Check if page requires authentication
    requiresAuth(page) {
        const protectedPages = ['marketplace.html', 'events.html'];
        return protectedPages.includes(page);
    },

    // Redirect to login if not authenticated
    redirectToLogin(currentPage) {
        const returnUrl = encodeURIComponent(window.location.href);
        window.location.href = `login.html?return=${returnUrl}`;
    }
};

// Enhanced Auth state listener for universal access
window.auth.onAuthStateChanged(async (user) => {
    console.log('Auth state changed:', user ? 'User signed in' : 'User signed out');
    
    try {
        if (user) {
            // User is signed in
            console.log('User details:', user.email, user.uid, user.displayName);
            
            // Get additional user data from Firestore
            const { doc, getDoc } = await import('https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js');
            const userDoc = await getDoc(doc(window.db, 'users', user.uid));
            
            if (userDoc.exists()) {
                const userData = userDoc.data();
                localStorage.setItem('userType', userData.userType || 'customer');
                localStorage.setItem('userName', user.displayName || userData.name || user.email);
                console.log('User type:', userData.userType);
            }
            
            // Ensure auth state is stored
            localStorage.setItem('userLoggedIn', 'true');
            localStorage.setItem('userEmail', user.email);
            
            // Update UI globally
            updateAuthUI(user);
            
        } else {
            // User is signed out
            authManager.clearLocalStorage();
            updateAuthUI(null);
            
            // Check if we're on a protected page
            const currentPage = window.location.pathname.split('/').pop();
            if (authManager.requiresAuth(currentPage)) {
                authManager.redirectToLogin(currentPage);
            }
        }
    } catch (error) {
        console.error('Error in auth state change:', error);
        updateAuthUI(null);
    }
});

// Enhanced Update navigation based on auth state - UNIVERSAL
function updateAuthUI(user) {
    const navAuth = document.getElementById('navAuth');
    const navUser = document.getElementById('navUser');
    const userName = document.getElementById('userName');
    
    console.log('Updating auth UI for user:', user);
    
    if (navAuth && navUser) {
        if (user) {
            navAuth.style.display = 'none';
            navUser.style.display = 'flex';
            if (userName) {
                userName.textContent = authManager.getUserDisplayName();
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

// Initialize auth state when script loads
document.addEventListener('DOMContentLoaded', function() {
    authManager.initializeAuthState();
    
    // Update UI immediately based on current state
    const user = authManager.getCurrentUser();
    updateAuthUI(user);
    
    // Check if we need to redirect from protected pages
    const currentPage = window.location.pathname.split('/').pop();
    if (authManager.requiresAuth(currentPage) && !user) {
        authManager.redirectToLogin(currentPage);
    }
});

// Make authManager globally available
window.authManager = authManager;

console.log('Enhanced Auth manager initialized - Universal Access Ready');