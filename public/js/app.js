// public/js/app.js

// Global variables
let currentUser = null;
let authToken = localStorage.getItem('authToken');
let isLoginMode = true;

// DOM elements
const navbar = document.getElementById('navbar');
const navMenu = document.getElementById('nav-menu');
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.section');
const logoutBtn = document.getElementById('logout-btn');

// Modal elements
const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const modalClose = document.getElementById('modal-close');
const authSwitchLink = document.getElementById('auth-switch-link');

const companyModal = document.getElementById('company-modal');
const companyForm = document.getElementById('company-form');
const companyModalClose = document.getElementById('company-modal-close');
const addCompanyBtn = document.getElementById('add-company-btn');

const applicationModal = document.getElementById('application-modal');
const applicationForm = document.getElementById('application-form');
const applicationModalClose = document.getElementById('application-modal-close');

// Button elements
const getStartedBtn = document.getElementById('get-started-btn');
const learnMoreBtn = document.getElementById('learn-more-btn');

// API Base URL
const API_BASE = 'http://localhost:5001/api';

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();

    if (authToken) {
        validateToken();
    } else {
        // still attempt to show public stats but no protected info
        loadStats();
    }
});

function initializeApp() {
    // Load initial data
    loadCompanies();

    // Setup navigation
    setupNavigation();
}

function setupEventListeners() {
    // Navigation toggle
    if (navToggle) navToggle.addEventListener('click', toggleMobileMenu);

    // Navigation links
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            showSection(targetId);
            closeMobileMenu();
        });
    });

    // Auth modal
    if (modalClose) modalClose.addEventListener('click', closeAuthModal);
    if (authSwitchLink) authSwitchLink.addEventListener('click', toggleAuthMode);
    if (authForm) authForm.addEventListener('submit', handleAuth);

    // Company modal
    if (addCompanyBtn) addCompanyBtn.addEventListener('click', showCompanyModal);
    if (companyModalClose) companyModalClose.addEventListener('click', closeCompanyModal);
    if (companyForm) companyForm.addEventListener('submit', handleAddCompany);

    // Application modal
    if (applicationModalClose) applicationModalClose.addEventListener('click', closeApplicationModal);
    if (applicationForm) applicationForm.addEventListener('submit', handleSubmitApplication);

    // Buttons
    if (getStartedBtn) getStartedBtn.addEventListener('click', () => {
        if (authToken) {
            showSection('companies');
        } else {
            showAuthModal();
        }
    });

    if (learnMoreBtn) learnMoreBtn.addEventListener('click', () => {
        showSection('companies');
    });

    // Logout
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
        if (e.target === companyModal) closeCompanyModal();
        if (e.target === applicationModal) closeApplicationModal();
    });
}

function setupNavigation() {
    // Show home section by default
    showSection('home');
}

function toggleMobileMenu() {
    navMenu.classList.toggle('active');
    navToggle.classList.toggle('active');
}

function closeMobileMenu() {
    navMenu.classList.remove('active');
    navToggle.classList.remove('active');
}

function showSection(sectionId) {
    // Hide all sections
    sections.forEach(section => section.classList.remove('active'));

    // Show target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update navigation
    navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
        }
    });

    // Load section-specific data
    if (sectionId === 'applications' && authToken) {
        loadApplications();
    } else if (sectionId === 'profile' && authToken) {
        loadProfile();
    }
}

