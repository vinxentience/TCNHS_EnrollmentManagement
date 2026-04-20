import express from 'express';
import { createServer as createViteServer } from 'vite';
import { OAuth2Client } from 'google-auth-library';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const PORT = 3000;

  const client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  app.use(express.json());
  app.use(express.text());

  // GAS Proxy Route to bypass CORS and handle Authorization headers
  app.all('/api/gas-proxy', async (req, res) => {
    const rawUrl = process.env.VITE_GAS_URL;
    if (!rawUrl) return res.status(500).json({ error: 'VITE_GAS_URL not configured on server' });

    const gasUrl = rawUrl.trim();

    // Deep Anatomy Check to find hidden typos or incorrect link types
    const isScriptSUrl = gasUrl.startsWith('https://script.google.com/macros/s/');
    const isExecUrl = gasUrl.endsWith('/exec');
    const containsDocId = gasUrl.includes('/d/');
    const containsEdit = gasUrl.includes('/edit');

    if (!isScriptSUrl || !isExecUrl || containsDocId || containsEdit) {
      console.error('⚠️ URL ANATOMY WARNING:');
      if (!isScriptSUrl) console.error('  - URL should start with: https://script.google.com/macros/s/');
      if (!isExecUrl) console.error('  - URL should end with: /exec (not /edit, /dev, or /view)');
      if (containsDocId) console.error('  - URL contains "/d/". This is usually a Spreadsheet or File link, not a Web App link.');
      if (containsEdit) console.error('  - URL contains "/edit". Web App links never contain "/edit".');
      
      console.log('Your URL starts with:', gasUrl.substring(0, 45));
      console.log('Your URL ends with:', gasUrl.substring(gasUrl.length - 10));
    }

    try {
      const authHeader = req.headers.authorization;
      let response;

      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        const authClient = new OAuth2Client();
        authClient.setCredentials({ access_token: token });
        
        console.log(`Proxying request [${req.method}] to: ${gasUrl.substring(0, 45)}...`);
        if (req.method === 'POST') {
          console.log('POST Body:', JSON.stringify(req.body));
        }
        
        response = await authClient.request({
          method: req.method as any,
          url: gasUrl,
          params: req.query,
          data: req.method === 'POST' ? req.body : undefined,
          headers: {
            'Content-Type': req.headers['content-type'] || 'application/json'
          }
        });
      } else {
        console.log(`Proxying unauthenticated request [${req.method}] to GAS...`);
        response = await axios({
          method: req.method,
          url: gasUrl,
          params: req.query,
          data: req.method === 'POST' ? req.body : undefined,
          maxRedirects: 10 // Increase redirect depth for GAS
        });
      }

      res.status(response.status).send(response.data);
    } catch (error: any) {
      console.error('GAS Proxy Error:', error.message);
      // Detailed logging for debugging
      if (error.response) {
        console.error('Data:', error.response.data);
        console.error('Status:', error.response.status);
      }
      res.status(error.response?.status || 500).send(error.response?.data || error.message);
    }
  });

  // API Routes
  app.get('/api/auth/url', (req, res) => {
    const redirectUri = req.query.redirect_uri as string;
    if (!redirectUri) return res.status(400).json({ error: 'Missing redirect_uri' });

    // Store the redirect_uri in the state so we can retrieve it in the callback
    // and ensure it exactly matches the one Google saw first.
    const url = client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/spreadsheets'
      ],
      redirect_uri: redirectUri,
      state: redirectUri,
      prompt: 'consent'
    });
    res.json({ url });
  });

  app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const { code, state } = req.query;
    
    // Retrieve the redirect_uri from the state parameter
    const redirectUri = state as string; 
    
    if (!redirectUri || !code) {
      console.error('Missing code or state in callback');
      return res.status(400).send('Authentication failed: Missing parameters');
    }

    try {
      console.log(`Exchanging code for tokens with redirect_uri: ${redirectUri}`);
      const { tokens } = await client.getToken({
        code: code as string,
        redirect_uri: redirectUri
      });
      
      // Extract user info from ID token if available
      let userProfile = null;
      if (tokens.id_token) {
        const ticket = await client.verifyIdToken({
          idToken: tokens.id_token,
          audience: process.env.GOOGLE_CLIENT_ID
        });
        const payload = ticket.getPayload();
        if (payload) {
          userProfile = {
            email: payload.email,
            name: payload.name,
            picture: payload.picture
          };
        }
      }

      // Send the tokens back to the parent window via postMessage
      res.send(`
        <html>
          <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #f8fafc;">
            <div style="text-align: center;">
              <div style="color: #0284c7; font-weight: bold; margin-bottom: 20px;">Authenticated Successfully</div>
              <p style="color: #64748b; font-size: 14px;">Closing window...</p>
            </div>
            <script>
              if (window.opener) {
                window.opener.postMessage({ 
                  type: 'OAUTH_AUTH_SUCCESS', 
                  tokens: ${JSON.stringify(tokens)},
                  profile: ${JSON.stringify(userProfile)}
                }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('OAuth token exchange error:', error);
      res.status(500).send('Authentication failed');
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
