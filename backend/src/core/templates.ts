export const RESOURCE_TEMPLATES = {
    users: {
        name: 'users',
        displayName: 'Users',
        description: 'Standard user management with registration and profiles.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'email', type: 'email', required: true, unique: true },
            { name: 'password', type: 'string', required: true, hidden: true },
            { name: 'phone', type: 'string' },
            { name: 'role', type: 'enum', enum: ['member', 'editor', 'viewer', 'admin'], default: 'member' },
            { name: 'is_active', type: 'boolean', default: true }
        ]
    },
    tasks: {
        name: 'tasks',
        displayName: 'Tasks',
        description: 'Trello-style task management.',
        fields: [
            { name: 'title', type: 'string', required: true },
            { name: 'description', type: 'text' },
            { name: 'status', type: 'enum', enum: ['todo', 'in_progress', 'review', 'done'], default: 'todo' },
            { name: 'priority', type: 'enum', enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
            { name: 'due_date', type: 'date' },
            { name: 'assigned_to', type: 'reference', ref: 'ProjectUser' }
        ]
    },
    products: {
        name: 'products',
        displayName: 'Products',
        description: 'E-commerce product catalog.',
        fields: [
            { name: 'sku', type: 'string', required: true, unique: true },
            { name: 'name', type: 'string', required: true },
            { name: 'description', type: 'text' },
            { name: 'price', type: 'number', required: true },
            { name: 'currency', type: 'string', default: 'NGN' },
            { name: 'stock_quantity', type: 'number', default: 0 },
            { name: 'images', type: 'array' },
            { name: 'category', type: 'string' }
        ]
    },
    orders: {
        name: 'orders',
        displayName: 'Orders',
        description: 'Order processing and tracking.',
        fields: [
            { name: 'order_number', type: 'string', required: true, unique: true },
            { name: 'customer', type: 'reference', ref: 'ProjectUser' },
            { name: 'items', type: 'array' }, // Array of products/quantities
            { name: 'total_amount', type: 'number', required: true },
            { name: 'status', type: 'enum', enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
            { name: 'payment_ref', type: 'string' }
        ]
    },
    tickets: {
        name: 'tickets',
        displayName: 'Support Tickets',
        description: 'Customer support and issue tracking.',
        fields: [
            { name: 'subject', type: 'string', required: true },
            { name: 'description', type: 'text', required: true },
            { name: 'category', type: 'enum', enum: ['bug', 'feature_request', 'billing', 'general'], default: 'general' },
            { name: 'status', type: 'enum', enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
            { name: 'priority', type: 'enum', enum: ['low', 'medium', 'high'], default: 'medium' }
        ]
    },
    // ─────────────────────────────────────────────────────────────
    // Pre-loaded Data Resources
    // ─────────────────────────────────────────────────────────────
    countries: {
        name: 'countries',
        displayName: 'Countries',
        description: 'Global list of countries with ISO codes and dial prefixes.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'iso_code', type: 'string', required: true, unique: true },
            { name: 'continent', type: 'string' },
            { name: 'dial_code', type: 'string' }
        ],
        hasSeedData: true,
        lookupField: 'iso_code'
    },
    continents: {
        name: 'continents',
        displayName: 'Continents',
        description: 'World continents with standard codes.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'code', type: 'string', required: true, unique: true }
        ],
        hasSeedData: true,
        lookupField: 'code'
    },
    oceans: {
        name: 'oceans',
        displayName: 'Oceans',
        description: 'Major world oceans with depth and surface data.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'avg_depth', type: 'number' },
            { name: 'surface_pct', type: 'number' }
        ],
        hasSeedData: true,
        lookupField: 'name'
    },
    planets: {
        name: 'planets',
        displayName: 'Planets',
        description: 'Our solar system segments with astronomical data.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'distance_sun', type: 'number' },
            { name: 'diameter', type: 'number' },
            { name: 'gravity', type: 'number' }
        ],
        hasSeedData: true,
        lookupField: 'name'
    },
    currencies: {
        name: 'currencies',
        displayName: 'Currencies',
        description: 'Global currency codes and symbols.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'code', type: 'string', required: true, unique: true },
            { name: 'symbol', type: 'string' }
        ],
        hasSeedData: true,
        lookupField: 'code'
    },
    languages: {
        name: 'languages',
        displayName: 'Languages',
        description: 'Major world languages with ISO codes.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'native_name', type: 'string' },
            { name: 'iso_code', type: 'string', required: true, unique: true }
        ],
        hasSeedData: true,
        lookupField: 'iso_code'
    },
    timezones: {
        name: 'timezones',
        displayName: 'Timezones',
        description: 'Global timezones with UTC offsets.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'offset', type: 'number' }
        ],
        hasSeedData: true,
        lookupField: 'name'
    },
    digital_assets: {
        name: 'digital_assets',
        displayName: 'Digital Assets',
        description: 'Crypto, Fiat, and Commodity reference data.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'symbol', type: 'string', required: true },
            { name: 'type', type: 'enum', enum: ['Crypto', 'Fiat', 'Commodity', 'Stock'] }
        ],
        hasSeedData: true,
        lookupField: 'symbol'
    },
    social_platforms: {
        name: 'social_platforms',
        displayName: 'Social Platforms',
        description: 'Major social media networks data.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'developer', type: 'string' },
            { name: 'year', type: 'number' }
        ],
        hasSeedData: true,
        lookupField: 'name'
    },
    browsers: {
        name: 'browsers',
        displayName: 'Web Browsers',
        description: 'Major web browsers and their engines.',
        fields: [
            { name: 'name', type: 'string', required: true },
            { name: 'engine', type: 'string' },
            { name: 'developer', type: 'string' }
        ],
        hasSeedData: true,
        lookupField: 'name'
    }
}
