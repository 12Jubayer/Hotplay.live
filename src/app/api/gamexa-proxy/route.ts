import { NextRequest } from 'next/server';

const GAMEXA_BASE_URL = 'https://api.gamexaglobal.com';
// Use the provided token directly
let authToken: string | null = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MTY5LCJhZ2VudF9jb2RlIjoiQUcxNzUzNDYwMDY2NDc2TTE5NSIsInJvbGUiOiJvcGVyYXRvciIsImlhdCI6MTc1NDE0Njk2MH0.bjePJWn7NOU5WP2s27rzxwDE8DsRpkyfqbUhQeslQ-s";
let lastAuthTime: number = Date.now(); // Set as current time since we have a valid token
const TOKEN_EXPIRY = 3600000; // 1 hour in milliseconds

// Helper function to authenticate and get a token
async function authenticateGameXA() {
  try {
    console.log('Authenticating with GameXA API...');
    
    const loginResponse = await fetch(`${GAMEXA_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'https://api.gamexaglobal.com',
        'Referer': 'https://api.gamexaglobal.com/'
      },
      body: JSON.stringify({
        agent_code: "AG1753460066476M195",
        password: "12345abcd"
      })
    });

    if (!loginResponse.ok) {
      const errorText = await loginResponse.text();
      console.error(`GameXA Authentication failed: Status ${loginResponse.status}`, errorText);
      throw new Error(`Authentication failed with status ${loginResponse.status}: ${errorText}`);
    }

    const data = await loginResponse.json();
    
    if (data && data.token) {
      authToken = data.token;
      lastAuthTime = Date.now();
      console.log('GameXA Authentication successful');
      return data.token;
    } else {
      console.error('No token in response:', data);
      throw new Error('No token received from GameXA API');
    }
  } catch (error) {
    console.error('GameXA Authentication error:', error);
    throw error;
  }
}

// Check if token is expired and needs refresh
function isTokenExpired() {
  return !authToken || (Date.now() - lastAuthTime > TOKEN_EXPIRY);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { endpoint, method = 'POST', data, params = {} } = body;
    
    // If we don't have a token yet or token is expired, authenticate first
    if (isTokenExpired() && !endpoint.includes('/auth/login')) {
      console.log('Token expired or not present, authenticating...');
      try {
        await authenticateGameXA();
      } catch (error) {
        // If authentication fails, fall back to the provided token
        console.log('Authentication failed, using provided token');
        authToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MTY5LCJhZ2VudF9jb2RlIjoiQUcxNzUzNDYwMDY2NDc2TTE5NSIsInJvbGUiOiJvcGVyYXRvciIsImlhdCI6MTc1NDE0Njk2MH0.bjePJWn7NOU5WP2s27rzxwDE8DsRpkyfqbUhQeslQ-s";
        lastAuthTime = Date.now();
      }
    }
    
    // Build the full URL
    const url = new URL(`${GAMEXA_BASE_URL}${endpoint}`);
    
    // Add query parameters if any
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, value as string);
      }
    });

    // Set up headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Origin': 'https://api.gamexaglobal.com',
      'Referer': 'https://api.gamexaglobal.com/'
    };
    
    // Add authorization header if token exists
    if (authToken && !endpoint.includes('/auth/login')) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    console.log(`Making ${method} request to ${url.toString()}`);
    
    // Make the request to GameXA API
    const response = await fetch(url.toString(), {
      method,
      headers,
      body: method !== 'GET' ? JSON.stringify(data) : undefined,
    });

    // If unauthorized and not a login request, try to re-authenticate and retry
    if (response.status === 401 && !endpoint.includes('/auth/login')) {
      console.log('Token expired, re-authenticating...');
      await authenticateGameXA();
      
      // Retry the request with new token
      headers['Authorization'] = `Bearer ${authToken}`;
      
      const retryResponse = await fetch(url.toString(), {
        method,
        headers,
        body: method !== 'GET' ? JSON.stringify(data) : undefined,
      });
      
      if (!retryResponse.ok) {
        const errorText = await retryResponse.text();
        console.error(`GameXA API retry failed: Status ${retryResponse.status}`, errorText);
        return Response.json(
          { error: `Request failed with status ${retryResponse.status}: ${errorText}` },
          { status: retryResponse.status }
        );
      }
      
      const retryData = await retryResponse.json();
      console.log(`Retry request successful: ${endpoint}`);
      return Response.json(retryData, { status: retryResponse.status });
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`GameXA API request failed: Status ${response.status}`, errorText);
      return Response.json(
        { error: `Request failed with status ${response.status}: ${errorText}` },
        { status: response.status }
      );
    }

    const responseData = await response.json();
    
    // Store token if it's a login response
    if (endpoint.includes('/auth/login') && responseData.token) {
      authToken = responseData.token;
      lastAuthTime = Date.now();
    }

    // Return the response
    console.log(`Request successful: ${endpoint}`);
    return Response.json(responseData, {
      status: response.status,
    });
  } catch (error: any) {
    console.error('GameXA Proxy Error:', error);
    return Response.json(
      { 
        error: error.message || 'An error occurred while processing your request',
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
} 