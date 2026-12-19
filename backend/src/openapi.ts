export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Selasar REST API',
    version: '1.4.0',
    description: 'API Selasar untuk tempat nugas, komunitas, autentikasi, bookmark, check-in, dan storage.',
  },
  servers: [{ url: '/api', description: 'Current deployment' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/health': { get: { summary: 'API health', responses: { '200': { description: 'API online' } } } },
    '/places': {
      get: {
        summary: 'List places',
        parameters: [
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'mood', in: 'query', schema: { type: 'string' } },
          { name: 'q', in: 'query', schema: { type: 'string', maxLength: 120 } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['rating', 'popular', 'match'] } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, maximum: 10000, default: 0 } },
        ],
        responses: { '200': { description: 'Paginated place list' } },
      },
    },
    '/places/{id}': {
      get: {
        summary: 'Place detail',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Place detail' }, '404': { description: 'Place not found' } },
      },
      '/places/popular': {
        get: { summary: 'Popular places', responses: { '200': { description: 'Formatted popular place list' } } },
      },
    },
    '/reviews/place/{placeId}': {
      get: {
        summary: 'List place reviews',
        parameters: [
          { name: 'placeId', in: 'path', required: true, schema: { type: 'integer' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['latest', 'highest', 'lowest', 'helpful'] } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, maximum: 10000 } },
        ],
        responses: { '200': { description: 'Reviews and community metrics' } },
      },
    },
    '/reviews': {
      post: {
        summary: 'Create or update the authenticated user review',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Review saved' }, '401': { description: 'Authentication required' } },
      },
    },
    '/reviews/{id}': {
      delete: {
        summary: 'Soft-hide an owned review',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '204': { description: 'Review removed' }, '404': { description: 'Review not found or not owned' } },
      },
    },
    '/reviews/{id}/helpful': {
      put: { summary: 'Mark review helpful', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Vote saved' } } },
      delete: { summary: 'Remove helpful vote', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Vote removed' } } },
    },
    '/bookmarks/{uid}': {
      get: { summary: 'List bookmarks for a user', security: [{ bearerAuth: [] }], parameters: [{ name: 'uid', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Bookmark list' } } },
    },
    '/bookmarks/{uid}/check/{placeId}': {
      get: { summary: 'Check whether a place is bookmarked', security: [{ bearerAuth: [] }], parameters: [{ name: 'uid', in: 'path', required: true, schema: { type: 'string' } }, { name: 'placeId', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }], responses: { '200': { description: 'Bookmark status' }, '400': { description: 'Invalid place ID' } } },
    },
    '/bookmarks/toggle': {
      post: { summary: 'Toggle the authenticated user bookmark', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Bookmark state changed' } } },
    },
    '/bookmarks/{placeId}': {
      put: { summary: 'Create or update bookmark', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Bookmark saved' } } },
      delete: { summary: 'Remove bookmark', security: [{ bearerAuth: [] }], responses: { '204': { description: 'Bookmark removed' } } },
    },
    '/checkins/current': {
      delete: { summary: 'End the authenticated users active check-in', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Check-out completed' }, '404': { description: 'No active check-in' } } },
    },
    '/checkins/in': { post: { summary: 'Check in to a place', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Check-in created' }, '400': { description: 'Invalid place or note' } } } },
    '/checkins/out': { post: { summary: 'Check out from a place', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Check-out completed' } } } },
    '/checkins/user/{identifier}': { get: { summary: 'Get the active check-in for a user', security: [{ bearerAuth: [] }], parameters: [{ name: 'identifier', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Active check-in or null' } } } },
    '/checkins/place/{placeId}': { get: { summary: 'Get active visitor count for a place', parameters: [{ name: 'placeId', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } }], responses: { '200': { description: 'Active visitor count' }, '400': { description: 'Invalid place ID' } } } },
    '/auth/session': {
      post: { summary: 'Exchange Firebase token for API session', responses: { '200': { description: 'Session created' }, '403': { description: 'Account unavailable' } } },
      delete: { summary: 'Revoke current API session', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Session revoked' } } },
    },
    '/auth/register': { post: { summary: 'Register a Firebase account in PostgreSQL', responses: { '201': { description: 'Account and session created' }, '400': { description: 'Invalid registration data' } } } },
    '/auth/register/social': { post: { summary: 'Create or sign in a social Firebase account', responses: { '200': { description: 'Existing session created' }, '201': { description: 'Social account created' } } } },
    '/auth/logout': { post: { summary: 'Legacy logout alias', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Session revoked' } } } },
    '/cities': { get: { summary: 'List active cities', responses: { '200': { description: 'City list' } } } },
    '/tags': { get: { summary: 'List place tags', responses: { '200': { description: 'Tag list' } } } },
    '/badges': { get: { summary: 'List available badges', responses: { '200': { description: 'Badge list' } } } },
    '/promos': { get: { summary: 'List active promotions', responses: { '200': { description: 'Promotion list' } } } },
    '/storage/presigned-url': { post: { summary: 'Create a presigned S3 upload', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Presigned POST data' }, '503': { description: 'S3 storage not configured' } } } },
    '/storage/{folder}/{filename}': { delete: { summary: 'Delete an owned uploaded file', security: [{ bearerAuth: [] }], parameters: [{ name: 'folder', in: 'path', required: true, schema: { type: 'string', enum: ['reviews', 'avatars'] } }, { name: 'filename', in: 'path', required: true, schema: { type: 'string' } }], responses: { '204': { description: 'File deleted' }, '403': { description: 'File not owned by caller' } } } },
    '/users/me': {
      get: { summary: 'Get current user profile', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Current user profile' } } },
      patch: { summary: 'Update current user profile', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Profile updated' } } },
      delete: { summary: 'Delete current user account', security: [{ bearerAuth: [] }], responses: { '204': { description: 'Account deleted' } } },
    },
    '/users/{identifier}/profile': {
      get: { summary: 'Get a user profile and badges', parameters: [{ name: 'identifier', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'User profile' }, '404': { description: 'User not found' } } },
      put: { summary: 'Update an owned user profile', security: [{ bearerAuth: [] }], parameters: [{ name: 'identifier', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Profile updated' }, '400': { description: 'Invalid profile data' }, '403': { description: 'Profile not owned by caller' } } },
    },
    '/users/activity': { post: { summary: 'Record a user activity', security: [{ bearerAuth: [] }], responses: { '201': { description: 'Activity recorded' }, '400': { description: 'Invalid activity data' } } } },
  },
};
