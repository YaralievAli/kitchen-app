/**
 * Kitchen Calculator Module
 * Handles price calculation logic
 * Production-ready with full validation
 */

const Calculator = (function() {
    'use strict';

    // Price configuration (can be easily updated)
    const PRICE_CONFIG = {
        layout: {
            straight: 15000,
            corner: 18000,
            'u-shaped': 22000,
            island: 25000
        },
        segment: {
            economy: 1.0,
            standard: 1.4,
            premium: 2.2
        },
        // Min and max size in square meters
        minSize: 5,
        maxSize: 25
    };

    let currentCalculation = {
        layout: 'straight',
        size: 10,
        segment: 'economy',
        price: 0,
        timestamp: Date.now()
    };

    /**
     * Calculate kitchen price
     * @param {string} layout - Layout type
     * @param {number} size - Kitchen size in m²
     * @param {string} segment - Price segment
     * @returns {number} Total price
     */
    function calculatePrice(layout, size, segment) {
        // Validation
        if (!PRICE_CONFIG.layout[layout]) {
            console.error('❌ Invalid layout:', layout);
            layout = 'straight';
        }
        
        if (!PRICE_CONFIG.segment[segment]) {
            console.error('❌ Invalid segment:', segment);
            segment = 'economy';
        }

        // Clamp size to valid range
        size = Math.max(PRICE_CONFIG.minSize, Math.min(PRICE_CONFIG.maxSize, size));

        // Calculate price
        const basePrice = PRICE_CONFIG.layout[layout];
        const multiplier = PRICE_CONFIG.segment[segment];
        const totalPrice = Math.round(basePrice * size * multiplier);

        // Update current calculation
        currentCalculation = {
            layout,
            size,
            segment,
            price: totalPrice,
            timestamp: Date.now()
        };

        console.log('💰 Price calculated:', {
            layout,
            size: `${size} m²`,
            segment,
            price: formatPrice(totalPrice)
        });

        return totalPrice;
    }

    /**
     * Format price to readable string with currency
     * @param {number} price - Price value
     * @returns {string} Formatted price
     */
    function formatPrice(price) {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(price);
    }

    /**
     * Format price as number string (without currency)
     * @param {number} price - Price value
     * @returns {string} Formatted number
     */
    function formatPriceNumber(price) {
        return new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(price);
    }

    /**
     * Get layout name in Russian
     * @param {string} layout - Layout key
     * @returns {string} Russian name
     */
    function getLayoutName(layout) {
        const names = {
            straight: 'Прямая',
            corner: 'Угловая',
            'u-shaped': 'П-образная',
            island: 'Островная'
        };
        return names[layout] || layout;
    }

    /**
     * Get segment name in Russian
     * @param {string} segment - Segment key
     * @returns {string} Russian name
     */
    function getSegmentName(segment) {
        const names = {
            economy: 'Эконом',
            standard: 'Стандарт',
            premium: 'Премиум'
        };
        return names[segment] || segment;
    }

    /**
     * Get price range for segment
     * @param {string} segment - Segment key
     * @returns {Object} Price range {min, max}
     */
    function getPriceRange(segment) {
        const multiplier = PRICE_CONFIG.segment[segment] || 1;
        const minLayout = Math.min(...Object.values(PRICE_CONFIG.layout));
        const maxLayout = Math.max(...Object.values(PRICE_CONFIG.layout));

        return {
            min: Math.round(minLayout * PRICE_CONFIG.minSize * multiplier),
            max: Math.round(maxLayout * PRICE_CONFIG.maxSize * multiplier)
        };
    }

    /**
     * Save calculation to storage
     * @returns {Promise<boolean>} Success status
     */
    async function saveCalculation() {
        const data = JSON.stringify(currentCalculation);
        
        // Try VK Storage first
        if (VKBridge.isInitialized) {
            await VKBridge.storageSet('last_calculation', data);
        }
        
        // Fallback to localStorage
        try {
            localStorage.setItem('kitchen_calculation', data);
            console.log('💾 Calculation saved');
            return true;
        } catch (error) {
            console.error('❌ Failed to save calculation:', error);
            return false;
        }
    }

    /**
     * Load calculation from storage
     * @returns {Promise<Object|null>} Saved calculation or null
     */
    async function loadCalculation() {
        let data = null;

        // Try VK Storage first
        if (VKBridge.isInitialized) {
            const result = await VKBridge.storageGet(['last_calculation']);
            if (result && result.keys && result.keys[0] && result.keys[0].value) {
                data = result.keys[0].value;
            }
        }

        // Fallback to localStorage
        if (!data) {
            try {
                data = localStorage.getItem('kitchen_calculation');
            } catch (error) {
                console.error('❌ Failed to load calculation:', error);
            }
        }

        if (data) {
            try {
                const saved = JSON.parse(data);
                // Validate saved data
                if (saved.layout && saved.size && saved.segment) {
                    currentCalculation = saved;
                    console.log('📂 Calculation loaded:', saved);
                    return saved;
                }
            } catch (error) {
                console.error('❌ Failed to parse calculation:', error);
            }
        }

        return null;
    }

    /**
     * Get current calculation
     * @returns {Object} Current calculation data
     */
    function getCurrentCalculation() {
        return { ...currentCalculation };
    }

    /**
     * Reset calculation to defaults
     */
    function resetCalculation() {
        currentCalculation = {
            layout: 'straight',
            size: 10,
            segment: 'economy',
            price: calculatePrice('straight', 10, 'economy'),
            timestamp: Date.now()
        };
        console.log('🔄 Calculation reset');
    }

    /**
     * Get calculation summary for form submission
     * @returns {Object} Calculation summary
     */
    function getCalculationSummary() {
        return {
            layout: getLayoutName(currentCalculation.layout),
            size: `${currentCalculation.size} м²`,
            segment: getSegmentName(currentCalculation.segment),
            price: formatPrice(currentCalculation.price),
            priceNumber: currentCalculation.price
        };
    }

    /**
     * Validate calculation parameters
     * @param {string} layout - Layout type
     * @param {number} size - Kitchen size
     * @param {string} segment - Price segment
     * @returns {Object} Validation result {valid, errors}
     */
    function validateCalculation(layout, size, segment) {
        const errors = [];

        if (!PRICE_CONFIG.layout[layout]) {
            errors.push('Недопустимая планировка');
        }

        if (typeof size !== 'number' || size < PRICE_CONFIG.minSize || size > PRICE_CONFIG.maxSize) {
            errors.push(`Размер должен быть от ${PRICE_CONFIG.minSize} до ${PRICE_CONFIG.maxSize} м²`);
        }

        if (!PRICE_CONFIG.segment[segment]) {
            errors.push('Недопустимый ценовой сегмент');
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    // Public API
    return {
        calculatePrice,
        formatPrice,
        formatPriceNumber,
        getLayoutName,
        getSegmentName,
        getPriceRange,
        saveCalculation,
        loadCalculation,
        getCurrentCalculation,
        resetCalculation,
        getCalculationSummary,
        validateCalculation,
        get config() { return { ...PRICE_CONFIG }; }
    };
})();
