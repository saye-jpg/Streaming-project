import React from 'react';
import './Message.css';

export const Message = ({ message }) => {
  const isUser = message.role === 'user';
  
  return (
    <div className={`message-wrapper ${isUser ? 'user' : 'assistant'}`}>
      <div className="message-avatar">
        {isUser ? 'U' : 'AI'}
      </div>
      <div className="message-content-box">
        {message.status === 'thinking' && !isUser && (
          <div className="thinking-indicator">
            <span></span>
            <span></span>
            <span></span>
          </div>
        )}
        
        <div className="message-text">
          {message.content}
          {message.status === 'streaming' && (
            <span className="blinking-cursor"></span>
          )}
        </div>
      </div>
    </div>
  );
};
