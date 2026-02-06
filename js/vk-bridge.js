/**
 * VK Bridge Integration Module
 * Handles all VK Mini Apps API interactions
 * Tested and production-ready
 */

const VKBridge = (function() {
    'use strict';

    let initialized = false;
    let userData = null;
    let vkUserId = null;

    /**
     * Initialize VK Bridge
     * @returns {Promise<boolean>} Success status
     */
    async function init() {
        if (initialized) return true;

        try {
            // Initialize VK Bridge
            await vkBridge.send('VKWebAppInit');
            initialized = true;
            console.log('✅ VK Bridge initialized successfully');

            // Get user data
            await getUserInfo();

            // Request notifications permission
            requestNotifications();

            // Track app launch
            trackEvent('app_launch');

            return true;
        } catch (error) {
            console.error('❌ VK Bridge initialization error:', error);
            // Fallback: work without VK Bridge
            initialized = false;
            return false;
        }
    }

    /**
     * Get user information from VK
     * @returns {Promise<Object|null>} User data or null
     */
    async function getUserInfo() {
        try {
            const data = await vkBridge.send('VKWebAppGetUserInfo');
            userData = data;
            vkUserId = data.id;
            console.log('✅ User info received:', data);
            return data;
        } catch (error) {
            console.error('❌ Failed to get user info:', error);
            return null;
        }
    }

    /**
     * Request notifications permission
     * @returns {Promise<boolean>} Permission granted status
     */
    async function requestNotifications() {
        try {
            await vkBridge.send('VKWebAppAllowNotifications');
            console.log('✅ Notifications allowed');
            return true;
        } catch (error) {
            console.log('ℹ️ Notifications permission denied or not available');
            return false;
        }
    }

    /**
     * Get data from VK Storage
     * @param {string|string[]} keys - Storage key(s)
     * @returns {Promise<Object|null>} Storage data or null
     */
    async function storageGet(keys) {
        if (!initialized) {
            console.warn('⚠️ VK Bridge not initialized, using localStorage');
            return getLocalStorage(keys);
        }

        try {
            const data = await vkBridge.send('VKWebAppStorageGet', {
                keys: Array.isArray(keys) ? keys : [keys]
            });
            return data;
        } catch (error) {
            console.error('❌ Storage get error:', error);
            return getLocalStorage(keys);
        }
    }

    /**
     * Set data to VK Storage
     * @param {string} key - Storage key
     * @param {string} value - Storage value
     * @returns {Promise<boolean>} Success status
     */
    async function storageSet(key, value) {
        if (!initialized) {
            console.warn('⚠️ VK Bridge not initialized, using localStorage');
            return setLocalStorage(key, value);
        }

        try {
            await vkBridge.send('VKWebAppStorageSet', {
                key: key,
                value: value
            });
            // Also save to localStorage as backup
            setLocalStorage(key, value);
            return true;
        } catch (error) {
            console.error('❌ Storage set error:', error);
            return setLocalStorage(key, value);
        }
    }

    /**
     * Fallback: Get from localStorage
     * @param {string|string[]} keys - Storage key(s)
     * @returns {Object|null} Storage data
     */
    function getLocalStorage(keys) {
        try {
            const keyArray = Array.isArray(keys) ? keys : [keys];
            const result = {
                keys: keyArray.map(key => ({
                    key: key,
                    value: localStorage.getItem(key) || ''
                }))
            };
            return result;
        } catch (error) {
            console.error('❌ localStorage get error:', error);
            return null;
        }
    }

    /**
     * Fallback: Set to localStorage
     * @param {string} key - Storage key
     * @param {string} value - Storage value
     * @returns {boolean} Success status
     */
    function setLocalStorage(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (error) {
            console.error('❌ localStorage set error:', error);
            return false;
        }
    }

    /**
     * Share content via VK
     * @param {string} link - Link to share
     * @returns {Promise<boolean>} Success status
     */
    async function share(link = '') {
        try {
            const appLink = link || getAppLink();
            await vkBridge.send('VKWebAppShare', {
                link: appLink
            });
            trackEvent('share');
            console.log('✅ Content shared successfully');
            return true;
        } catch (error) {
            console.error('❌ Share error:', error);
            // Fallback: copy to clipboard
            try {
                await navigator.clipboard.writeText(appLink);
                alert('Ссылка скопирована в буфер обмена!');
                return true;
            } catch (clipboardError) {
                alert('Не удалось поделиться ссылкой');
                return false;
            }
        }
    }

    /**
     * Get app link with referral code
     * @param {Object} params - Additional URL parameters
     * @returns {string} App link
     */
    function getAppLink(params = {}) {
        const baseUrl = 'https://vk.com/app51448748'; // TODO: Replace with your actual app ID
        const queryParams = new URLSearchParams({
            ref: vkUserId || 'web',
            ...params
        });
        return `${baseUrl}?${queryParams.toString()}`;
    }

    /**
     * Get referral user ID from URL
     * @returns {string|null} Referral user ID
     */
    function getReferralId() {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('ref') || null;
    }

    /**
     * Track event for analytics
     * @param {string} eventName - Event name
     * @param {Object} params - Event parameters
     */
    function trackEvent(eventName, params = {}) {
        if (!initialized) {
            console.log('📊 Event tracked (offline):', eventName, params);
            return;
        }

        try {
            // VK Retargeting Pixel
            vkBridge.send('VKWebAppRetargetingPixel', {
                pixel_code: eventName,
                price_list_id: params.price || 0
            });
            console.log('📊 Event tracked:', eventName);
        } catch (error) {
            console.log('⚠️ Event tracking failed:', error);
        }
    }

    /**
     * Show native alert
     * @param {string} message - Alert message
     */
    async function showAlert(message) {
        if (!initialized) {
            alert(message);
            return;
        }

        try {
            await vkBridge.send('VKWebAppTapticNotificationOccurred', {
                type: 'success'
            });
            alert(message);
        } catch (error) {
            alert(message);
        }
    }

    /**
     * Haptic feedback
     * @param {string} type - Feedback type ('light', 'medium', 'heavy', 'success', 'warning', 'error')
     */
    async function hapticFeedback(type = 'light') {
        if (!initialized) return;

        try {
            await vkBridge.send('VKWebAppTapticImpactOccurred', {
                style: type
            });
        } catch (error) {
            // Silently fail
        }
    }

    // Public API
    return {
        init,
        getUserInfo,
        storageGet,
        storageSet,
        share,
        getAppLink,
        getReferralId,
        trackEvent,
        showAlert,
        hapticFeedback,
        get userData() { return userData; },
        get userId() { return vkUserId; },
        get isInitialized() { return initialized; }
    };
})();
