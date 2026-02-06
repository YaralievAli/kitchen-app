/**
 * Main App Module
 * Handles UI, navigation, and event listeners
 * Production-ready with full error handling
 */

const App = (function() {
    'use strict';

    let currentScreen = 'calculator';
    let isInitialized = false;

    // DOM Elements (will be cached on init)
    const elements = {};

    /**
     * Initialize application
     */
    async function init() {
        console.log('🚀 Initializing Kitchen App...');

        try {
            // Show loader
            showLoader();

            // Initialize VK Bridge
            await VKBridge.init();

            // Initialize modules
            await Calculator.init?.() || true;
            await Gallery.init();
            await OrderForm.init();

            // Cache DOM elements
            cacheElements();

            // Setup event listeners
            setupEventListeners();

            // Load saved calculation
            await loadSavedCalculation();

            // Update UI
            updateBonusDisplay();
            updateCalculatorUI();

            // Navigate to first screen
            navigateToScreen('calculator');

            // Hide loader and show app
            hideLoader();
            showApp();

            isInitialized = true;
            console.log('✅ App initialized successfully');

        } catch (error) {
            console.error('❌ App initialization failed:', error);
            hideLoader();
            alert('Произошла ошибка при загрузке приложения. Пожалуйста, перезагрузите страницу.');
        }
    }

    /**
     * Cache DOM elements for better performance
     */
    function cacheElements() {
        elements.loader = document.getElementById('loader');
        elements.app = document.getElementById('app');
        
        // Header
        elements.backBtn = document.getElementById('backBtn');
        elements.headerTitle = document.getElementById('headerTitle');
        elements.headerBonus = document.getElementById('headerBonus');
        elements.bonusAmount = document.getElementById('bonusAmount');
        
        // Calculator screen
        elements.calculatorScreen = document.getElementById('calculatorScreen');
        elements.layoutRadios = document.querySelectorAll('input[name="layout"]');
        elements.sizeSlider = document.getElementById('sizeSlider');
        elements.sizeValue = document.getElementById('sizeValue');
        elements.segmentRadios = document.querySelectorAll('input[name="segment"]');
        elements.priceValue = document.getElementById('priceValue');
        elements.viewProjectsBtn = document.getElementById('viewProjectsBtn');
        elements.orderMeasurementBtn = document.getElementById('orderMeasurementBtn');
        
        // Gallery screen
        elements.galleryScreen = document.getElementById('galleryScreen');
        elements.styleFilter = document.getElementById('styleFilter');
        elements.priceFilter = document.getElementById('priceFilter');
        elements.projectsGrid = document.getElementById('projectsGrid');
        
        // Order screen
        elements.orderScreen = document.getElementById('orderScreen');
        elements.currentBonus = document.getElementById('currentBonus');
        elements.orderForm = document.getElementById('orderForm');
        elements.userName = document.getElementById('userName');
        elements.userPhone = document.getElementById('userPhone');
        elements.userAddress = document.getElementById('userAddress');
        elements.measurementDate = document.getElementById('measurementDate');
        elements.userComment = document.getElementById('userComment');
        elements.agreePolicy = document.getElementById('agreePolicy');
        elements.submitBtn = document.getElementById('submitBtn');
        elements.shareBtn = document.getElementById('shareBtn');
        
        // Modals
        elements.projectModal = document.getElementById('projectModal');
        elements.modalClose = document.getElementById('modalClose');
        elements.modalBody = document.getElementById('modalBody');
        elements.successModal = document.getElementById('successModal');
        elements.successClose = document.getElementById('successClose');
    }

    /**
     * Setup all event listeners
     */
    function setupEventListeners() {
        // Navigation
        elements.backBtn.addEventListener('click', handleBackClick);
        elements.viewProjectsBtn.addEventListener('click', () => navigateToScreen('gallery'));
        elements.orderMeasurementBtn.addEventListener('click', () => navigateToScreen('order'));
        
        // Calculator
        elements.layoutRadios.forEach(radio => {
            radio.addEventListener('change', handleCalculatorChange);
        });
        elements.sizeSlider.addEventListener('input', handleSizeChange);
        elements.segmentRadios.forEach(radio => {
            radio.addEventListener('change', handleCalculatorChange);
        });
        
        // Gallery filters
        elements.styleFilter.addEventListener('change', handleFilterChange);
        elements.priceFilter.addEventListener('change', handleFilterChange);
        
        // Order form
        elements.orderForm.addEventListener('submit', handleFormSubmit);
        elements.userPhone.addEventListener('input', handlePhoneInput);
        elements.shareBtn.addEventListener('click', handleShare);
        
        // Modals
        elements.modalClose.addEventListener('click', closeProjectModal);
        elements.successClose.addEventListener('click', closeSuccessModal);
        elements.projectModal.addEventListener('click', (e) => {
            if (e.target === elements.projectModal) closeProjectModal();
        });
        elements.successModal.addEventListener('click', (e) => {
            if (e.target === elements.successModal) closeSuccessModal();
        });
        
        // Set min date for date picker
        elements.measurementDate.min = OrderForm.getMinDate();
        elements.measurementDate.max = OrderForm.getMaxDate();
    }

    /**
     * Show loader
     */
    function showLoader() {
        elements.loader.style.display = 'flex';
    }

    /**
     * Hide loader
     */
    function hideLoader() {
        elements.loader.style.display = 'none';
    }

    /**
     * Show app
     */
    function showApp() {
        elements.app.style.display = 'block';
    }

    /**
     * Navigate to screen
     * @param {string} screenName - Screen name
     */
    function navigateToScreen(screenName) {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });

        // Show target screen
        const targetScreen = document.getElementById(`${screenName}Screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
            currentScreen = screenName;

            // Update header
            updateHeader(screenName);

            // Screen-specific actions
            if (screenName === 'gallery') {
                renderProjects();
            } else if (screenName === 'order') {
                prefillOrderForm();
            }

            // Track navigation
            VKBridge.trackEvent(`view_${screenName}`);
        }
    }

    /**
     * Update header based on current screen
     * @param {string} screenName - Screen name
     */
    function updateHeader(screenName) {
        const titles = {
            calculator: 'Рассчитайте вашу кухню',
            gallery: 'Наши проекты',
            order: 'Заказать замер'
        };

        elements.headerTitle.textContent = titles[screenName] || 'Кухня за 5 минут';
        
        // Show back button on non-calculator screens
        if (screenName === 'calculator') {
            elements.backBtn.style.display = 'none';
        } else {
            elements.backBtn.style.display = 'flex';
        }
    }

    /**
     * Handle back button click
     */
    function handleBackClick() {
        if (currentScreen === 'gallery') {
            navigateToScreen('calculator');
        } else if (currentScreen === 'order') {
            navigateToScreen('gallery');
        }
    }

    /**
     * Load saved calculation
     */
    async function loadSavedCalculation() {
        const saved = await Calculator.loadCalculation();
        if (saved) {
            // Update UI with saved values
            document.querySelector(`input[name="layout"][value="${saved.layout}"]`).checked = true;
            elements.sizeSlider.value = saved.size;
            document.querySelector(`input[name="segment"][value="${saved.segment}"]`).checked = true;
            
            console.log('📂 Restored saved calculation');
        }
    }

    /**
     * Update calculator UI
     */
    function updateCalculatorUI() {
        const layout = document.querySelector('input[name="layout"]:checked').value;
        const size = parseFloat(elements.sizeSlider.value);
        const segment = document.querySelector('input[name="segment"]:checked').value;

        // Update size display
        elements.sizeValue.textContent = size;

        // Calculate and display price
        const price = Calculator.calculatePrice(layout, size, segment);
        elements.priceValue.textContent = Calculator.formatPrice(price);

        // Save calculation
        Calculator.saveCalculation();
    }

    /**
     * Handle calculator change
     */
    function handleCalculatorChange() {
        updateCalculatorUI();
        VKBridge.hapticFeedback('light');
    }

    /**
     * Handle size slider change
     */
    function handleSizeChange() {
        updateCalculatorUI();
    }

    /**
     * Update bonus display
     */
    function updateBonusDisplay() {
        const bonus = OrderForm.getBonusAmount();
        elements.bonusAmount.textContent = bonus;
        if (elements.currentBonus) {
            elements.currentBonus.textContent = bonus;
        }
    }

    /**
     * Handle gallery filter change
     */
    function handleFilterChange() {
        const style = elements.styleFilter.value;
        const priceRange = elements.priceFilter.value;
        
        Gallery.filterProjects(style, priceRange);
        renderProjects();
        
        VKBridge.trackEvent('filter_applied', { style, priceRange });
    }

    /**
     * Render projects in gallery
     */
    function renderProjects() {
        const projects = Gallery.getFilteredProjects();
        elements.projectsGrid.innerHTML = '';

        if (projects.length === 0) {
            elements.projectsGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
                    <p style="color: var(--vk-text-secondary);">Проекты не найдены</p>
                </div>
            `;
            return;
        }

        projects.forEach(project => {
            const card = createProjectCard(project);
            elements.projectsGrid.appendChild(card);
        });
    }

    /**
     * Create project card element
     * @param {Object} project - Project data
     * @returns {HTMLElement} Project card
     */
    function createProjectCard(project) {
        const card = document.createElement('div');
        card.className = 'project-card';
        
        const isLiked = Gallery.isLiked(project.id);
        
        card.innerHTML = `
            <img src="${project.image}" alt="${project.title}" class="project-image" loading="lazy">
            <div class="project-info">
                <div class="project-title">${project.title}</div>
                <div class="project-details">
                    <span>${project.size} м²</span>
                    <span>${project.style === 'scandinavian' ? 'Скандинавский' : 
                             project.style === 'loft' ? 'Лофт' :
                             project.style === 'classic' ? 'Классика' :
                             project.style === 'modern' ? 'Современный' :
                             'Минимализм'}</span>
                </div>
                <div class="project-footer">
                    <div class="project-price">${Calculator.formatPrice(project.price)}</div>
                    <div class="project-likes">
                        <button class="like-btn ${isLiked ? 'liked' : ''}" data-id="${project.id}">
                            ${isLiked ? '❤️' : '🤍'}
                        </button>
                        <span>${project.likes}</span>
                    </div>
                </div>
            </div>
        `;

        // Click on card to open modal
        card.addEventListener('click', (e) => {
            if (!e.target.classList.contains('like-btn')) {
                showProjectModal(project);
            }
        });

        // Like button
        const likeBtn = card.querySelector('.like-btn');
        likeBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const newStatus = await Gallery.toggleLike(project.id);
            likeBtn.textContent = newStatus ? '❤️' : '🤍';
            likeBtn.classList.toggle('liked', newStatus);
            
            // Update like count
            const likeCount = card.querySelector('.project-likes span');
            likeCount.textContent = project.likes;
        });

        return card;
    }

    /**
     * Show project modal
     * @param {Object} project - Project data
     */
    function showProjectModal(project) {
        const isLiked = Gallery.isLiked(project.id);
        
        elements.modalBody.innerHTML = `
            <img src="${project.image}" alt="${project.title}" class="modal-image">
            <h2 class="modal-title">${project.title}</h2>
            <p class="modal-description">${project.description}</p>
            
            <div class="modal-details">
                <div class="modal-detail">
                    <div class="modal-detail-label">Площадь</div>
                    <div class="modal-detail-value">${project.size} м²</div>
                </div>
                <div class="modal-detail">
                    <div class="modal-detail-label">Стоимость</div>
                    <div class="modal-detail-value">${Calculator.formatPrice(project.price)}</div>
                </div>
            </div>
            
            <div style="margin-bottom: 20px;">
                <strong>Особенности:</strong>
                <ul style="margin-top: 8px; padding-left: 20px;">
                    ${project.features.map(f => `<li>${f}</li>`).join('')}
                </ul>
            </div>
            
            <button class="btn btn-primary" onclick="App.orderSimilar(${project.id})">
                Хочу похожую кухню
            </button>
        `;

        elements.projectModal.classList.add('active');
        VKBridge.trackEvent('project_viewed', { project_id: project.id });
    }

    /**
     * Close project modal
     */
    function closeProjectModal() {
        elements.projectModal.classList.remove('active');
    }

    /**
     * Order similar kitchen
     * @param {number} projectId - Project ID
     */
    function orderSimilar(projectId) {
        const project = Gallery.getProjectById(projectId);
        closeProjectModal();
        navigateToScreen('order');
        
        // Pre-fill comment
        if (project) {
            elements.userComment.value = `Хочу кухню, похожую на проект "${project.title}"`;
        }
        
        VKBridge.trackEvent('order_similar', { project_id: projectId });
    }

    /**
     * Prefill order form with user data
     */
    function prefillOrderForm() {
        updateBonusDisplay();
        
        // Try to prefill name from VK
        if (VKBridge.userData) {
            const fullName = `${VKBridge.userData.first_name} ${VKBridge.userData.last_name}`;
            if (!elements.userName.value) {
                elements.userName.value = fullName;
            }
        }
    }

    /**
     * Handle phone input (auto-format)
     */
    function handlePhoneInput(e) {
        const input = e.target;
        let value = input.value.replace(/\D/g, '');
        
        // Limit to 11 digits
        if (value.length > 11) {
            value = value.slice(0, 11);
        }
        
        // Format as typing
        if (value.length > 0) {
            if (value[0] === '8') value = '7' + value.slice(1);
            if (value[0] !== '7') value = '7' + value;
            
            let formatted = '+7';
            if (value.length > 1) formatted += ' (' + value.slice(1, 4);
            if (value.length >= 4) formatted += ') ' + value.slice(4, 7);
            if (value.length >= 7) formatted += '-' + value.slice(7, 9);
            if (value.length >= 9) formatted += '-' + value.slice(9, 11);
            
            input.value = formatted;
        }
    }

    /**
     * Handle form submit
     * @param {Event} e - Submit event
     */
    async function handleFormSubmit(e) {
        e.preventDefault();
        
        // Clear previous errors
        document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
        document.querySelectorAll('.form-input').forEach(el => el.classList.remove('error'));
        
        // Get form data
        const formData = {
            name: elements.userName.value,
            phone: elements.userPhone.value,
            address: elements.userAddress.value,
            date: elements.measurementDate.value,
            comment: elements.userComment.value,
            agreePolicy: elements.agreePolicy.checked
        };

        // Show loading state
        elements.submitBtn.classList.add('loading');
        elements.submitBtn.disabled = true;

        // Submit order
        const result = await OrderForm.submitOrder(formData);

        // Hide loading state
        elements.submitBtn.classList.remove('loading');
        elements.submitBtn.disabled = false;

        if (result.success) {
            // Show success modal
            showSuccessModal();
            
            // Reset form
            elements.orderForm.reset();
            
            // Update bonus display
            updateBonusDisplay();
        } else {
            // Show errors
            if (result.errors) {
                Object.keys(result.errors).forEach(field => {
                    const errorEl = document.getElementById(`${field}Error`);
                    const inputEl = document.getElementById(
                        field === 'policy' ? 'agreePolicy' : 
                        field === 'name' ? 'userName' :
                        field === 'phone' ? 'userPhone' :
                        field === 'address' ? 'userAddress' :
                        field === 'date' ? 'measurementDate' : ''
                    );
                    
                    if (errorEl) errorEl.textContent = result.errors[field];
                    if (inputEl) inputEl.classList.add('error');
                });
            }
            
            VKBridge.hapticFeedback('error');
            alert(result.message);
        }
    }

    /**
     * Show success modal
     */
    function showSuccessModal() {
        elements.successModal.classList.add('active');
        VKBridge.hapticFeedback('success');
    }

    /**
     * Close success modal
     */
    function closeSuccessModal() {
        elements.successModal.classList.remove('active');
        navigateToScreen('calculator');
    }

    /**
     * Handle share button
     */
    async function handleShare() {
        const link = VKBridge.getAppLink({ source: 'share_button' });
        const success = await VKBridge.share(link);
        
        if (success) {
            // Add bonus for sharing
            await OrderForm.addBonus(200);
            updateBonusDisplay();
            alert('Спасибо за распространение! Вам начислено 200 ₽');
        }
    }

    // Initialize app when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Public API
    return {
        orderSimilar,
        navigateToScreen
    };
})();

// Expose App globally
window.App = App;
