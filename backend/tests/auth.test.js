const request = require('supertest');

const app = require('../app.js');

describe(
  'Auth API',
  () => {

    test(
      'POST /api/auth/register should register user',
      async () => {

        const response =
          await request(app)
            .post('/api/auth/register')
            .send({
              name: 'Test User',

              email:
                `test${Date.now()}@gmail.com`,

              password: '123456'
            });

        expect(
          response.statusCode
        ).toBe(201);

        expect(
          response.body.success
        ).toBe(true);

        expect(
          response.body.token
        ).toBeDefined();
      }
    );


    test(
      'POST /api/auth/register should fail with invalid email',
      async () => {

        const response =
          await request(app)
            .post('/api/auth/register')
            .send({
              name: 'Test',

              email:
                'invalid-email',

              password: '123456'
            });

        expect(
          response.statusCode
        ).toBe(400);
      }
    );
  }
);