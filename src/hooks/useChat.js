import { useState, useCallback, useRef } from 'react';

export const useChat = () => {
  const [messages, setMessages] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const sendMessage = useCallback(async (content) => {
    // Prevent empty messages
    if (!content.trim()) return;

    // If there's an ongoing generation, abort it
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const newAbortController = new AbortController();
    abortControllerRef.current = newAbortController;

    // Add user message to the chat
    const userMessage = { id: Date.now(), role: 'user', content };
    
    // Add empty assistant message with "thinking" state
    const assistantMessageId = Date.now() + 1;
    const assistantMessage = { id: assistantMessageId, role: 'assistant', content: '', status: 'thinking' };
    
    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: content }),
        signal: newAbortController.signal,
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      if (!response.body) {
        throw new Error('ReadableStream not supported by this browser.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let textBuffer = '';

      // Set status to streaming as soon as connection is established and we start reading
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId ? { ...msg, status: 'streaming' } : msg
        )
      );

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;

        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          textBuffer += chunk;

          // Incrementally update the message content
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId ? { ...msg, content: textBuffer } : msg
            )
          );
        }
      }

      // Mark as completed
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId ? { ...msg, status: 'completed' } : msg
        )
      );
    } catch (err) {
      if (err.name === 'AbortError') {
        console.log('Stream aborted');
        // If aborted, keep what we have and mark completed
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, status: 'completed' } : msg
          )
        );
      } else {
        console.error('Chat Error:', err);
        setError('Failed to generate response. Please try again.');
        // Remove or update the assistant message on error
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, status: 'error', content: 'An error occurred while communicating with the AI.' } : msg
          )
        );
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  }, []);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  }, []);

  return {
    messages,
    sendMessage,
    isGenerating,
    stopGeneration,
    error,
  };
};
