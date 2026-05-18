const request = require('supertest');

const app = require('../app.js');

describe(
  'Chat API',
  () => {

    test(
      'POST /api/chat/send should send message',
      async () => {

        const response =
          await request(app)
            .post('/api/chat/send')
            .send({
              text:
                'What is science?'
            });

        expect(
          response.statusCode
        ).toBe(201);

        expect(
          response.body.success
        ).toBe(true);

        expect(
          response.body.sessionId
        ).toBeDefined();

        expect(
          response.body.aiMessage
        ).toBeDefined();
      }
    );


    test(
      'POST /api/chat/send should fail with empty message',
      async () => {

        const response =
          await request(app)
            .post('/api/chat/send')
            .send({
              text: ''
            });

        expect(
          response.statusCode
        ).toBe(400);
      }
    );
  }
);