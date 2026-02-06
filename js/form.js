/**
 * Order Form Module
 * Handles form validation, submission, and bonus system
 * Production-ready with comprehensive error handling
 */

const OrderForm = (function() {
    'use strict';

    let bonusAmount = 500; // Initial bonus
    const BONUS_FOR_ORDER = 1000;
    const REFERRAL_BONUS = 500;

    /**
     * Initialize form module
     * @returns {Promise<boolean>} Success status
     */
    async function init() {
        await loadBonusAmount();
        console.log('📝 Form module initialized, bonus:', bonusAmount);
        return true;
    }

    /**
     * Load bonus amount from storage
     * @returns {Promise<void>}
     */
    async function loadBonusAmount() {
        let data = null;

        // Try VK Storage
        if (VKBridge.isInitialized) {
            const result = await VKBridge.storageGet(['bonus_amount']);
            if (result && result.keys && result.keys[0] && result.keys[0].value) {
                data = result.keys[0].value;
            }
        }

        // Fallback to localStorage
        if (!data) {
            try {
                data = localStorage.getItem('bonus_amount');
            } catch (error) {
                console.error('❌ Failed to load bonus:', error);
            }
        }

        if (data) {
            bonusAmount = parseInt(data) || 500;
        }

        // Check for referral bonus
        const referralId = VKBridge.getReferralId();
        if (referralId && !hasClaimedReferralBonus()) {
            bonusAmount += REFERRAL_BONUS;
            markReferralBonusClaimed();
            console.log('🎁 Referral bonus claimed:', REFERRAL_BONUS);
        }
    }

    /**
     * Save bonus amount to storage
     * @returns {Promise<boolean>} Success status
     */
    async function saveBonusAmount() {
        const data = bonusAmount.toString();

        // Try VK Storage
        if (VKBridge.isInitialized) {
            await VKBridge.storageSet('bonus_amount', data);
        }

        // Fallback to localStorage
        try {
            localStorage.setItem('bonus_amount', data);
            return true;
        } catch (error) {
            console.error('❌ Failed to save bonus:', error);
            return false;
        }
    }

    /**
     * Check if referral bonus was already claimed
     * @returns {boolean} Claimed status
     */
    function hasClaimedReferralBonus() {
        try {
            return localStorage.getItem('referral_bonus_claimed') === 'true';
        } catch (error) {
            return false;
        }
    }

    /**
     * Mark referral bonus as claimed
     */
    function markReferralBonusClaimed() {
        try {
            localStorage.setItem('referral_bonus_claimed', 'true');
        } catch (error) {
            console.error('❌ Failed to mark referral bonus:', error);
        }
    }

    /**
     * Add bonus to account
     * @param {number} amount - Bonus amount to add
     */
    async function addBonus(amount) {
        bonusAmount += amount;
        await saveBonusAmount();
        console.log('💰 Bonus added:', amount, 'Total:', bonusAmount);
    }

    /**
     * Get current bonus amount
     * @returns {number} Current bonus
     */
    function getBonusAmount() {
        return bonusAmount;
    }

    /**
     * Validate phone number (Russian format)
     * @param {string} phone - Phone number
     * @returns {boolean} Valid status
     */
    function validatePhone(phone) {
        // Remove all non-digit characters
        const cleaned = phone.replace(/\D/g, '');
        
        // Check if it's a valid Russian phone number
        // Should be 11 digits starting with 7 or 8, or 10 digits
        const pattern = /^[78]?\d{10}$/;
        return pattern.test(cleaned);
    }

    /**
     * Format phone number to Russian format
     * @param {string} phone - Phone number
     * @returns {string} Formatted phone
     */
    function formatPhone(phone) {
        const cleaned = phone.replace(/\D/g, '');
        
        if (cleaned.length === 11) {
            // +7 (XXX) XXX-XX-XX
            return `+7 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7, 9)}-${cleaned.slice(9, 11)}`;
        } else if (cleaned.length === 10) {
            // +7 (XXX) XXX-XX-XX
            return `+7 (${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 8)}-${cleaned.slice(8, 10)}`;
        }
        
        return phone;
    }

    /**
     * Validate name
     * @param {string} name - Name
     * @returns {boolean} Valid status
     */
    function validateName(name) {
        const trimmed = name.trim();
        // At least 2 characters, only letters, spaces, and hyphens
        return trimmed.length >= 2 && /^[а-яёА-ЯЁa-zA-Z\s-]+$/.test(trimmed);
    }

    /**
     * Validate address
     * @param {string} address - Address
     * @returns {boolean} Valid status
     */
    function validateAddress(address) {
        const trimmed = address.trim();
        // At least 10 characters
        return trimmed.length >= 10;
    }

    /**
     * Validate date (should be in future, not more than 30 days ahead)
     * @param {string} date - Date string (YYYY-MM-DD)
     * @returns {boolean} Valid status
     */
    function validateDate(date) {
        if (!date) return true; // Date is optional

        const selected = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const maxDate = new Date();
        maxDate.setDate(maxDate.getDate() + 30);

        return selected >= today && selected <= maxDate;
    }

    /**
     * Validate entire form
     * @param {Object} formData - Form data object
     * @returns {Object} Validation result {valid, errors}
     */
    function validateForm(formData) {
        const errors = {};

        // Name validation
        if (!validateName(formData.name)) {
            errors.name = 'Введите корректное имя (минимум 2 буквы)';
        }

        // Phone validation
        if (!validatePhone(formData.phone)) {
            errors.phone = 'Введите корректный номер телефона';
        }

        // Address validation
        if (!validateAddress(formData.address)) {
            errors.address = 'Введите полный адрес (минимум 10 символов)';
        }

        // Date validation
        if (formData.date && !validateDate(formData.date)) {
            errors.date = 'Выберите дату в ближайшие 30 дней';
        }

        // Policy agreement
        if (!formData.agreePolicy) {
            errors.policy = 'Необходимо согласие с политикой конфиденциальности';
        }

        return {
            valid: Object.keys(errors).length === 0,
            errors
        };
    }

    /**
     * Sanitize form data
     * @param {Object} formData - Raw form data
     * @returns {Object} Sanitized form data
     */
    function sanitizeFormData(formData) {
        return {
            name: formData.name.trim(),
            phone: formatPhone(formData.phone),
            address: formData.address.trim(),
            date: formData.date || '',
            comment: formData.comment ? formData.comment.trim() : '',
            agreePolicy: Boolean(formData.agreePolicy)
        };
    }

    /**
     * Submit order form
     * @param {Object} formData - Form data
     * @returns {Promise<Object>} Submission result {success, message, data}
     */
    async function submitOrder(formData) {
        // Validate form
        const validation = validateForm(formData);
        if (!validation.valid) {
            return {
                success: false,
                message: 'Пожалуйста, исправьте ошибки в форме',
                errors: validation.errors
            };
        }

        // Sanitize data
        const sanitizedData = sanitizeFormData(formData);

        // Add calculation data
        const calculation = Calculator.getCurrentCalculation();
        const calculationSummary = Calculator.getCalculationSummary();

        // Prepare submission data
        const submissionData = {
            ...sanitizedData,
            calculation: calculationSummary,
            bonus: bonusAmount,
            timestamp: new Date().toISOString(),
            referralId: VKBridge.getReferralId(),
            userId: VKBridge.userId || 'guest'
        };

        console.log('📤 Submitting order:', submissionData);

        try {
            // Send to Google Sheets or your backend
            const response = await sendToBackend(submissionData);

            if (response.success) {
                // Add bonus for order
                await addBonus(BONUS_FOR_ORDER);

                // Track event
                VKBridge.trackEvent('order_submitted', {
                    price: calculation.price
                });

                // Haptic feedback
                VKBridge.hapticFeedback('success');

                return {
                    success: true,
                    message: 'Заявка успешно отправлена!',
                    data: submissionData
                };
            } else {
                throw new Error(response.message || 'Ошибка отправки');
            }

        } catch (error) {
            console.error('❌ Order submission failed:', error);
            return {
                success: false,
                message: 'Произошла ошибка. Попробуйте позже или позвоните нам.',
                error: error.message
            };
        }
    }

    /**
     * Send data to backend (Google Sheets or custom API)
     * @param {Object} data - Submission data
     * @returns {Promise<Object>} Response
     */
    async function sendToBackend(data) {
        // TODO: Replace with your actual Google Sheets Web App URL
        const BACKEND_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';

        try {
            const response = await fetch(BACKEND_URL, {
                method: 'POST',
                mode: 'no-cors', // Important for Google Sheets
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            // Note: With no-cors, we can't read the response
            // So we assume success if no error was thrown
            console.log('✅ Data sent to backend');
            
            return {
                success: true,
                message: 'Заявка отправлена'
            };

        } catch (error) {
            console.error('❌ Backend error:', error);
            
            // Fallback: save to localStorage for manual processing
            try {
                const saved = JSON.parse(localStorage.getItem('pending_orders') || '[]');
                saved.push(data);
                localStorage.setItem('pending_orders', JSON.stringify(saved));
                console.log('💾 Order saved locally');
            } catch (saveError) {
                console.error('❌ Failed to save locally:', saveError);
            }

            throw error;
        }
    }

    /**
     * Get minimum date for date picker (today)
     * @returns {string} Date in YYYY-MM-DD format
     */
    function getMinDate() {
        const today = new Date();
        return today.toISOString().split('T')[0];
    }

    /**
     * Get maximum date for date picker (30 days from now)
     * @returns {string} Date in YYYY-MM-DD format
     */
    function getMaxDate() {
        const maxDate = new Date();
        maxDate.setDate(maxDate.getDate() + 30);
        return maxDate.toISOString().split('T')[0];
    }

    // Public API
    return {
        init,
        validatePhone,
        formatPhone,
        validateName,
        validateAddress,
        validateDate,
        validateForm,
        sanitizeFormData,
        submitOrder,
        getBonusAmount,
        addBonus,
        getMinDate,
        getMaxDate
    };
})();
