const request = require('supertest');

const app = require('../app.js');

describe(
  'Health Check API',
  () => {

    test(
      'GET /api/health should return server health',
      async () => {

        const response =
          await request(app)
            .get('/api/health');

        expect(
          response.statusCode
        ).toBe(200);

        expect(
          response.body.success
        ).toBe(true);

        expect(
          response.body.message
        ).toBe(
          'Server is healthy'
        );
      }
    );
  }
);