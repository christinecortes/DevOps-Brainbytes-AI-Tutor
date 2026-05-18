const Message = require(
  '../models/message.model.js'
);

describe(
  'Message Model',
  () => {

    test(
      'should create message object',
      () => {

        const message =
          new Message({
            text:
              'Hello world',

            sender: 'user',

            sessionId:
              'test-session'
          });

        expect(
          message.text
        ).toBe(
          'Hello world'
        );

        expect(
          message.sender
        ).toBe('user');
      }
    );
  }
);