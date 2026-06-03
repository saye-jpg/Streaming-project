import express from 'express';
import cors from 'cors';

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// A mock LLM response based on the prompt
const generateMockResponse = (prompt) => {
  const responses = [
    `Machine Learning is a branch of Artificial Intelligence (AI) and computer science which focuses on the use of data and algorithms to imitate the way that humans learn, gradually improving its accuracy.`,
    `Streaming in a web application allows for partial responses to be sent and rendered incrementally, greatly enhancing the perceived latency and overall user experience!`,
    `Here is a thinking process and a very detailed answer for your prompt: "${prompt}".\n\nFirst, we analyze the request. Then we generate tokens one by one. Finally, we complete the response.`
  ];
  return responses[Math.floor(Math.random() * responses.length)];
};

app.post('/api/chat', async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Set headers for Server-Sent Events (SSE) or simple chunked streaming.
  // Using simple chunked text for easier Fetch API integration on frontend.
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Transfer-Encoding', 'chunked');
  // Disable caching
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  const fullText = generateMockResponse(prompt);
  const words = fullText.split(' ');

  // Simulate "thinking" time before the first token
  await new Promise(resolve => setTimeout(resolve, 800));

  let isCancelled = false;

  req.on('close', () => {
    isCancelled = true;
  });

  for (let i = 0; i < words.length; i++) {
    if (isCancelled) break;

    // Send word with a space (except for the first word)
    const chunk = (i === 0 ? '' : ' ') + words[i];
    res.write(chunk);

    // Random delay between 20ms and 100ms to simulate token generation
    const delay = Math.floor(Math.random() * 80) + 20;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  res.end();
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
