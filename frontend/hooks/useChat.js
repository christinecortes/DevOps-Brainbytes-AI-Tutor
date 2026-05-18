import { useState }
  from 'react';

import {
  sendMessage
} from '../services/chat.service';


export default function useChat() {

  const [messages, setMessages] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [sessionId, setSessionId] =
    useState(null);


  // SEND CHAT MESSAGE
  const handleSendMessage =
    async (text) => {

      try {

        setLoading(true);

        // USER MESSAGE
        const userMessage = {
          text,
          sender: 'user'
        };

        setMessages(prev => [
          ...prev,
          userMessage
        ]);

        // SEND TO BACKEND
        const response =
          await sendMessage(
            text,
            sessionId
          );

        // SAVE SESSION ID
        if (
          response.sessionId
        ) {

          setSessionId(
            response.sessionId
          );
        }

        // AI MESSAGE
        const aiMessage = {
          text:
            response.aiMessage.text,

          sender: 'ai'
        };

        setMessages(prev => [
          ...prev,
          aiMessage
        ]);

      } catch (error) {

        console.error(error);

        setMessages(prev => [
          ...prev,
          {
            text:
              'Something went wrong.',

            sender: 'ai'
          }
        ]);

      } finally {

        setLoading(false);
      }
    };


  return {

    messages,

    loading,

    sessionId,

    sendMessage:
      handleSendMessage
  };
}