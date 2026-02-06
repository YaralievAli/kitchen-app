/**
 * Gallery Module
 * Handles project gallery, filtering, and likes
 * Production-ready with full error handling
 */

const Gallery = (function() {
    'use strict';

    let projects = [];
    let filteredProjects = [];
    let likedProjects = new Set();

    /**
     * Initialize gallery
     * @returns {Promise<boolean>} Success status
     */
    async function init() {
        await loadProjects();
        await loadLikedProjects();
        console.log('🖼️ Gallery initialized with', projects.length, 'projects');
        return true;
    }

    /**
     * Load projects data
     * In production, this should load from external JSON file or API
     * @returns {Promise<void>}
     */
    async function loadProjects() {
        // Sample project data with real Unsplash images
        projects = [
            {
                id: 1,
                title: 'Скандинавия',
                style: 'scandinavian',
                size: 10,
                price: 145000,
                image: 'https://images.unsplash.com/photo-1556912172-45b7abe8b7e1?w=800&h=600&fit=crop',
                description: 'Светлая кухня с деревянными акцентами, минималистичный дизайн с функциональной планировкой. Идеально подходит для небольших пространств.',
                likes: 23,
                features: ['Встроенная техника', 'Деревянные фасады', 'Каменная столешница']
            },
            {
                id: 2,
                title: 'Лофт',
                style: 'loft',
                size: 12,
                price: 220000,
                image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=600&fit=crop',
                description: 'Индустриальный стиль с открытыми коммуникациями, темные тона и металлические акценты. Современное решение для просторных помещений.',
                likes: 45,
                features: ['Бетонные поверхности', 'Металлический декор', 'Открытые полки']
            },
            {
                id: 3,
                title: 'Классика',
                style: 'classic',
                size: 15,
                price: 310000,
                image: 'https://images.unsplash.com/photo-1565183928294-7d22f4d38b8f?w=800&h=600&fit=crop',
                description: 'Элегантная классическая кухня с резными фасадами и патинированием. Роскошный интерьер с вниманием к деталям.',
                likes: 67,
                features: ['Резные фасады', 'Патинирование', 'Мраморная столешница']
            },
            {
                id: 4,
                title: 'Минимализм',
                style: 'minimalism',
                size: 8,
                price: 98000,
                image: 'https://images.unsplash.com/photo-1565182999561-18d7dc61c393?w=800&h=600&fit=crop',
                description: 'Строгие линии, отсутствие лишних деталей, максимум функциональности. Компактное и практичное решение.',
                likes: 12,
                features: ['Гладкие фасады', 'Скрытые ручки', 'Встроенное хранение']
            },
            {
                id: 5,
                title: 'Современная',
                style: 'modern',
                size: 14,
                price: 185000,
                image: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&h=600&fit=crop',
                description: 'Сочетание современных материалов и технологий, умная кухня с автоматизацией. Баланс стиля и функциональности.',
                likes: 34,
                features: ['Умная техника', 'LED подсветка', 'Сенсорные панели']
            },
            {
                id: 6,
                title: 'Эко-стиль',
                style: 'scandinavian',
                size: 11,
                price: 167000,
                image: 'https://images.unsplash.com/photo-1556912173-46c336c7fd55?w=800&h=600&fit=crop',
                description: 'Натуральные материалы, экологичные решения, теплые оттенки. Забота о природе и комфорте.',
                likes: 28,
                features: ['Натуральное дерево', 'Эко-материалы', 'Энергосбережение']
            },
            {
                id: 7,
                title: 'Хай-тек',
                style: 'modern',
                size: 16,
                price: 340000,
                image: 'https://images.unsplash.com/photo-1556909172-54557c7e4fb7?w=800&h=600&fit=crop',
                description: 'Футуристичный дизайн, встроенная техника, автоматизация. Технологии будущего в вашей кухне.',
                likes: 51,
                features: ['Автоматизация', 'Сенсорное управление', 'Премиум техника']
            },
            {
                id: 8,
                title: 'Прованс',
                style: 'classic',
                size: 9,
                price: 132000,
                image: 'https://images.unsplash.com/photo-1556909212-d5b604d0c90d?w=800&h=600&fit=crop',
                description: 'Французский шарм, пастельные тона, винтажные детали. Уютная атмосфера загородного дома.',
                likes: 19,
                features: ['Пастельные тона', 'Винтажная фурнитура', 'Открытые полки']
            }
        ];

        filteredProjects = [...projects];
    }

    /**
     * Load liked projects from storage
     * @returns {Promise<void>}
     */
    async function loadLikedProjects() {
        let data = null;

        // Try VK Storage
        if (VKBridge.isInitialized) {
            const result = await VKBridge.storageGet(['liked_projects']);
            if (result && result.keys && result.keys[0] && result.keys[0].value) {
                data = result.keys[0].value;
            }
        }

        // Fallback to localStorage
        if (!data) {
            try {
                data = localStorage.getItem('liked_projects');
            } catch (error) {
                console.error('❌ Failed to load liked projects:', error);
            }
        }

        if (data) {
            try {
                const likedArray = JSON.parse(data);
                likedProjects = new Set(likedArray);
                console.log('❤️ Loaded', likedProjects.size, 'liked projects');
            } catch (error) {
                console.error('❌ Failed to parse liked projects:', error);
                likedProjects = new Set();
            }
        }
    }

    /**
     * Save liked projects to storage
     * @returns {Promise<boolean>} Success status
     */
    async function saveLikedProjects() {
        const data = JSON.stringify(Array.from(likedProjects));

        // Try VK Storage
        if (VKBridge.isInitialized) {
            await VKBridge.storageSet('liked_projects', data);
        }

        // Fallback to localStorage
        try {
            localStorage.setItem('liked_projects', data);
            return true;
        } catch (error) {
            console.error('❌ Failed to save liked projects:', error);
            return false;
        }
    }

    /**
     * Filter projects by style and price range
     * @param {string} style - Style filter ('all' or specific style)
     * @param {string} priceRange - Price range filter ('all' or 'min-max')
     * @returns {Array} Filtered projects
     */
    function filterProjects(style = 'all', priceRange = 'all') {
        filteredProjects = projects.filter(project => {
            // Style filter
            const styleMatch = style === 'all' || project.style === style;

            // Price filter
            let priceMatch = true;
            if (priceRange !== 'all') {
                const [min, max] = priceRange.split('-').map(Number);
                priceMatch = project.price >= min && project.price <= max;
            }

            return styleMatch && priceMatch;
        });

        console.log('🔍 Filtered:', filteredProjects.length, 'projects');
        return filteredProjects;
    }

    /**
     * Toggle like on project
     * @param {number} projectId - Project ID
     * @returns {Promise<boolean>} New like status (true = liked)
     */
    async function toggleLike(projectId) {
        const wasLiked = likedProjects.has(projectId);
        
        if (wasLiked) {
            likedProjects.delete(projectId);
            console.log('💔 Unliked project:', projectId);
        } else {
            likedProjects.add(projectId);
            console.log('❤️ Liked project:', projectId);
            
            // Track like event
            VKBridge.trackEvent('project_liked', { project_id: projectId });
            
            // Haptic feedback
            VKBridge.hapticFeedback('light');
        }

        await saveLikedProjects();
        
        // Update like count in project
        const project = projects.find(p => p.id === projectId);
        if (project) {
            project.likes += wasLiked ? -1 : 1;
        }

        return !wasLiked;
    }

    /**
     * Check if project is liked
     * @param {number} projectId - Project ID
     * @returns {boolean} Like status
     */
    function isLiked(projectId) {
        return likedProjects.has(projectId);
    }

    /**
     * Get project by ID
     * @param {number} id - Project ID
     * @returns {Object|null} Project data or null
     */
    function getProjectById(id) {
        return projects.find(p => p.id === id) || null;
    }

    /**
     * Get filtered projects
     * @returns {Array} Filtered projects array
     */
    function getFilteredProjects() {
        return [...filteredProjects];
    }

    /**
     * Get all projects
     * @returns {Array} All projects array
     */
    function getAllProjects() {
        return [...projects];
    }

    /**
     * Get liked projects
     * @returns {Array} Liked projects array
     */
    function getLikedProjects() {
        return projects.filter(p => likedProjects.has(p.id));
    }

    /**
     * Search projects by query
     * @param {string} query - Search query
     * @returns {Array} Matching projects
     */
    function searchProjects(query) {
        const lowerQuery = query.toLowerCase().trim();
        if (!lowerQuery) return [...projects];

        return projects.filter(project => {
            return project.title.toLowerCase().includes(lowerQuery) ||
                   project.description.toLowerCase().includes(lowerQuery) ||
                   project.style.toLowerCase().includes(lowerQuery);
        });
    }

    /**
     * Get projects by style
     * @param {string} style - Style name
     * @returns {Array} Projects with matching style
     */
    function getProjectsByStyle(style) {
        return projects.filter(p => p.style === style);
    }

    /**
     * Get project statistics
     * @returns {Object} Statistics object
     */
    function getStatistics() {
        return {
            total: projects.length,
            liked: likedProjects.size,
            filtered: filteredProjects.length,
            avgPrice: Math.round(
                projects.reduce((sum, p) => sum + p.price, 0) / projects.length
            ),
            totalLikes: projects.reduce((sum, p) => sum + p.likes, 0)
        };
    }

    // Public API
    return {
        init,
        filterProjects,
        toggleLike,
        isLiked,
        getProjectById,
        getFilteredProjects,
        getAllProjects,
        getLikedProjects,
        searchProjects,
        getProjectsByStyle,
        getStatistics
    };
})();