// Authentication functions
function showAuthModal() {
    if (!authModal) return;
    authModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeAuthModal() {
    if (!authModal) return;
    authModal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function toggleAuthMode(e) {
    e.preventDefault();
    isLoginMode = !isLoginMode;

    const modalTitle = document.getElementById('modal-title');
    const authSubmit = document.getElementById('auth-submit');
    const authSwitchText = document.getElementById('auth-switch-text');
    const nameGroup = document.getElementById('name-group');
    const roleGroup = document.getElementById('role-group');
    const rollGroup = document.getElementById('roll-group');
    const deptGroup = document.getElementById('dept-group');
    const phoneGroup = document.getElementById('phone-group');

    if (isLoginMode) {
        if (modalTitle) modalTitle.textContent = 'Login';
        if (authSubmit) authSubmit.textContent = 'Login';
        if (authSwitchText) authSwitchText.innerHTML = 'Don\'t have an account? <a href="#" id="auth-switch-link">Register</a>';
        if (nameGroup) nameGroup.style.display = 'none';
        if (roleGroup) roleGroup.style.display = 'none';
        if (rollGroup) rollGroup.style.display = 'none';
        if (deptGroup) deptGroup.style.display = 'none';
        if (phoneGroup) phoneGroup.style.display = 'none';
    } else {
        if (modalTitle) modalTitle.textContent = 'Register';
        if (authSubmit) authSubmit.textContent = 'Register';
        if (authSwitchText) authSwitchText.innerHTML = 'Already have an account? <a href="#" id="auth-switch-link">Login</a>';
        if (nameGroup) nameGroup.style.display = 'block';
        if (roleGroup) roleGroup.style.display = 'block';
        if (rollGroup) rollGroup.style.display = 'block';
        if (deptGroup) deptGroup.style.display = 'block';
        if (phoneGroup) phoneGroup.style.display = 'block';
    }

    // Re-attach event listener (safeguard)
    const newSwitch = document.getElementById('auth-switch-link');
    if (newSwitch) newSwitch.addEventListener('click', toggleAuthMode);

    // Clear form
    if (authForm) authForm.reset();
}

async function handleAuth(e) {
    e.preventDefault();

    const formData = new FormData(authForm);
    const data = Object.fromEntries(formData);

    const endpoint = isLoginMode ? '/login' : '/register';

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
            authToken = result.token;
            currentUser = result.user;
            localStorage.setItem('authToken', authToken);

            closeAuthModal();
            updateUIForLoggedInUser();
            showNotification('Authentication successful!', 'success');

            // Redirect to companies section
            showSection('companies');
            loadCompanies();
            loadStats(); // now with token
        } else {
            showNotification(result.error || 'Authentication failed', 'error');
        }
    } catch (error) {
        console.error('Auth error:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

async function validateToken() {
    try {
      const authToken = localStorage.getItem('token');

const response = await fetch(`${API_BASE}/stats`, {
    method: 'GET',
    headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
    }
});


        if (response.ok) {
            // token valid
            // we might need user info - attempt to decode minimal fields from stored currentUser
            // if currentUser not set, try to fetch profile
            if (!currentUser) {
                await loadProfile(); // will set currentUser if profile route returns user info (if implemented)
            } else {
                updateUIForLoggedInUser();
            }
            // load protected data
            loadApplications();
            loadStats();
        } else {
            // token invalid/expired -> logout
            handleLogout();
        }
    } catch (error) {
        console.error('Token validation error:', error);
        handleLogout();
    }
}

function updateUIForLoggedInUser() {
    if (logoutBtn) logoutBtn.style.display = 'block';
    if (addCompanyBtn) {
        if (currentUser && currentUser.role === 'admin') addCompanyBtn.style.display = 'block';
        else addCompanyBtn.style.display = 'none';
    }

    // Load user-specific data
    if (authToken) {
        loadApplications();
        loadProfile();
    }
}

function handleLogout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');

    if (logoutBtn) logoutBtn.style.display = 'none';
    if (addCompanyBtn) addCompanyBtn.style.display = 'none';

    showSection('home');
    showAuthModal();
}

// Company functions
async function loadCompanies() {
    const companiesGrid = document.getElementById('companies-grid');
    if (companiesGrid) companiesGrid.innerHTML = '<div class="loading">Loading companies...</div>';

    try {
        const response = await fetch(`${API_BASE}/companies`);
        const companies = await response.json();

        if (!Array.isArray(companies) || companies.length === 0) {
            if (companiesGrid) companiesGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-building"></i>
                    <h3>No Companies Available</h3>
                    <p>Check back later for new opportunities</p>
                </div>
            `;
            return;
        }

        if (companiesGrid) {
            companiesGrid.innerHTML = companies.map(company => `
                <div class="company-card">
                    <div class="company-header">
                        <div class="company-logo"><i class="fas fa-building"></i></div>
                        <div class="company-info">
                            <h3>${company.name}</h3>
                            <span class="company-package">₹${company.package_offered || 'N/A'} LPA</span>
                        </div>
                    </div>
                    <p class="company-description">${company.description || 'No description available'}</p>
                    <div class="company-details">
                        <div class="detail-item"><i class="fas fa-map-marker-alt"></i><span>${company.location || 'Location not specified'}</span></div>
                        <div class="detail-item"><i class="fas fa-calendar-alt"></i><span>Deadline: ${formatDate(company.application_deadline)}</span></div>
                        <div class="detail-item"><i class="fas fa-clipboard-list"></i><span>${company.requirements || 'No specific requirements'}</span></div>
                    </div>
                    <div class="company-actions">
                        ${authToken && currentUser && currentUser.role === 'student' ? 
                            `<button class="btn btn-primary" onclick="showApplicationModal(${company.id})"><i class="fas fa-paper-plane"></i> Apply Now</button>` : ''
                        }
                        ${authToken && currentUser && currentUser.role === 'admin' ? 
                            `<button class="btn btn-warning btn-sm"><i class="fas fa-edit"></i> Edit</button>
                             <button class="btn btn-danger btn-sm"><i class="fas fa-trash"></i> Delete</button>` : ''
                        }
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading companies:', error);
        if (companiesGrid) companiesGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error Loading Companies</h3>
                <p>Please try again later</p>
            </div>
        `;
    }
}

function showCompanyModal() {
    if (companyModal) {
        companyModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeCompanyModal() {
    if (companyModal) {
        companyModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
    if (companyForm) companyForm.reset();
}

async function handleAddCompany(e) {
    e.preventDefault();

    if (!authToken) {
        showAuthModal();
        return;
    }

    const formData = new FormData(companyForm);
    const data = Object.fromEntries(formData);

    try {
        const response = await fetch(`${API_BASE}/companies`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
            closeCompanyModal();
            loadCompanies();
            showNotification('Company added successfully!', 'success');
        } else {
            showNotification(result.error || 'Failed to add company', 'error');
        }
    } catch (error) {
        console.error('Error adding company:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Application functions
function showApplicationModal(companyId) {
    if (!authToken) {
        showAuthModal();
        return;
    }

    const applyCompanyInput = document.getElementById('apply-company-id');
    if (applyCompanyInput) applyCompanyInput.value = companyId;

    if (applicationModal) {
        applicationModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeApplicationModal() {
    if (applicationModal) {
        applicationModal.classList.remove('active');
        document.body.style.overflow = 'auto';
    }
    if (applicationForm) applicationForm.reset();
}

async function handleSubmitApplication(e) {
    e.preventDefault();

    if (!authToken) {
        showAuthModal();
        return;
    }

    const formData = new FormData(applicationForm);

    try {
        const response = await fetch(`${API_BASE}/applications`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`
            },
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            closeApplicationModal();
            loadApplications();
            showNotification('Application submitted successfully!', 'success');
        } else {
            showNotification(result.error || 'Failed to submit application', 'error');
        }
    } catch (error) {
        console.error('Error submitting application:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

async function loadApplications() {
    if (!authToken) return;

    const applicationsList = document.getElementById('applications-list');
    if (applicationsList) applicationsList.innerHTML = '<div class="loading">Loading applications...</div>';

    try {
        const response = await fetch(`${API_BASE}/applications`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (response.status === 401) {
            handleLogout();
            return;
        }

        const applications = await response.json();

        if (!Array.isArray(applications) || applications.length === 0) {
            if (applicationsList) applicationsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-alt"></i>
                    <h3>No Applications Yet</h3>
                    <p>Start applying to companies to see your applications here</p>
                </div>
            `;
            return;
        }

        if (applicationsList) {
            applicationsList.innerHTML = applications.map(app => `
                <div class="application-card">
                    <div class="application-header">
                        <h3 class="application-company">${app.company_name}</h3>
                        <span class="application-status status-${app.status}">${app.status}</span>
                    </div>
                    <div class="application-details">
                        <div><strong>Applied:</strong> ${formatDate(app.created_at || app.applied_at)}</div>
                        <div><strong>Package:</strong> ₹${app.package_offered || 'Not specified'} LPA</div>
                        ${currentUser && currentUser.role === 'admin' ? `<div><strong>Student:</strong> ${app.student_name} (${app.student_email})</div>` : ''}
                        ${app.resume_path ? `<div><strong>Resume:</strong> <a href="${app.resume_path.startsWith('http') ? app.resume_path : `${API_BASE.replace('/api','')}/${app.resume_path}`}" target="_blank" class="btn btn-sm btn-secondary"><i class="fas fa-download"></i> View Resume</a></div>` : ''}
                    </div>
                    ${currentUser && currentUser.role === 'admin' ? `<div class="company-actions" style="margin-top: 15px;">
                        <button class="btn btn-success btn-sm" onclick="updateApplicationStatus(${app.id}, 'accepted')"><i class="fas fa-check"></i> Accept</button>
                        <button class="btn btn-danger btn-sm" onclick="updateApplicationStatus(${app.id}, 'rejected')"><i class="fas fa-times"></i> Reject</button>
                    </div>` : ''}
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading applications:', error);
        if (applicationsList) applicationsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error Loading Applications</h3>
                <p>Please try again later</p>
            </div>
        `;
    }
}

async function updateApplicationStatus(applicationId, status) {
    try {
        const response = await fetch(`${API_BASE}/applications/${applicationId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status })
        });

        if (response.status === 401) {
            handleLogout();
            return;
        }

        const result = await response.json();
        if (response.ok) {
            loadApplications();
            showNotification(`Application ${status} successfully!`, 'success');
        } else {
            showNotification(result.error || 'Failed to update status', 'error');
        }
    } catch (error) {
        console.error('Error updating application status:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Profile functions
async function loadProfile() {
    if (!authToken) return;
    // Depending on your backend, you might want to create an endpoint /api/me to get full user profile.
    // If backend doesn't have it, we use current stored user (from login/register).
    if (currentUser) {
        renderProfile(currentUser);
        return currentUser;
    }

    // If no currentUser stored but token exists, try to get user from token (decode)
    try {
        // Attempt to decode token payload (not verifying, just reading)
        const parts = authToken.split('.');
        if (parts.length === 3) {
            const payload = JSON.parse(atob(parts[1]));
            currentUser = { id: payload.id, email: payload.email, role: payload.role, name: payload.name || '' };
            renderProfile(currentUser);
            return currentUser;
        }
    } catch (err) {
        console.warn('Could not decode token for profile:', err);
    }
}

function renderProfile(user) {
    const profileContent = document.getElementById('profile-content');
    if (!profileContent) return;

    profileContent.innerHTML = `
        <div class="profile-header">
            <div class="profile-avatar"><i class="fas fa-user"></i></div>
            <div class="profile-info">
                <h3>${user.name || 'User'}</h3>
                <p>${user.role === 'admin' ? 'Administrator' : 'Student'}</p>
            </div>
        </div>
        <div class="profile-details">
            <div class="profile-field"><label>Email</label><span>${user.email || 'N/A'}</span></div>
            <div class="profile-field"><label>Role</label><span>${user.role || 'N/A'}</span></div>
            ${user.role === 'student' ? `
                <div class="profile-field"><label>Roll Number</label><span>Not specified</span></div>
                <div class="profile-field"><label>Department</label><span>Not specified</span></div>
                <div class="profile-field"><label>Phone</label><span>Not specified</span></div>
                <div class="profile-field"><label>CGPA</label><span>Not specified</span></div>
            ` : ''}
        </div>
    `;
}

// Stats functions
async function loadStats() {
    try {
        const headers = {
    'Content-Type': 'application/json'
};

if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
}

const response = await fetch(`${API_BASE}/stats`, { headers });

        if (response.status === 401) {
            // not authorized — don't spam logout if user hasn't tried to log in
            console.warn('Stats unauthorized');
            // we can show public zeros or hide counters
            animateCounter('total-students', 0);
            animateCounter('total-companies', 0);
            animateCounter('total-applications', 0);
            animateCounter('placed-students', 0);
            return;
        }

        if (!response.ok) {
            console.error('Failed to load stats', response.status);
            return;
        }

        const stats = await response.json();

        animateCounter('total-students', stats.totalStudents || 0);
        animateCounter('total-companies', stats.totalCompanies || 0);
        animateCounter('total-applications', stats.totalApplications || 0);
        animateCounter('placed-students', stats.placedStudents || 0);
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId);
    if (!element) return;

    let currentValue = 0;
    const increment = targetValue / 50;
    const timer = setInterval(() => {
        currentValue += increment;
        if (currentValue >= targetValue) {
            currentValue = targetValue;
            clearInterval(timer);
        }
        element.textContent = Math.floor(currentValue);
    }, 30);
}

// Utility functions
function formatDate(dateString) {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    notification.style.cssText = `
        position: fixed; top: 90px; right: 20px;
        background: ${type === 'success' ? 'var(--success-green)' : type === 'error' ? '#dc3545' : 'var(--primary-green)'};
        color: white; padding: 15px 20px; border-radius: 8px; box-shadow: var(--shadow); z-index: 3000;
        animation: slideInRight 0.3s ease; max-width: 300px;
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => document.body.removeChild(notification), 300);
    }, 3000);
}

// Notification CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes slideOutRight { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }
    .notification-content { display: flex; align-items: center; gap: 10px; }
`;
document.head.appendChild(style);
